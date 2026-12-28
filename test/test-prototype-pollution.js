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
var curry = require('../curry');
var del = require('../del');
var lens = require('../lens');
var omit = require('../omit');
var pick = require('../pick');
var put = require('../put');
var set = require('../set');
var keypathGuard = require('../lib/keypath-guard');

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
  '__lookupGetter__(name)().polluted',
  // keypather drops the empty segment after "[" or "(", so "[." reads as "["
  '[."__proto__"].polluted',
  'a[."__proto__"].polluted',
  '[."constructor"][."prototype"].polluted',
  '[.\'__proto__\'].polluted',
  '[..."__proto__"].polluted',
  'a.[."__proto__"].polluted',
  '[.\"\\u005f_proto__\"].polluted'
];
var UNSAFE_DEL_KEYPATHS = [
  '__proto__.sentinel101',
  '["__proto__"].sentinel101',
  'constructor.prototype.sentinel101',
  'constructor["prototype"].sentinel101',
  '[."__proto__"].sentinel101',
  'a[."constructor"].prototype.sentinel101'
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
      lens('[."__proto__"].polluted').set('yes', {});
      lens('[."constructor"][."prototype"].polluted').mod(function () { return 'yes'; }, {});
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
      '__lookupGetter__("__proto__")()',
      '[."constructor"].assign([."__proto__"],payload)',
      'a[."constructor"].assign(a[."__proto__"],payload)'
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

  describe('class prototypes', function () {
    it('should set, put and del on the prototype of a class passed in', function () {
      function Klass () {}
      expect(set(Klass, 'prototype.a', 1)).to.shallow.equal(Klass);
      set(Klass, { '["prototype"].b': 2, 'prototype["c"]': 3, 'prototype.d.e': 4 });
      set('prototype.f', 5)(Klass);
      put(Klass, 'prototype.g', 6);
      expect(Klass.prototype).to.include({ a: 1, b: 2, c: 3, d: { e: 4 }, f: 5, g: 6 });
      expect(new Klass().a).to.equal(1);
    });

    it('should not write past the prototype of a class passed in, or to a class on the path', function () {
      function Base () {}
      function Klass () {}
      Klass.prototype = Object.create(Base.prototype, { constructor: { value: Klass } });
      [
        'prototype.__proto__.polluted',
        'prototype.constructor.prototype.polluted',
        'prototype.constructor.polluted',
        '__proto__.polluted',
        'constructor.prototype.polluted'
      ].forEach(function (keypath) {
        set(Klass, keypath, 'yes');
      });
      set({ Klass: Klass }, 'Klass.prototype.polluted', 'yes');
      set({ Klass: Klass }, 'Klass["prototype"].polluted', 'yes');
      set(Object.create(Klass), 'prototype.polluted', 'yes');
      // a bound class has no prototype of its own, and inherits its parent's
      function Parent () {}
      Parent.prototype = { a: 1 };
      class Child extends Parent {}
      set(Child.bind(), 'prototype.polluted', 'yes');
      expect(Parent.prototype).to.equal({ a: 1 });
      expect(new Klass().polluted).to.not.exist();
      expect(new Base().polluted).to.not.exist();
      expect(Klass.polluted).to.not.exist();
      expect(({}).polluted).to.not.exist();
    });
  });

  describe('inherited functions', function () {
    it('should not write to or delete from one', function () {
      var obj = { a: {}, s: 'str' };
      try {
        ['toString', 'a.hasOwnProperty', 'a["valueOf"]', '["toString"]', 's.toString', 'new.toString', 'prototype.toString'].forEach(function (keypath) {
          set(obj, keypath + '.call', 'polluted');
          put(obj, keypath + '.call', 'polluted');
          del(obj, keypath + '.name');
        });
        expect(Object.prototype.toString.call([])).to.equal('[object Array]');
        [Object.prototype.toString, Object.prototype.hasOwnProperty, Object.prototype.valueOf, String.prototype.toString].forEach(function (fn) {
          expect(Object.getOwnPropertyNames(fn).sort()).to.equal(['length', 'name']);
        });
        expect(obj).to.equal({ a: {}, s: 'str' });
      } finally {
        [Object.prototype.toString, Object.prototype.hasOwnProperty, Object.prototype.valueOf, String.prototype.toString].forEach(function (fn) {
          delete fn.call;
        });
      }
    });

    it('should still write to an own function, an inherited object and what an inherited method returns', function () {
      function Klass () { this.data = {}; }
      Klass.prototype.config = {};
      Klass.prototype.getData = function () { return this.data; };
      var instance = new Klass();
      set(instance, 'getData().x', 1);
      // keypather 1.x calls a bracketed method without "this"
      var shared = {};
      Klass.prototype.getShared = function () { return shared; };
      set(instance, '["getShared"]().y', 1);
      set({ instance: instance }, 'instance["getShared"]().z', 1);
      expect(shared).to.equal({ y: 1, z: 1 });
      set(instance, 'config.x', 2);
      expect(instance.data).to.equal({ x: 1 });
      expect(Klass.prototype.config).to.equal({ x: 2 });
      var fn = function () {};
      set({ fn: fn }, 'fn.x', 3);
      expect(fn.x).to.equal(3);
      expect(set({}, 'toString', 4).toString).to.equal(4);
      expect(set({ a: { b: { c: {} } } }, '["a"]["b"]["c"].d', 4)).to.equal({ a: { b: { c: { d: 4 } } } });
      Object.defineProperty(Klass.prototype, 'handler', { get: function () { return fn; } });
      set(instance, 'handler.y', 4);
      expect(fn.y).to.equal(4);
      set(instance, 'getData.x', 5, { allowPrototypeKeys: true });
      expect(Klass.prototype.getData.x).to.equal(5);
      // a Proxy can report a key that no object in its chain has
      var target = { a: {} };
      set(new Proxy(target, { has: function () { return true; } }), 'b.x', 6);
      expect(target.b).to.equal({ x: 6 });
    });
  });

  describe('own constructor and prototype data on the path', function () {
    it('should write through it', function () {
      expect(set({}, 'prototype.x', 1)).to.equal({ prototype: { x: 1 } });
      expect(set({ a: {} }, 'a["prototype"].x', 1)).to.equal({ a: { prototype: { x: 1 } } });
      expect(set({ prototype: { x: 1 } }, 'prototype.x', 2)).to.equal({ prototype: { x: 2 } });
      expect(set({ constructor: { x: 1 } }, 'constructor.x', 2)).to.equal({ constructor: { x: 2 } });
      expect(del({ constructor: { x: 1, y: 2 } }, 'constructor.x')).to.equal({ constructor: { y: 2 } });
      expect(omit({ prototype: { x: 1, y: 2 } }, 'prototype.x')).to.equal({ prototype: { y: 2 } });
      expect(pick({ prototype: { x: 1, y: 2 } }, 'prototype.x')).to.equal({ prototype: { x: 1 } });
    });

    it('should not write through a constructor function or a prototype it holds', function () {
      function Klass () {}
      set({ constructor: Klass }, 'constructor.polluted', 'yes');
      set({ prototype: Object.prototype }, 'prototype.polluted', 'yes');
      set({ prototype: Klass.prototype }, 'prototype.polluted', 'yes');
      set({ s: 'str' }, 's.constructor.polluted', 'yes');
      set({ get constructor () { return Klass; } }, 'constructor.polluted', 'yes');
      var ownKeysOnly = { has: function (target, key) { return Object.prototype.hasOwnProperty.call(target, key); } };
      set(new Proxy({}, ownKeysOnly), 'constructor.polluted', 'yes');
      set(new Proxy({}, ownKeysOnly), 'toString.polluted', 'yes');
      var inheritedGet = { get: function (target, key) { return target[key] || Object.prototype[key]; } };
      set(new Proxy(Object.create(null), inheritedGet), 'toString.polluted', 'yes');
      expect(Object.polluted).to.not.exist();
      expect(Object.prototype.toString.polluted).to.not.exist();
      expect(Klass.polluted).to.not.exist();
      expect(String.polluted).to.not.exist();
      expect(new Klass().polluted).to.not.exist();
      expect(({}).polluted).to.not.exist();
    });
  });

  describe('allowPrototypeKeys', function () {
    var opts = { allowPrototypeKeys: true };

    it('should let set, put and del change any prototype', function () {
      function Klass () {}
      var obj = { Klass: Klass, instance: new Klass() };
      set(obj, 'Klass.prototype.a', 1, opts);
      set(obj, 'instance.__proto__.b', 2, opts);
      set(obj, 'instance["constructor"].prototype.c', 3, opts);
      put({ Klass: Klass }, 'Klass.prototype.d', 4, opts);
      expect(Klass.prototype).to.include({ a: 1, b: 2, c: 3, d: 4 });
      del(obj, 'Klass.prototype.a', opts);
      del(obj, ['instance.__proto__.b', 'Klass.prototype.c'], opts);
      expect(Object.keys(Klass.prototype)).to.equal(['d']);
    });

    it('should let a call use a prototype', function () {
      function Klass () {}
      set({ Klass: Klass, id: function (x) { return x; } }, 'id(Klass.prototype).a', 1, opts);
      expect(new Klass().a).to.equal(1);
    });

    it('should not be turned on by data that lodash passes as the last argument', function () {
      // _.reduce(data, set, {}) and _.mapValues(data, del) pass the data itself
      function reduce (data, fn, acc) {
        return Object.keys(data).reduce(function (acc, key) { return fn(acc, data[key], key, data); }, acc);
      }
      reduce({ allowPrototypeKeys: true, x: '__proto__.polluted' }, set, {});
      reduce({ allowPrototypeKeys: true, x: '__proto__.polluted' }, put, {});
      function Klass () {}
      Klass.prototype.a = 1;
      var data = { allowPrototypeKeys: true, '__proto__.a': new Klass() };
      del(data['__proto__.a'], '__proto__.a', data);
      expect(({}).polluted).to.not.exist();
      expect(new Klass().a).to.equal(1);
    });

    it('should not change how set, put and del curry', function () {
      expect([set.length, put.length, del.length]).to.equal([3, 3, 2]);
      expect(curry(set)({}, 'a', 1)).to.equal({ a: 1 });
    });

    it('should block when it is not set', function () {
      function Klass () {}
      [undefined, null, {}, { allowPrototypeKeys: false }, 1].forEach(function (opts) {
        set({ Klass: Klass }, 'Klass.prototype.a', 1, opts);
        put({ Klass: Klass }, 'Klass.prototype.a', 1, opts);
      });
      Klass.prototype.b = 2;
      del({ Klass: Klass }, 'Klass.prototype.b', null);
      expect(Object.keys(Klass.prototype)).to.equal(['b']);
    });
  });

  describe('skipped writes', function () {
    it('should leave the target unchanged when a keypath is skipped part way', function () {
      expect(set({}, 'a.b.__proto__.polluted', 1)).to.equal({});
      expect(set({ a: null }, 'a.b["__proto__"].polluted', 1)).to.equal({ a: null });
      expect(set({ a: {} }, 'a.b[."constructor"].prototype.polluted', 1)).to.equal({ a: {} });
      expect(put({}, 'a.b.__proto__.polluted', 1)).to.equal({});
      expectNoGlobalChange();
    });
  });

  describe('function-call arguments', function () {
    function source () {
      var calls = [];
      return {
        calls: calls,
        a: { b: [1, 2], s: 'str' },
        f: function () {
          calls.push(Array.prototype.slice.call(arguments));
          return {};
        }
      };
    }

    it('should not pass a prototype to a reachable function', function () {
      // `assign` reaches Object.assign without naming constructor
      ['assign([."__proto__"],payload)', 'assign(a.__proto__,payload)', 'assign(a[."constructor"].prototype,payload)'].forEach(function (keypath) {
        var obj = { a: {}, payload: { polluted: 'yes' }, assign: Object.assign };
        expect(pluck(obj, keypath)).to.not.exist();
        lens(keypath)(obj);
        var keypaths = {};
        keypaths[keypath] = 'yes';
        expect(hasKeypaths(obj, keypaths)).to.be.false();
        expect(hasKeypaths(obj, [keypath + '.polluted'])).to.be.false();
        expect(hasKeypaths(obj, [keypath + '.polluted'], false)).to.be.false();
        expect(pick(obj, keypath + '.polluted')).to.equal({});
        expect(set(obj, keypath + '.polluted', 'yes')).to.shallow.equal(obj);
        expect(del(obj, keypath + '.toString')).to.shallow.equal(obj);
        expect(({}).polluted, keypath).to.not.exist();
        expectNoGlobalChange();
      });
    });

    it('should not run a call whose arguments use an unsafe name', function () {
      var obj = source();
      expect(pluck(obj, 'f(__proto__)')).to.not.exist();
      expect(pluck(obj, 'f(a.constructor)')).to.not.exist();
      expect(pluck(obj, 'f("__proto__")')).to.not.exist();
      expect(pluck(obj, 'f(1, \'prototype\')')).to.not.exist();
      expect(set(obj, 'f(a[."__proto__"]).x', 1)).to.shallow.equal(obj);
      expect(hasKeypaths(obj, ['f(__proto__).x'])).to.be.false();
      expect(hasKeypaths(obj, ['f(__proto__).x'], false)).to.be.false();
      expect(obj.calls).to.equal([]);
      expectNoGlobalChange();
    });

    it('should not pass an unsafe name as a % value', function () {
      // a model whose method looks a property up by its argument
      function Model () {
        this.attributes = {};
      }
      Model.prototype.get = function (key) {
        return this.attributes[key];
      };
      function Self () {}
      Self.prototype.get = function (key) {
        return this[key];
      };
      ['__proto__', ['__proto__'], [['__proto__']], 'constructor', ['prototype']].forEach(function (val) {
        var model = new Model();
        expect(set(model, 'get(%).isAdmin', val)).to.shallow.equal(model);
        set({ m: new Model() }, 'm.get(%).isAdmin', val);
        set(new Model(), { 'get(%).isAdmin': val });
        set('get(%).isAdmin', val)(new Model());
        put(new Model(), 'get(%).isAdmin', val);
        lens('get(%).isAdmin').set(val, new Model());
        set(new Self(), 'get(%).isAdmin', val);
        expect(({}).isAdmin, String(val)).to.not.exist();
        expect(Self.prototype.isAdmin, String(val)).to.not.exist();
        expectNoGlobalChange();
      });
      var obj = source();
      set(obj, 'f(%, %).x', ['v', '__proto__']);
      set(obj, 'f(1, %).x', ['__proto__']);
      expect(obj.calls).to.equal([]);
      expectNoGlobalChange();
    });

    it('should still pass a safe % value', function () {
      var model = { attributes: { a: {} }, get: function (key) { return this.attributes[key]; } };
      set({ m: model }, 'm.get(%).x', 'a');
      expect(model.attributes.a).to.equal({ x: 'a' });
      var obj = source();
      var noString = Object.create(null);
      set(obj, 'f(%).x', [[noString]]);
      expect(obj.calls).to.equal([[[noString]]]);
    });

    it('should still pass literal, keypath and % arguments', function () {
      var obj = source();
      expect(pluck(obj, 'a.b.indexOf(2)')).to.equal(1);
      expect(pluck(obj, 'a.s.concat( )')).to.equal('str');
      expect(pluck(obj, 'a.s.concat(a.s, "!")')).to.equal('strstr!');
      pluck(obj, 'f(%)');
      pluck(obj, 'f(1, %)');
      set(obj, 'f(%).x', 'v');
      set(obj, 'f(%, %).x', ['v', 'w']);
      expect(obj.calls).to.equal([[], [1, undefined], ['v'], ['w', 'v']]);
    });

    it('should still throw keypather errors', function () {
      var obj = source();
      expect(function () {
        pluck(obj, 'f(missing)');
      }).to.throw(ReferenceError, 'KeypatherError: Invalid function argument "missing"');
      expect(function () {
        set(obj, 'f()', 1);
      }).to.throw(Error, 'Invalid left-hand side in assignment');
      expect(function () {
        set(obj, 'missing().x', 1);
      }).to.throw(Error, 'KeypathSetError: cannot force create a path where a function does not exist');
    });
  });

  describe('write targets', function () {
    // methods and getters that return a prototype with no blocked name in the keypath
    function Model () {
      this.attributes = { a: {} };
    }
    Model.prototype.get = function (key) {
      return this.attributes[key];
    };
    Model.prototype.getIn = function (path) {
      return path.reduce(function (obj, key) {
        return obj[key];
      }, this.attributes);
    };
    Model.prototype.get2 = function (a, b) {
      return this.attributes[a + b];
    };
    function Self () {}
    Self.prototype.get = function (key) {
      return this[key];
    };
    function Literal () {}
    Literal.prototype = { get: function (key) { return this[key]; } };
    function Parent () {}
    Object.defineProperty(Parent.prototype, 'parent', {
      get: function () {
        return Object.getPrototypeOf(Object.getPrototypeOf(this));
      }
    });
    Object.defineProperty(Parent.prototype, 'own', {
      get: function () {
        return Object.getPrototypeOf(this);
      }
    });
    function Foo () {}

    function expectClean () {
      expect(({}).isAdmin).to.not.exist();
      [Self, Literal, Parent, Foo].forEach(function (Class) {
        expect(Object.getOwnPropertyNames(Class.prototype)).to.not.include(['isAdmin', 'x', 'y']);
      });
      expectNoGlobalChange();
    }

    it('should not write to a prototype a method returns for an array or keypath argument', function () {
      function withKey (key) {
        var model = new Model();
        model.k = key;
        return model;
      }
      var attacker = new Model();
      attacker.attributes.role = '__proto__';
      [
        function () { return set(new Model(), 'get(["__proto__"]).isAdmin', true); },
        function () { return set(new Model(), 'get([\'__proto__\']).isAdmin', true); },
        function () { return set(new Model(), 'get([["__proto__"]]).isAdmin', true); },
        function () { return set({ m: new Model() }, 'm.get(["__proto__"]).isAdmin', true); },
        function () { return set(new Model(), JSON.parse('{"get([\\"__proto__\\"]).isAdmin": true}')); },
        function () { return set('get(["__proto__"]).isAdmin', true)(new Model()); },
        function () { return put(new Model(), 'get(["__proto__"]).isAdmin', true); },
        function () { return lens('get(["__proto__"]).isAdmin').set(true, new Model()); },
        function () { return set(withKey('__proto__'), 'get(k).isAdmin', true); },
        function () { return set(withKey(['__proto__']), 'get(k).isAdmin', true); },
        function () { return set(attacker, 'get(attributes.role).isAdmin', true); },
        function () { return set(new Model(), JSON.parse('{"k": "__proto__", "get(k).isAdmin": true}')); },
        function () { return put(new Model(), JSON.parse('{"k": "__proto__", "get(k).isAdmin": true}')); },
        function () { return set(new Self(), 'get(["__proto__"]).isAdmin', true); },
        function () { var self = new Self(); self.k = '__proto__'; return set(self, 'get(k).isAdmin', true); }
      ].forEach(function (write, i) {
        write();
        expect(({}).isAdmin, 'form ' + i).to.not.exist();
        expectClean();
      });
    });

    it('should not write to a prototype a method builds from harmless arguments', function () {
      var model = new Model();
      model.k = ['a', '__proto__'];
      set(new Model(), 'getIn(%).isAdmin', [['a', '__proto__']]);
      set(model, 'getIn(k).isAdmin', true);
      set(new Model(), 'get2("__pro","to__").isAdmin', true);
      set(new Model(), 'get2(%,%).isAdmin', ['to__', '__pro']);
      Object.prototype.sentinel101 = 1; // removed again by afterEach
      before = snapshot();
      del(model, 'getIn(k).sentinel101');
      expectClean();
    });

    it('should not write to a prototype a getter returns', function () {
      var parent = new Parent();
      expect(set(parent, 'parent.x', 1)).to.shallow.equal(parent);
      set(new Parent(), 'own.x', 1);
      set(new Parent(), { 'parent.y.z': 1, 'own["y"].z': 1 });
      // keypather reads a bracket's sub-key without a separate step
      set({ p: new Parent() }, { 'p["parent"].x': 1, 'p["own"].x': 1, 'p["own"].y.z': 1, 'p["own"]["y"].z': 1 });
      put(new Parent(), 'parent.x', 1);
      lens('parent.x').set(1, new Parent());
      expect(Object.keys(parent)).to.equal([]);
      expectClean();
    });

    it('should not write to a builtin prototype', function () {
      var obj = { it: function () { return Array.prototype; }, ref: Array.prototype };
      set(obj, 'it().x', 1);
      set(obj, 'it().y.z', 1);
      set(obj, 'ref.x', 1);
      expectClean();
    });

    it('should not write to an object that is its own constructor\'s prototype', function () {
      var obj = { ref: Foo.prototype };
      set(obj, 'ref.x', 1);
      set(obj, 'ref.y.z', 1);
      Foo.prototype.y = 1;
      del(obj, 'ref.y');
      expect(Foo.prototype.y).to.equal(1);
      delete Foo.prototype.y;
      expectClean();
    });

    it('should not write to a prototype of the root or of an object on the path', function () {
      // Literal.prototype is a plain object: its constructor is Object
      set(new Literal(), 'get(["__proto__"]).x', 1);
      set({ m: new Literal() }, 'm.get(["__proto__"]).x', 1);
      var parent = { a: 1 };
      var child = Object.create(parent);
      child.$parent = parent;
      expect(set(child, '$parent.a', 2)).to.shallow.equal(child);
      set({ c: child }, { 'c.$parent.a': 2, 'c["$parent"].a': 3, 'c["$parent"]["a"]': 4 });
      del(child, '$parent.a');
      del({ c: child }, 'c["$parent"].a');
      set({ m: new Literal() }, 'm["get"](["__proto__"]).x', 1);
      expect(parent).to.equal({ a: 1 });
      expectClean();
    });

    it('should not delete from a prototype in del and omit', function () {
      Object.prototype.sentinel101 = 1; // removed again by afterEach
      before = snapshot();
      del(new Parent(), 'parent.sentinel101');
      del({ p: new Parent() }, 'p["parent"].sentinel101');
      expect(del({ a: null }, 'a.b["c"].d')).to.equal({ a: null });
      del({ m: new Literal() }, 'm.get(["__proto__"]).get');
      expect(omit({ proto: Object.prototype }, 'proto.sentinel101')).to.equal({ proto: Object.prototype });
      expect(Literal.prototype.get).to.be.a.function();
      expectClean();
    });

    it('should still write to the root, whatever it is, and to ordinary objects', function () {
      var fn = function () {};
      set(Foo.prototype, 'x', fn);
      set(Foo.prototype, 'y.z', 1);
      expect(Foo.prototype.x).to.shallow.equal(fn);
      expect(Foo.prototype.y).to.equal({ z: 1 });
      del(Foo.prototype, 'x');
      del(Foo.prototype, 'y');
      expect(Object.keys(Foo.prototype)).to.equal([]);
      var model = new Model();
      var obj = { m: model, f: fn, C: Foo, arr: [{}] };
      set(obj, { 'm.attributes.a.b': 1, 'm.get("a").c': 2, 'f.x': 3, 'C.x': 4, 'arr[0].x': 5, 'n.o': 6 });
      expect(model.attributes.a).to.equal({ b: 1, c: 2 });
      expect(fn.x).to.equal(3);
      expect(Foo.x).to.equal(4);
      expect(obj.arr).to.equal([{ x: 5 }]);
      expect(obj.n).to.equal({ o: 6 });
      delete Foo.x;
      // an own constructor that is not the object's own, and a string on the path
      var withCtor = { constructor: Foo };
      set({ c: withCtor, s: 'abc' }, { 'c.x': 1, 's.split("").x': 2 });
      expect(withCtor.x).to.equal(1);
      expectClean();
    });

    it('should walk the prototype chain of each object on the path once per write', function () {
      // counts prototype lookups on the root and on objects that methods return;
      // a rescan of the path on every created object makes the count grow with
      // the number of created segments (quadratic total work)
      var lookups = 0;
      function counted (target) {
        return new Proxy(target, {
          getPrototypeOf: function (t) {
            lookups++;
            return Object.getPrototypeOf(t);
          }
        });
      }
      function next () {
        return counted({ next: next });
      }
      function lookupsFor (calls, created) {
        lookups = 0;
        var keypath = new Array(calls + 1).join('next().') + new Array(created + 1).join('a.') + 'x';
        var root = counted({ next: next });
        set(root, keypath, 1);
        return lookups;
      }
      // at most one lookup per object on the path (the root is on it twice),
      // however many objects the write creates after it
      expect(lookupsFor(0, 1)).to.equal(2);
      expect(lookupsFor(0, 400)).to.equal(2);
      expect(lookupsFor(20, 100)).to.be.at.most(22);
      expect(lookupsFor(20, 200)).to.equal(lookupsFor(20, 100));
      expectClean();
    });
  });

  describe('keypath-guard', function () {
    it('should read keys like keypather', function () {
      var obj = { a: { b: [1, 2] }, 'a[b]': 1, n: null, g: function () { return Object.keys; } };
      expect(keypathGuard.get(obj, 'a.b[1]')).to.shallow.equal(2);
      expect(keypathGuard.get(obj, 'a[b]')).to.shallow.equal(1);
      expect(keypathGuard.get(obj, 'g()(a)')).to.equal(['b']);
      expect(keypathGuard.get(obj, 'a[null]')).to.not.exist();
      expect(keypathGuard.get(obj, 'n["x"]')).to.not.exist();
      expect(keypathGuard.in(obj, 'a.b')).to.be.true();
      expect(keypathGuard.has(obj, 'a.b')).to.be.true();
      expect(keypathGuard.has(obj, 'a.toString')).to.be.false();
      expect(keypathGuard.in(obj, 'a.toString')).to.be.true();
    });
  });
});
