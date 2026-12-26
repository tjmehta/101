var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var beforeEach = lab.beforeEach;
var afterEach = lab.afterEach;
var Code = require('./fixtures/code');
var expect = Code.expect;

var isArray = Array.isArray;
var isObject = require('../is-object');
var isFunction = require('../is-function');

var hasKeypaths = require('../has-keypaths');

describe('hasKeypaths', function () {
  var ctx = {};
  beforeEach(function () {
    ctx.obj = {
      foo: 1,
      bar: 2,
      qux: 3
    };
  });
  afterEach(function () {
    delete ctx.obj;
  });
  it('should return false for keypaths (array) that go through null or undefined', function () {
    expect(hasKeypaths({ foo: null }, ['foo.bar'])).to.shallow.equal(false);
    expect(hasKeypaths({ foo: null }, ['foo.bar'], false)).to.shallow.equal(false);
    expect(hasKeypaths({}, ['foo.bar'], false)).to.shallow.equal(false);
  });
  it('should throw for keypaths (array) that end in a function call', function () {
    var obj = { foo: function () {} };
    expect(function () {
      hasKeypaths(obj, ['foo()']);
    }).to.throw(TypeError, 'keypath should not end in a function');
    expect(function () {
      hasKeypaths(obj, ['foo()'], false);
    }).to.throw(TypeError, 'keypath should not end in a function');
  });
  it('should return true if the object has the properties (object)', function () {
    var obj = ctx.obj;
    expect(hasKeypaths(obj, { foo: 1 })).to.shallow.equal(true);
    expect(hasKeypaths(obj, { foo: 1, bar: 2 })).to.shallow.equal(true);
    expect(hasKeypaths(obj, { foo: 1, bar: 2, qux: 3 })).to.shallow.equal(true);
    expect(hasKeypaths(obj, { bar: 2, qux: 3 })).to.shallow.equal(true);
  });
  it('should return false if the object doesn\'t have the properties (object)', function () {
    var obj = ctx.obj;
    expect(hasKeypaths(obj, { foo: 1, bar: 2, qux: 3, nope: 4 })).to.shallow.equal(false);
    expect(hasKeypaths(obj, { bar: 5 })).to.shallow.equal(false);
    expect(hasKeypaths(obj, { bar: 2, nope: 4 })).to.shallow.equal(false);
    expect(hasKeypaths()).to.shallow.equal(false);
  });
  it('should return true if the object has the properties (array)', function () {
    var obj = ctx.obj;
    expect(hasKeypaths(obj, ['foo'])).to.shallow.equal(true);
    expect(hasKeypaths(obj, ['foo', 'bar', 'qux'])).to.shallow.equal(true);
  });
  it('should return false if the object doesn\'t have the properties (array)', function () {
    var obj = ctx.obj;
    expect(hasKeypaths(obj, ['foo', 'bar', 'qux', 'nope'])).to.shallow.equal(false);
    expect(hasKeypaths(obj, ['nope'])).to.shallow.equal(false);
  });
  describe('deep equals', function() {
    beforeEach(function () {
      ctx.obj = {
        foo: {
          x: 1
        },
        bar: {
          x: {
            y: 1
          }
        },
        qux: 3
      };
      Object.getPrototypeOf(ctx.obj.bar).secret = true;
    });
    afterEach(function () {
      delete Object.prototype.secret;
      delete ctx.obj;
    });
    it('should return true if the object has the properties (object)', function () {
      var obj = ctx.obj;
      expect(hasKeypaths(obj, { foo: { x: 1 } })).to.shallow.equal(true);
      expect(hasKeypaths(obj, { 'foo.x': 1 })).to.shallow.equal(true);
      expect(hasKeypaths(obj, { 'foo.x': 1 }, true)).to.shallow.equal(true);
      expect(hasKeypaths(obj, { 'bar.x': { y: 1 } })).to.shallow.equal(true);
      expect(hasKeypaths(obj, { 'bar.x': { y: 1 } }, true)).to.shallow.equal(true);
    });
    it('should return false if the object doesn\'t have the properties (object)', function () {
      var obj = ctx.obj;
      expect(hasKeypaths(obj, { bar: { x: 5 } })).to.shallow.equal(false);
      expect(hasKeypaths(obj, { 'bar.x': 5 })).to.shallow.equal(false);
      expect(hasKeypaths(obj, { 'bar.x': 5 }, true)).to.shallow.equal(false);
      expect(hasKeypaths(obj, { 'bar.x': { y: 1 } }, false)).to.shallow.equal(false);
    });
    it('should return true if the object has the properties (array)', function () {
      var obj = ctx.obj;
      expect(hasKeypaths(obj, ['foo.x'])).to.shallow.equal(true);
      expect(hasKeypaths(obj, ['foo.x', 'bar', 'qux'])).to.shallow.equal(true);
      expect(hasKeypaths(obj, ['foo.x', 'bar.secret', 'qux'])).to.shallow.equal(true);
      expect(hasKeypaths(obj, ['foo.x', 'bar.secret', 'qux'], true)).to.shallow.equal(true);
    });
    it('should return false if the object doesn\'t have the properties (array)', function () {
      var obj = ctx.obj;
      expect(hasKeypaths(obj, ['foo.x', 'bar', 'qux', 'foo.nope'])).to.shallow.equal(false);
      expect(hasKeypaths(obj, ['foo.nope'])).to.shallow.equal(false);
      expect(hasKeypaths(obj, ['foo.x', 'bar.secret', 'qux'], false)).to.shallow.equal(false);
    });
  });
  describe('works with array functions like map', function() {
    beforeEach(function () {
      ctx.arr = [
        {
          bar: 1
        },
        {
          foo: 2,
          bar: 1,
          qux: 2
        },
        {
          foo: 3,
          bar: 1,
          koo: 3,
          goo: 3
        },
        {
          foo: 3,
          bar: 1,
          qux: 2
        }
      ];
    });
    afterEach(function () {
      delete ctx.arr;
    });
    it('should return true for objects that have the properties (object)', function () {
      var arr = ctx.arr;
      expect(arr.map(hasKeypaths({ bar:1 }))).to.equal([true, true, true, true]);
      expect(arr.map(hasKeypaths({ qux:2 }))).to.equal([false, true, false, true]);
    });
    it('should return true for objects that have the properties (array)', function () {
      var arr = ctx.arr;
      expect(arr.map(hasKeypaths(['bar']))).to.equal([true, true, true, true]);
      expect(arr.map(hasKeypaths(['bar', 'qux']))).to.equal([false, true, false, true]);
    });
  });
});
