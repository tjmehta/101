/**
 * Internal: keypather 1.x writes and deletes that cannot reach a prototype.
 * A keypath that would read through `__proto__`, `constructor` or `prototype`
 * (or the legacy `__lookupGetter__`-style accessors) is skipped, the same way
 * lodash.set and dot-prop ignore them, so hostile input cannot modify
 * Object.prototype and does not become a new exception.
 * Setting or deleting an own `constructor` or `prototype` key is still allowed.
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
var FINAL_TRAVERSE_KEY = /(?:^|\.)(?:constructor|prototype)$|\[\s*(['"])(?:constructor|prototype)\1\s*\]$/;

exports.isUnsafeKeypath = isUnsafeKeypath;
exports.set = set;
exports.del = del;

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
 * Every string keypather could use as a key in this keypath: the dot/bracket
 * tokens as written, plus each bracket key or function argument decoded the
 * way keypather decodes it (quotes normalized, then JSON.parse).
 */
function keysIn (keypath) {
  var keys = keypath.split(/[.\[\]()'",\s]+/);
  keypath.split(/[\[\](),]/).forEach(function (part) {
    try {
      keys.push(String(JSON.parse(part.replace(/'/g, '"'))));
    } catch (err) {
      // not JSON, so keypather uses it as written (already in keys)
    }
  });
  return keys;
}

function isIn (list) {
  return function (key) {
    return list.indexOf(key) !== -1;
  };
}
