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
var last = require('../last');

var hasProperties = require('../has-properties');

describe('hasProperties', function () {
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
    delete Object.prototype.qux;
  });
  it('should return true if the object has the properties (object)', function () {
    var obj = ctx.obj;
    expect(hasProperties(obj, { foo: 1 })).to.shallow.equal(true);
    expect(hasProperties(obj, { foo: 1, bar: 2 })).to.shallow.equal(true);
    expect(hasProperties(obj, { foo: 1, bar: 2, qux: 3 })).to.shallow.equal(true);
    expect(hasProperties(obj, { bar: 2, qux: 3 })).to.shallow.equal(true);
  });
  it('should return false if the object doesn\'t have the properties (object)', function () {
    var obj = ctx.obj;
    expect(hasProperties(obj, { foo: 1, bar: 2, qux: 3, nope: 4 })).to.shallow.equal(false);
    expect(hasProperties(obj, { bar: 5 })).to.shallow.equal(false);
    expect(hasProperties(obj, { bar: 2, nope: 4 })).to.shallow.equal(false);
    expect(hasProperties()).to.shallow.equal(false);
  });
  it('should return true if the object has the properties (array)', function () {
    var obj = ctx.obj;
    expect(hasProperties(obj, ['foo'])).to.shallow.equal(true);
    expect(hasProperties(obj, ['foo', 'bar', 'qux'])).to.shallow.equal(true);
  });
  it('should return false if the object doesn\'t have the properties (array)', function () {
    var obj = ctx.obj;
    expect(hasProperties(obj, ['foo', 'bar', 'qux', 'nope'])).to.shallow.equal(false);
    expect(hasProperties(obj, ['nope'])).to.shallow.equal(false);
  });
  describe('deep equals', function() {
    beforeEach(function () {
      ctx.obj = {
        foo: {
          x: 1
        },
        bar: 2,
        qux: 3
      };
    });
    afterEach(function () {
      delete ctx.obj;
    });
    it('should return true if the object has the properties (object)', function () {
      var obj = ctx.obj;
      expect(hasProperties(obj, { foo: { x: 1 } })).to.shallow.equal(true);
      expect(hasProperties(obj, { foo: { x: 1 } }, true)).to.shallow.equal(true);
    });
    it('should return false if the object doesn\'t have the properties (object)', function () {
      var obj = ctx.obj;
      expect(hasProperties(obj, { foo: { x: 1 } }, false)).to.shallow.equal(false);
      expect(hasProperties(obj, { bar: { x: 5 } })).to.shallow.equal(false);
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
        },
        {
          foo: {
            x: 1
          },
          bar: 1
        }
      ];
    });
    afterEach(function () {
      delete ctx.arr;
    });
    it('should return true for objects that have the properties (object)', function () {
      var arr = ctx.arr;
      expect(arr.map(hasProperties({ bar:1 }))).to.equal([true, true, true, true, true]);
      expect(arr.map(hasProperties({ qux:2 }))).to.equal([false, true, false, true, false]);
      expect(arr.map(hasProperties({ foo: { x: 1 } }))).to.equal([false, false, false, false, true]);
      expect(arr.map(hasProperties({ foo: { x: 1 } }, true))).to.equal([false, false, false, false, true]);
      expect(arr.map(hasProperties({ foo: { x: 1 } }, false))).to.equal([false, false, false, false, false]);
      expect(arr.map(hasProperties({ foo: last(arr).foo }, false))).to.equal([false, false, false, false, true]);
    });
    it('should return true for objects that have the properties (array)', function () {
      var arr = ctx.arr;
      expect(arr.map(hasProperties(['bar']))).to.equal([true, true, true, true, true]);
      expect(arr.map(hasProperties(['bar', 'qux']))).to.equal([false, true, false, true, false]);
      arr.forEach(function (obj) {
        Object.getPrototypeOf(obj).qux = 1;
      });
      expect(arr.map(hasProperties(['bar', 'qux']))).to.equal([true, true, true, true, true]);
      expect(arr.map(hasProperties(['bar', 'qux'], true))).to.equal([true, true, true, true, true]);
      expect(arr.map(hasProperties(['bar', 'qux'], false))).to.equal([false, true, false, true, false]);
    });
  });
});
