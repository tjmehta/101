/**
 * Internal: keypather 1.x operations that cannot reach a prototype.
 * A write or delete that goes through `__proto__`, `constructor` or `prototype`
 * (or the legacy `__lookupGetter__`-style accessors) is skipped, the same way
 * lodash.set and dot-prop ignore them, so hostile input cannot modify
 * Object.prototype and does not become a new exception. Setting or deleting an
 * own `constructor` or `prototype` key is still allowed.
 * A keypath that uses keypather's function-call syntax, e.g.
 * "constructor.assign(__proto__,payload)", stops before it reads, calls or
 * passes one of those names (calls before that point have run); plain reads
 * such as "constructor.name" work as before.
 *
 * The check runs on each key keypather is about to use, inside keypather's own
 * key handlers, not on the keypath string: keypather rewrites keypaths before
 * using them, so a separate parser of the string can disagree with it.
 * @private
 */

var keypather = require('keypather');
var Keypather = Object.getPrototypeOf(keypather());
var getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
var defineProperty = Object.defineProperty;

// unsafe anywhere in a write
var ALWAYS_UNSAFE = [
  '__proto__',
  '__defineGetter__',
  '__defineSetter__',
  '__lookupGetter__',
  '__lookupSetter__'
];
// unsafe in a write unless it is the final key
var UNSAFE_TO_TRAVERSE = ['constructor', 'prototype'];
// unsafe anywhere (including call arguments, written or passed with "%") in a
// keypath that calls a function
var UNSAFE_IN_CALLS = ALWAYS_UNSAFE.concat(UNSAFE_TO_TRAVERSE);
// thrown from a key handler to stop the operation before it uses an unsafe key
var SKIP = {};

exports.set = function (obj, keypath, val) {
  run(keypath, true, undefined, function (guarded, keypath) {
    guarded.set(obj, keypath, val);
  });
};
exports.del = function (obj, keypath) {
  run(keypath, true, undefined, function (guarded, keypath) {
    guarded.del(obj, keypath);
  });
};
exports.get = function (obj, keypath) {
  return run(keypath, false, undefined, function (guarded, keypath) {
    return guarded.get(obj, keypath);
  });
};
exports.in = function (obj, keypath) {
  return run(keypath, false, false, function (guarded, keypath) {
    return guarded.in(obj, keypath);
  });
};
exports.has = function (obj, keypath) {
  return run(keypath, false, false, function (guarded, keypath) {
    return guarded.has(obj, keypath);
  });
};

function run (keypath, writing, skipped, operation) {
  keypath = keypath + ''; // convert once, so every check sees the same string
  var created = [];
  try {
    return operation(guard(keypath.indexOf('(') !== -1, writing, created), keypath);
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
function guard (calls, writing, created) {
  var guarded = keypather();
  guarded.handleKey = function (val, key) {
    use(key);
    return Keypather.handleKey.call(this, val, key);
  };
  guarded.handleBrackets = function (val, keyPart) {
    // the same keys Keypather.handleBrackets reads, from the indexes getValue set
    var bracketKey = parseBracketKey(keyPart.slice(this.indexOpenBracket + 1, this.indexCloseBracket));
    if (exists(bracketKey)) { // otherwise keypather passes keyPart to handleKey
      var subKey = keyPart.slice(0, this.indexOpenBracket);
      if (subKey) {
        use(subKey);
      }
      use(bracketKey);
    }
    return Keypather.handleBrackets.call(this, val, keyPart);
  };
  guarded.handleFunction = function (val, keyPart) {
    var subKey = keyPart.slice(0, this.indexOpenParen);
    if (subKey) {
      use(subKey);
    }
    return Keypather.handleFunction.call(this, val, keyPart);
  };
  guarded.getLastKey = function () {
    var lastKey = Keypather.getLastKey.call(this);
    use(lastKey, true);
    return lastKey;
  };
  guarded.createPath = function (val, key) {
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
      parsed = guard(true, false, created).get(self.obj, arg);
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

  function use (key, isLastKey) {
    if (calls && isIn(UNSAFE_IN_CALLS, key)) {
      throw SKIP;
    }
    if (writing && (isIn(ALWAYS_UNSAFE, key) || (!isLastKey && isIn(UNSAFE_TO_TRAVERSE, key)))) {
      throw SKIP;
    }
  }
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
