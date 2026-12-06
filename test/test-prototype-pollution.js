var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var beforeEach = lab.beforeEach;
var afterEach = lab.afterEach;
var Code = require('./fixtures/code');
var expect = Code.expect;

var defaults = require('../defaults');
var hasKeypaths = require('../has-keypaths');
var pluck = require('../pluck');
var del = require('../del');
var lens = require('../lens');
var omit = require('../omit');
var pick = require('../pick');
var put = require('../put');
var set = require('../set');
var keypathGuard = require('../lib/keypath-guard');
var isUnsafeKeypath = keypathGuard.isUnsafeKeypath;

// Shared objects an attacker must not be able to change
var GLOBALS = {
  'Object.prototype': Object.prototype,
  'Function.prototype': Function.prototype,
  'Array.prototype': Array.prototype,
  'String.prototype': String.prototype,
  'Object': Object
};

function snapshot () {
  // null-prototype maps, so a polluted Object.prototype cannot leak into the snapshot
  var snap = Object.create(null);
  Object.keys(GLOBALS).forEach(function (name) {
    var target = GLOBALS[name];
    snap[name] = Object.create(null);
    Object.getOwnPropertyNames(target).forEach(function (prop) {
      snap[name][prop] = Object.getOwnPropertyDescriptor(target, prop);
    });
  });
  return snap;
}

function diff (before, after) {
  var changes = [];
  Object.keys(before).forEach(function (name) {
    Object.keys(after[name]).forEach(function (prop) {
      var was = before[name][prop];
      var now = after[name][prop];
      if (!was) {
        changes.push(name + '.' + prop + ' added');
      } else if (was.value !== now.value || was.get !== now.get || was.set !== now.set) {
        changes.push(name + '.' + prop + ' changed');
      }
    });
    Object.keys(before[name]).forEach(function (prop) {
      if (!after[name][prop]) {
        changes.push(name + '.' + prop + ' deleted');
      }
    });
  });
  return changes;
}

function restore (snap) {
  Object.keys(snap).forEach(function (name) {
    var target = GLOBALS[name];
    Object.getOwnPropertyNames(target).forEach(function (prop) {
      if (!snap[name][prop]) {
        delete target[prop];
      }
    });
    Object.keys(snap[name]).forEach(function (prop) {
      var now = Object.getOwnPropertyDescriptor(target, prop);
      var was = snap[name][prop];
      if (!now || now.value !== was.value || now.get !== was.get || now.set !== was.set) {
        Object.defineProperty(target, prop, was);
      }
    });
  });
}

// keypaths that reach a shared prototype or constructor
var UNSAFE_SET_KEYPATHS = [
  '__proto__.polluted',
  'a.__proto__.polluted',
  '__proto__["polluted"]',
  '["__proto__"].polluted',
  '[\'__proto__\'].polluted',
  '["__pro\\u0074o__"].polluted',
  '[ "__proto__" ].polluted',
  'constructor.prototype.polluted',
  'constructor["prototype"].polluted',
  'constructor.prototype["polluted"]',
  '["constructor"]["prototype"].polluted',
  'constructor.polluted',
  'a.constructor.prototype.polluted',
  'fn.prototype.polluted',
  '__lookupGetter__("__proto__")().polluted',
  '__lookupGetter__(name)().polluted'
];
var UNSAFE_DEL_KEYPATHS = [
  '__proto__.sentinel101',
  '["__proto__"].sentinel101',
  'constructor.prototype.sentinel101',
  'constructor["prototype"].sentinel101'
];

describe('prototype pollution', function () {
  var baseline; // restored after every test
  var before; // compared against after each operation
  beforeEach(function () {
    baseline = snapshot();
    before = baseline;
  });
  afterEach(function () {
    restore(baseline);
  });

  function expectNoGlobalChange () {
    expect(diff(before, snapshot())).to.equal([]);
  }

  function target () {
    // `name` lets a keypath look a key up from the object itself
    return { a: {}, fn: Object, name: '__proto__' };
  }

  describe('set', function () {
    UNSAFE_SET_KEYPATHS.forEach(function (keypath) {
      it('should not modify globals via ' + keypath, function () {
        var obj = target();
        expect(set(obj, keypath, 'yes')).to.shallow.equal(obj);
        expectNoGlobalChange();
        expect(set(obj, [keypath], 'yes')).to.shallow.equal(obj);
        var setObj = {};
        setObj[keypath] = 'yes';
        set(obj, setObj);
        set(setObj)(obj);
        set(keypath, 'yes')(obj);
        expect(({}).polluted).to.not.exist();
        expectNoGlobalChange();
      });
    });

    it('should not change the prototype of the target', function () {
      var obj = {};
      set(obj, '__proto__', { polluted: 'yes' });
      set(obj, '["__proto__"]', { polluted: 'yes' });
      expect(Object.getPrototypeOf(obj)).to.shallow.equal(Object.prototype);
    });

    it('should still set safe keypaths given alongside unsafe ones', function () {
      var obj = set({}, { '__proto__.polluted': 'yes', 'foo.bar': 1 });
      expect(obj).to.equal({ foo: { bar: 1 } });
      expectNoGlobalChange();
    });
  });

  describe('put', function () {
    UNSAFE_SET_KEYPATHS.forEach(function (keypath) {
      it('should not modify globals via ' + keypath, function () {
        var obj = target();
        var result = put(obj, keypath, 'yes');
        expectNoGlobalChange();
        expect(result).to.equal(obj);
        var putObj = {};
        putObj[keypath] = 'yes';
        put(obj, putObj);
        put(keypath, 'yes')(obj);
        expectNoGlobalChange();
      });
    });
  });

  describe('lens', function () {
    it('should not modify globals via a keypath lens', function () {
      lens('__proto__.polluted').set('yes', {});
      lens('constructor.prototype.polluted').mod(function () { return 'yes'; }, {});
      expectNoGlobalChange();
    });
  });

  describe('del and omit', function () {
    beforeEach(function () {
      Object.defineProperty(Object.prototype, 'sentinel101', { value: 1, configurable: true, writable: true });
      before = snapshot();
    });

    UNSAFE_DEL_KEYPATHS.forEach(function (keypath) {
      it('should not delete from globals via ' + keypath, function () {
        var obj = target();
        expect(del(obj, keypath)).to.shallow.equal(obj);
        del(obj, [keypath]);
        del(keypath)(obj);
        omit(obj, keypath);
        omit(keypath)(obj);
        expect(({}).sentinel101).to.shallow.equal(1);
        expectNoGlobalChange();
      });
    });
  });

  describe('pick', function () {
    it('should not modify globals when picking from parsed JSON', function () {
      var source = JSON.parse('{"__proto__": {"polluted": "yes"}, "constructor": {"prototype": {"polluted": "yes"}}, "a": 1}');
      expect(pick(source, /.*/)).to.equal({ a: 1 });
      expect(pick(source, '__proto__.polluted', 'constructor.prototype.polluted', 'a')).to.equal({ a: 1 });
      expect(pick('__proto__.polluted', ['a'])(source)).to.equal({ a: 1 });
      expect(omit(source, 'a')).to.equal({ constructor: { prototype: { polluted: 'yes' } } });
      expectNoGlobalChange();
    });
  });

  describe('reads with function-call keypaths', function () {
    var CALL_KEYPATHS = [
      'constructor.assign(__proto__,payload)',
      'constructor.assign(__proto__, payload)',
      'constructor["assign"](__proto__,payload)',
      'a.constructor.assign(a.__proto__,payload)',
      '__lookupGetter__("__proto__")()'
    ];

    function source () {
      return { a: {}, payload: { polluted: 'yes' } };
    }

    CALL_KEYPATHS.forEach(function (keypath) {
      it('should not modify globals via ' + keypath, function () {
        var obj = source();
        expect(pluck(obj, keypath)).to.not.exist();
        expectNoGlobalChange();
        pluck(keypath)(obj);
        lens(keypath)(obj);
        var keypaths = {};
        keypaths[keypath] = 'yes';
        expect(hasKeypaths(obj, keypaths)).to.be.false();
        expect(hasKeypaths(obj, keypaths, false)).to.be.false();
        expect(hasKeypaths(obj, [keypath + '.polluted'])).to.be.false();
        expect(hasKeypaths(obj, [keypath + '.polluted'], false)).to.be.false();
        pick(obj, keypath + '.polluted');
        var data = {};
        data[keypath] = { x: 1 };
        pick(data, /.*/);
        expect(({}).polluted).to.not.exist();
        expectNoGlobalChange();
      });
    });

    it('should still allow plain reads and safe calls', function () {
      var obj = { a: { b: [1, 2] }, s: 'str', 'my prototype': 1 };
      expect(pluck({}, 'constructor.name')).to.shallow.equal('Object');
      expect(pluck(obj, '__proto__')).to.shallow.equal(Object.prototype);
      expect(pluck(obj, 'a.b.indexOf(2)')).to.shallow.equal(1);
      expect(pluck(obj, 's.toUpperCase()')).to.shallow.equal('STR');
      expect(pluck(obj, 'my prototype')).to.shallow.equal(1);
      expect(hasKeypaths(obj, ['a.b', 'constructor'])).to.be.true();
      expect(hasKeypaths(obj, ['a.b'], false)).to.be.true();
      expect(hasKeypaths(obj, { 'a.b.indexOf(2)': 1 })).to.be.true();
      expect(keypathGuard.in(obj, 'a.b')).to.be.true();
      expect(keypathGuard.has(obj, 'a.b')).to.be.true();
      expect(keypathGuard.get(obj, 'a.b[1]')).to.shallow.equal(2);
    });
  });

  describe('defaults', function () {
    it('should not merge an own "__proto__" key into Object.prototype', function () {
      var source = JSON.parse('{"__proto__": {"polluted": "yes"}, "a": {"b": 1}}');
      var deep = defaults({ a: {} }, source, true);
      expect(deep).to.equal({ a: { b: 1 } });
      expect(Object.getPrototypeOf(deep)).to.shallow.equal(Object.prototype);
      var shallow = defaults({}, source);
      expect(shallow).to.equal({ a: { b: 1 } });
      expect(Object.getPrototypeOf(shallow)).to.shallow.equal(Object.prototype);
      defaults(source, true)({});
      expectNoGlobalChange();
    });
  });

  describe('own constructor and prototype keys still work', function () {
    it('should set them as the final key', function () {
      var fn = function () {};
      var proto = { foo: 1 };
      expect(set({}, 'constructor', 'x')).to.equal({ constructor: 'x' });
      expect(set({}, 'prototype', 'x')).to.equal({ prototype: 'x' });
      expect(set({ a: {} }, 'a.constructor', 'x')).to.equal({ a: { constructor: 'x' } });
      expect(set({ a: {} }, 'a["constructor"]', 'x')).to.equal({ a: { constructor: 'x' } });
      expect(set({ a: {} }, 'a[\'prototype\']', 'x')).to.equal({ a: { prototype: 'x' } });
      expect(set({ fn: fn }, 'fn.prototype', proto).fn.prototype).to.shallow.equal(proto);
      expect(put({}, 'constructor', 'x')).to.equal({ constructor: 'x' });
      expectNoGlobalChange();
    });

    it('should delete them as the final key', function () {
      expect(del({ constructor: 'x', a: 1 }, 'constructor')).to.equal({ a: 1 });
      expect(del({ a: { prototype: 'x' } }, 'a.prototype')).to.equal({ a: {} });
      expect(omit({ constructor: 'x', a: 1 }, 'constructor')).to.equal({ a: 1 });
    });

    it('should keep them in omit and pick results', function () {
      var obj = { constructor: 'x', prototype: 'y', a: 1 };
      expect(omit(obj, 'a')).to.equal({ constructor: 'x', prototype: 'y' });
      expect(pick(obj, 'constructor', 'prototype')).to.equal({ constructor: 'x', prototype: 'y' });
    });

    it('should keep keys that contain spaces, commas or quotes', function () {
      var obj = { 'x constructor': 1, 'my prototype': 2, 'note, __proto__': 3, 'a "__proto__"': 4, b: 5 };
      expect(omit(obj, 'b')).to.equal({ 'x constructor': 1, 'my prototype': 2, 'note, __proto__': 3, 'a "__proto__"': 4 });
      expect(pick(obj, 'x constructor', 'my prototype', 'note, __proto__')).to.equal({ 'x constructor': 1, 'my prototype': 2, 'note, __proto__': 3 });
      expect(pick(obj, /o/)).to.equal({ 'x constructor': 1, 'my prototype': 2, 'note, __proto__': 3, 'a "__proto__"': 4 });
      expect(set({}, 'my prototype', 1)).to.equal({ 'my prototype': 1 });
      expect(set({}, 'note, __proto__', 1)).to.equal({ 'note, __proto__': 1 });
      expect(set({}, 'a."__proto__"', 1)).to.equal({ a: { '"__proto__"': 1 } });
      expect(del({ 'my prototype': 1, b: 2 }, 'my prototype')).to.equal({ b: 2 });
      expectNoGlobalChange();
    });

    it('should not block keys that only contain the words', function () {
      expect(set({}, 'constructorName.prototypeId', 1)).to.equal({ constructorName: { prototypeId: 1 } });
      expect(set({}, 'my__proto__', 1)).to.equal({ my__proto__: 1 });
      expect(set({}, 'a["proto"].b', 1)).to.equal({ a: { proto: { b: 1 } } });
      expect(set([], 0, 'x')).to.equal(['x']);
      expectNoGlobalChange();
    });
  });

  describe('isUnsafeKeypath', function () {
    it('should flag keypaths that reach a prototype', function () {
      UNSAFE_SET_KEYPATHS.concat(UNSAFE_DEL_KEYPATHS, ['__proto__', 'a[__proto__]', 'a[["__proto__"]]', 'a[["__proto__"]', 'a.constructor()', 'f(g(__proto__))']).forEach(function (keypath) {
        expect(isUnsafeKeypath(keypath), keypath).to.be.true();
      });
    });

    it('should allow ordinary keypaths', function () {
      ['foo', 'foo.bar', 'foo[0].bar', 'foo["bar.baz"]', 'constructor', 'a.prototype', 'a["constructor"]', '', '0', 'my prototype', 'x, __proto__', 'a."__proto__"', 'a.b(1, "x")'].forEach(function (keypath) {
        expect(isUnsafeKeypath(keypath), keypath).to.be.false();
      });
    });

    it('should only flag reads that call functions with an unsafe name', function () {
      expect(keypathGuard.isUnsafeRead('constructor.name')).to.be.false();
      expect(keypathGuard.isUnsafeRead('__proto__.foo')).to.be.false();
      expect(keypathGuard.isUnsafeRead('a.toString()')).to.be.false();
      expect(keypathGuard.isUnsafeRead('constructor.keys(a)')).to.be.true();
      expect(keypathGuard.isUnsafeRead('a.b(__proto__)')).to.be.true();
    });
  });
});
