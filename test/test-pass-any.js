var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var before = lab.before;
var after = lab.after;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var isString = require('../is-string');
var isFunction = require('../is-function');

var passAny = require('../pass-any');

describe('passAny', function () {
  var ctx = {};
  before(function () {
    ctx.arr = [true, 'foo', 'bar', 'qux'];
    ctx.ctx = { foo: 1 };
  });
  after(function () {
    delete ctx.arr;
    delete ctx.ctx;
  });
  it('should work with array functions', function () {
    expect(ctx.arr.filter(passAny(isString, isFunction)))
      .to.equal(ctx.arr.filter(isStringOrFunction));
  });
  it('should apply its context to the functions', function () {
    ctx.arr.forEach(passAny(checkContext).bind(ctx.ctx));
    function checkContext () {
      return expect(this).to.equal(ctx.ctx);
    }
  });
  it('should throw an error if it receives non-function args', function () {
    try {
      ctx.arr.forEach(passAny(true, false));
    }
    catch (err) {
      expect(err.message).to.shallow.equal('all funcs should be functions');
    }
  });
});

function isStringOrFunction (item) {
  return isString(item) || isFunction(item);
}
