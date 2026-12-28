/**
 * @module 101/set
 */

var isString = require('./is-string');
var isNumber = require('./is-number');
var isObject = require('./is-object');
var safeKeypather = require('./lib/keypath-guard');

/**
 * Functional version of obj[key] = val.
 * When only a key and val are specified set returns a partial-function which accepts obj.
 * @function module:101/set
 * @param {*} [obj] - object on which the values will be set
 * @param {string} key - key of the value being set on obj
 * @param {*} val - value of the key being set on obj
 * @param {object} [opts] - only used when obj, key and val are passed
 * @param {boolean} [opts.allowPrototypeKeys] - allow changing any prototype. never use it with an untrusted key
 * @return {*|function} The same obj with new value set or Partial-function set (which accepts obj) and returns the same obj with val set
 */
module.exports = set;

function set (obj, key, val/*, opts */) { // curry relies on the length
  var setObj;
  if (arguments.length === 1) {
    // (setObj)
    setObj = obj;
    return function (obj) {
      return setKeypaths(obj, setObj); // extends original
    };
  }
  if (arguments.length === 2) {
    if (isString(obj) || isNumber(obj)) {
      // (key, val)
      val = key;
      key = obj;
      setObj = {};
      setObj[key] = val;
      return function (obj) {
        return setKeypaths(obj, setObj); // extends original
      };
    }
    else if (isObject(key)) {
      // (obj, setObj)
      setObj = key;
      return setKeypaths(obj, setObj); // extends original
    }
    else {
      throw new TypeError('Invalid arguments: expected string, number, or object');
    }
  }
  else {
    setObj = {};
    setObj[key] = val
    return setKeypaths(obj, setObj, arguments[3]); // extends original
  }
}

function setKeypaths (obj, setObj, opts) {
  Object.keys(setObj).forEach(function (keypath) {
    var val = setObj[keypath];
    safeKeypather.set(obj, keypath, val, opts);
  });
  return obj;
}