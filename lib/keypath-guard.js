/**
 * Internal: keypather 1.x operations for set, put, del, omit, pick, pluck,
 * hasKeypaths and lens, in which 101 itself does not write to a shared
 * prototype.
 *
 * 1. Names. A write or delete that goes through `__proto__` (or the legacy
 *    `__lookupGetter__`-style accessors), or through a `constructor` or
 *    `prototype` that is inherited, a getter or a function, or the `prototype` of
 *    a function, is skipped. Own `constructor` and `prototype` data is allowed,
 *    and so is the `prototype` of a function passed as the root. A write or delete
 *    through any other inherited function, such as `toString.call`, is skipped too,
 *    except when the keypath calls it. A keypath that uses
 *    keypather's function-call syntax stops before it reads or calls one of those
 *    names, or uses one in a call argument: as a string literal, inside an
 *    argument keypath, or as a "%" value; calls before that point have run.
 * 2. Targets. A set, create or delete is skipped when the object it would change
 *    is not the caller's root object (or the `prototype` of a root function) and
 *    is a shared prototype: an object that is
 *    its own constructor's `prototype` (Object.prototype, Array.prototype, a
 *    class's prototype, ...), or an object in the prototype chain of the root or
 *    of any object the keypath passed through. Each such chain is read once, when
 *    the guard first checks that object during the call, and kept for the rest of
 *    the call.
 *    These checks apply however the keypath reached the object: a getter, a
 *    method's return value, or a computed argument.
 * Objects created on the way to a skipped key are removed again.
 * The `allowPrototypeKeys` option of set and del turns all of these checks off.
 *
 * Not covered: a call-syntax keypath runs the target's methods with arguments
 * the keypath chooses, and such a method can change a prototype itself; app code
 * that changes a prototype chain during the call (a getter, setter or Proxy trap
 * that runs, for example, when keypather creates a key, or a called method) can
 * give a path object a new prototype after its chain was read, and a write into
 * that prototype goes ahead unless it is its own constructor's `prototype`;
 * reads (get, in, has) can return a prototype that a method or getter returns;
 * and an own function's properties, or a prototype that is
 * neither of the kinds above, are ordinary writes. That last case includes
 * builtin prototypes with no own `constructor` data property (the iterator and
 * Intl.Segmenter segment prototypes) when the caller's object already exposes
 * one, and a generator function's own `prototype`. Untrusted keypaths must not
 * use call syntax.
 *
 * The checks run inside keypather's own key handlers, on each key and object it
 * is about to use, not on the keypath string: keypather rewrites keypaths before
 * using them, so a separate parser of the string can disagree with it.
 * @private
 */

var keypather = require('./keypather');
var Keypather = Object.getPrototypeOf(keypather());
var getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
var getPrototypeOf = Object.getPrototypeOf;
var defineProperty = Object.defineProperty;

// unsafe anywhere in a write
var ALWAYS_UNSAFE = [
  '__proto__',
  '__defineGetter__',
  '__defineSetter__',
  '__lookupGetter__',
  '__lookupSetter__'
];
// unsafe in a write unless it is the final key or own data
var UNSAFE_TO_TRAVERSE = ['constructor', 'prototype'];
// unsafe anywhere (including call arguments, written or passed with "%") in a
// keypath that calls a function
var UNSAFE_IN_CALLS = ALWAYS_UNSAFE.concat(UNSAFE_TO_TRAVERSE);
// thrown from a key handler to stop the operation before it uses an unsafe key
var SKIP = {};

exports.set = function (obj, keypath, val, opts) {
  run(obj, keypath, true, undefined, function (guarded, keypath) {
    guarded.set(obj, keypath, val);
  }, opts);
};
exports.del = function (obj, keypath, opts) {
  run(obj, keypath, true, undefined, function (guarded, keypath) {
    guarded.del(obj, keypath);
  }, opts);
};
exports.get = function (obj, keypath) {
  return run(obj, keypath, false, undefined, function (guarded, keypath) {
    return guarded.get(obj, keypath);
  });
};
exports.in = function (obj, keypath) {
  return run(obj, keypath, false, false, function (guarded, keypath) {
    return guarded.in(obj, keypath);
  });
};
exports.has = function (obj, keypath) {
  return run(obj, keypath, false, false, function (guarded, keypath) {
    return guarded.has(obj, keypath);
  });
};

function run (root, keypath, writing, skipped, operation, opts) {
  var unchecked = isOptOut(opts);
  keypath = keypath + ''; // convert once, so every check sees the same string
  var created = [];
  try {
    return operation(guard(keypath.indexOf('(') !== -1, writing, created, root, unchecked), keypath);
  } catch (err) {
    if (err !== SKIP) {
      throw err;
    }
    // undo the objects keypather created on the way to the unsafe key
    for (var i = created.length - 1; i >= 0; i--) {
      var parent = created[i][0];
      var key = created[i][1];
      var was = created[i][2];
      if (was) {
        defineProperty(parent, key, was);
      } else {
        delete parent[key];
      }
    }
    return skipped;
  }
}

/**
 * A keypather instance (one per operation, as keypather keeps state on it)
 * whose key handlers refuse unsafe keys before reading or writing them.
 * Keys from bracket notation are JSON values; only a string can equal an unsafe
 * name, and no other JSON value a bracket can hold (no "]" inside) converts to one.
 */
function guard (calls, writing, created, root, unchecked) {
  var guarded = keypather();
  // the root and every object the keypath passed through, for target checks
  var path = [root];
  // a caller that passes a function may write to its prototype
  var rootPrototype = typeof root === 'function' ? ownValue(root, 'prototype') : undefined;
  // every prototype in the chains of path[0 .. scanned - 1]; each prototype
  // above one in the set is in it too, so a chain walk stops at the first one
  // already there and every object's chain is walked once per operation
  var pathPrototypes;
  var scanned = 0;
  if (writing) {
    guarded.getValue = function (val, keyPart) {
      path.push(val);
      return Keypather.getValue.call(this, val, keyPart);
    };
    // the object set assigns to, or del deletes from
    guarded.getLastObj = function () {
      var target = Keypather.getLastObj.apply(this, arguments);
      useTarget(target);
      return target;
    };
  }
  guarded.handleKey = function (val, key) {
    use(key, val);
    return Keypather.handleKey.call(this, val, key);
  };
  guarded.handleBrackets = function (val, keyPart) {
    // the same keys Keypather.handleBrackets reads, from the indexes getValue set
    var bracketKey = parseBracketKey(keyPart.slice(this.indexOpenBracket + 1, this.indexCloseBracket));
    if (exists(bracketKey)) { // otherwise keypather passes keyPart to handleKey
      var subKey = keyPart.slice(0, this.indexOpenBracket);
      var holder = val;
      if (subKey) {
        use(subKey, val);
        // keypather reads val[subKey] here without passing it to getValue
        if (writing && exists(val)) {
          holder = val[subKey];
          path.push(holder);
        }
      }
      use(bracketKey, holder, keyPart.charAt(this.indexCloseBracket + 1) === '('); // called, not written to
    }
    return Keypather.handleBrackets.call(this, val, keyPart);
  };
  guarded.handleFunction = function (val, keyPart) {
    var subKey = keyPart.slice(0, this.indexOpenParen);
    if (subKey) {
      use(subKey, val, true); // called, not written to
    }
    return Keypather.handleFunction.call(this, val, keyPart);
  };
  guarded.getLastKey = function () {
    var lastKey = Keypather.getLastKey.call(this);
    use(lastKey, undefined, true);
    return lastKey;
  };
  guarded.createPath = function (val, key) {
    useTarget(val);
    created.push([val, key, getOwnPropertyDescriptor(val, key)]);
    return Keypather.createPath.apply(this, arguments);
  };
  // Keypather.parseFunctionArgs, but an argument keypath is looked up with a
  // guarded instance instead of a new unguarded keypather()
  guarded.parseFunctionArgs = function (argsStr) {
    argsStr = argsStr.trim();
    if (argsStr.length === 0) {
      return [];
    }
    else if (argsStr === '%') {
      var args = this.fnArgs.pop() || [];
      args.forEach(useValue);
      return args;
    }
    var self = this;
    var replacementArgs;
    return argsStr.split(',').map(function (arg) {
      arg = arg.trim();
      if (arg === '%') {
        replacementArgs = replacementArgs || self.fnArgs.pop() || [];
        var replacement = replacementArgs.pop();
        useValue(replacement);
        return replacement;
      }
      var parsed = parseBracketKey(arg);
      if (exists(parsed)) {
        use(parsed);
        return parsed;
      }
      parsed = guard(true, false, created, self.obj, unchecked).get(self.obj, arg);
      if (exists(parsed)) {
        return parsed;
      }
      throw new ReferenceError('KeypatherError: Invalid function argument "' + arg + '"');
    });
  };
  return guarded;

  // a "%" argument is a caller-supplied value, e.g. the value being set; a
  // function that looks a property up by it would use String(value) as the key
  function useValue (val) {
    if (typeof val === 'string' || Array.isArray(val)) {
      try {
        use(String(val));
      } catch (err) {
        if (err === SKIP) {
          throw err;
        }
        // an array holding a value with no string form: a lookup by it throws too
      }
    }
  }

  function useTarget (target) {
    if (!unchecked && target !== root && target !== rootPrototype && isSharedPrototype(target, inPathPrototypes)) {
      throw SKIP;
    }
  }

  function inPathPrototypes (obj) {
    pathPrototypes = pathPrototypes || new Set();
    for (; scanned < path.length; scanned++) {
      if (isObjectLike(path[scanned])) {
        for (var p = getPrototypeOf(path[scanned]); p !== null && !pathPrototypes.has(p); p = getPrototypeOf(p)) {
          pathPrototypes.add(p);
        }
      }
    }
    return pathPrototypes.has(obj);
  }

  // obj is what the key is read from. skipTraverse: nothing is written through the key
  function use (key, obj, skipTraverse) {
    if (unchecked) {
      return;
    }
    if (calls && isIn(UNSAFE_IN_CALLS, key)) {
      throw SKIP;
    }
    if (writing && (isIn(ALWAYS_UNSAFE, key) || (!skipTraverse && isUnsafeToTraverse(obj, key)))) {
      throw SKIP;
    }
  }

  function isUnsafeToTraverse (obj, key) {
    obj = Object(obj);
    var val = obj[key]; // what keypather goes through, also when obj is a Proxy
    var desc = getOwnPropertyDescriptor(obj, key);
    if (desc && key === 'prototype' && typeof obj === 'function') {
      return obj !== root;
    }
    if (isIn(UNSAFE_TO_TRAVERSE, key)) {
      return desc ? !('value' in desc) || typeof val === 'function' : exists(val);
    }
    if (desc || typeof val !== 'function') {
      return false;
    }
    // built-ins are shared through inherited functions, e.g. toString. what an
    // inherited getter returns usually belongs to the instance
    for (var p = getPrototypeOf(obj); p !== null && !desc; p = getPrototypeOf(p)) {
      desc = getOwnPropertyDescriptor(p, key);
    }
    return !desc || 'value' in desc;
  }
}

// only exactly { allowPrototypeKeys: true }: _.reduce(data, set) and
// _.mapValues(data, del) pass data, which can be untrusted, in the place of opts
function isOptOut (opts) {
  return isObjectLike(opts) && opts.allowPrototypeKeys === true && Object.keys(opts).length === 1;
}

function isSharedPrototype (obj, inPathPrototypes) {
  if (!isObjectLike(obj)) {
    return false;
  }
  // own data properties only, so no getter runs
  var ctor = ownValue(obj, 'constructor');
  if (isObjectLike(ctor) && ownValue(ctor, 'prototype') === obj) {
    return true;
  }
  return inPathPrototypes(obj);
}

function ownValue (obj, key) {
  var desc = getOwnPropertyDescriptor(obj, key);
  return desc ? desc.value : undefined;
}

function isObjectLike (val) {
  return (typeof val === 'object' && val !== null) || typeof val === 'function';
}

// same as keypather 1.x's private parseBracketKey
function parseBracketKey (key) {
  try {
    return JSON.parse(key.replace(/'/g, '"'));
  } catch (err) {
    return undefined;
  }
}

function exists (val) {
  return val !== null && val !== undefined;
}

function isIn (list, key) {
  return list.indexOf(key) !== -1;
}
