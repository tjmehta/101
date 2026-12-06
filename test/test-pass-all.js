var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var before = lab.before;
var after = lab.after;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var isString = require('../is-string');

var passAll = require('../pass-all');

describe('passAll', function () {
  before(function () {
    this.arr = [true, 'foo', 'bar', 'qux', ''];
    this.ctx = { foo: 1 };
  });
  after(function () {
    delete this.arr;
    delete this.ctx;
  });
  it('should work with array functions', function () {
    expect(this.arr.filter(passAll(isString, Boolean)))
      .to.equal(this.arr.filter(isStringAndTruthy));
  });
  it('should apply its context to the functions', function () {
    var self = this;
    this.arr.forEach(passAll(checkContext).bind(this.ctx));
    function checkContext () {
      return expect(this).to.equal(self.ctx);
    }
  });
  it('should throw an error if it receives non-function args', function () {
    try {
      this.arr.forEach(passAll(true, false));
    }
    catch (err) {
      expect(err.message).to.shallow.equal('all funcs should be functions');
    }
  });
});

function isStringAndTruthy (item) {
  return isString(item) && Boolean(item);
}
