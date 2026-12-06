/**
 * Internal: keypather 1.x operations that cannot reach a prototype.
 * A write or delete whose keypath goes through `__proto__`, `constructor` or
 * `prototype` (or the legacy `__lookupGetter__`-style accessors) is skipped, the
 * same way lodash.set and dot-prop ignore them, so hostile input cannot modify
 * Object.prototype and does not become a new exception. Setting or deleting an
 * own `constructor` or `prototype` key is still allowed.
 * Reads are only refused when they use keypather's function-call syntax with one
 * of those names, e.g. "constructor.assign(__proto__,payload)"; plain reads such
 * as "constructor.name" work as before.
 * @private
 */

var keypather = require('keypather')();

// unsafe anywhere in a keypath
var ALWAYS_UNSAFE = [
  '__proto__',
  '__defineGetter__',
  '__defineSetter__',
  '__lookupGetter__',
  '__lookupSetter__'
];
// unsafe unless it is the final key
var UNSAFE_TO_TRAVERSE = ['constructor', 'prototype'];
var UNSAFE_IN_CALLS = ALWAYS_UNSAFE.concat(UNSAFE_TO_TRAVERSE);
var FINAL_TRAVERSE_KEY = /(?:^|\.)(?:constructor|prototype)$|\[\s*(['"])(?:constructor|prototype)\1\s*\]$/;

exports.isUnsafeKeypath = isUnsafeKeypath;
exports.isUnsafeRead = isUnsafeRead;
exports.set = set;
exports.del = del;
exports.get = get;
exports.in = function (obj, keypath) {
  keypath = keypath + '';
  return isUnsafeRead(keypath) ? false : keypather.in(obj, keypath);
};
exports.has = function (obj, keypath) {
  keypath = keypath + '';
  return isUnsafeRead(keypath) ? false : keypather.has(obj, keypath);
};

function set (obj, keypath, val) {
  keypath = keypath + ''; // convert once, so keypather gets the string that was checked
  if (!isUnsafeKeypath(keypath)) {
    keypather.set(obj, keypath, val);
  }
}

function del (obj, keypath) {
  keypath = keypath + '';
  if (!isUnsafeKeypath(keypath)) {
    keypather.del(obj, keypath);
  }
}

function get (obj, keypath) {
  keypath = keypath + '';
  return isUnsafeRead(keypath) ? undefined : keypather.get(obj, keypath);
}

function isUnsafeRead (keypath) {
  // keypather calls functions named in a keypath, even when reading
  return keypath.indexOf('(') !== -1 && keysIn(keypath).some(isIn(UNSAFE_IN_CALLS));
}

function isUnsafeKeypath (keypath) {
  var keys = keysIn(keypath);
  if (keys.some(isIn(ALWAYS_UNSAFE))) {
    return true;
  }
  if (!keys.some(isIn(UNSAFE_TO_TRAVERSE))) {
    return false;
  }
  // `constructor`/`prototype` is only allowed as the final key
  var parentKeypath = keypath.replace(FINAL_TRAVERSE_KEY, '');
  return parentKeypath === keypath || keysIn(parentKeypath).some(isIn(UNSAFE_TO_TRAVERSE));
}

/**
 * Every string keypather 1.x could use as a key for this keypath:
 * - plain keys: it splits on "." and reads a key up to "[" or "("
 * - bracket keys and function arguments, JSON-decoded after turning ' into "
 * - function arguments that are not JSON, which it looks up as keypaths
 * Keys like "my prototype" or "a, b" are single keys to keypather, so they are
 * not split further.
 */
function keysIn (keypath, keys) {
  keys = keys || [];
  keypath.split(/[.\[\]()]/).forEach(function (key) {
    keys.push(key);
  });
  // one pass, so a long hostile keypath stays linear
  var bracketOpen = -1;
  var innerBracketOpen = -1;
  var parenOpen = -1;
  for (var i = 0; i < keypath.length; i++) {
    var char = keypath[i];
    if (char === '[') {
      bracketOpen = bracketOpen === -1 ? i : bracketOpen;
      innerBracketOpen = i;
    } else if (char === ']' && bracketOpen !== -1) {
      // from a "[" to the next "]", and the innermost pair (used for the last key)
      keys.push(decode(keypath.slice(bracketOpen + 1, i)));
      keys.push(decode(keypath.slice(innerBracketOpen + 1, i)));
      bracketOpen = innerBracketOpen = -1;
    } else if (char === '(' && parenOpen === -1) {
      parenOpen = i;
    } else if (char === ')' && parenOpen !== -1) {
      keypath.slice(parenOpen + 1, i).split(',').forEach(addArg);
      parenOpen = -1;
    }
  }
  return keys;

  function addArg (arg) {
    arg = arg.trim();
    keys.push(decode(arg));
    keysIn(arg, keys); // an argument that is not JSON is looked up as a keypath
  }
}

function decode (str) {
  try {
    return String(JSON.parse(str.replace(/'/g, '"')));
  } catch (err) {
    return str; // not JSON: keypather uses it as written
  }
}

function isIn (list) {
  return function (key) {
    return list.indexOf(key) !== -1;
  };
}
