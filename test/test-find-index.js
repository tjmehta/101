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

var findIndex = require('../find-index');

describe('findIndex', function () {
  var ctx = {};
  beforeEach(function () {
    ctx.arr = [
      {
        bar: 1
      },
      {
        foo: 2,
        bar: 2,
        qux: 2
      },
      [],
      {
        foo: 3,
        bar: 3,
        koo: 3,
        goo: 3
      }
    ];
    ctx.str = 'hello';
  });
  afterEach(function () {
    delete ctx.arr;
    delete ctx.str;
  });
  it('should return -1 in an empty list', function () {
    var arr = [];
    expect(findIndex(arr, function (v) { return v === 1; })).to.shallow.equal(-1);
  });
  it('should get the index of an item in an array/string that passes a given function', function () {
    var arr = ctx.arr;
    expect(findIndex(arr, isObject)).to.shallow.equal(0);
    expect(findIndex(arr, isArray)).to.shallow.equal(2);
    expect(findIndex(arr, isFunction)).to.shallow.equal(-1);
  });
  it('should get the index of an item in an array/string that passes a given function when used with map', function () {
    var arr = ctx.arr;
    expect([arr].map(findIndex(isObject))).to.equal([0]);
    expect([arr].map(findIndex(isArray))).to.equal([2]);
    expect([arr].map(findIndex(isFunction))).to.equal([-1]);
  });
  it('should error when given invalid arguments', function () {
    try {
      findIndex({});
    }
    catch (err) {
      expect(err.message).to.shallow.equal('first argument must be a list (have length) or function');
    }
    try {
      findIndex();
    }
    catch (err) {
      expect(err.message).to.shallow.equal('first argument must be a list (have length) or function');
    }
    try {
      findIndex(ctx.arr, {});
    }
    catch (err) {
      expect(err.message).to.shallow.equal('predicate must be a function');
    }
    try {
      findIndex(isArray)({});
    }
    catch (err) {
      expect(err.message).to.shallow.equal('list must have length property');
    }
    try {
      findIndex(isArray)();
    }
    catch (err) {
      expect(err.message).to.shallow.equal('list must have length property');
    }
  });
});
