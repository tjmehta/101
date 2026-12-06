var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var isEmpty = require('../is-empty');

describe('isEmpty', function () {
  it('should return true for empty', function () {
    expect(isEmpty([])).to.be.true();
    expect(isEmpty("")).to.be.true();
    expect(isEmpty({})).to.be.true();
  });
  it('should return false for non-empty', function () {
    expect(isEmpty(" ")).to.be.false();
    expect(isEmpty({x : "y"})).to.be.false();
    expect(isEmpty("a")).to.be.false();
    expect(isEmpty(" a")).to.be.false();
    expect(isEmpty([1])).to.be.false();
  });
  it('should error when given invalid arguments', function () {
    try {
      isEmpty(function() {});
    }
    catch (err) {
      expect(err.message).to.match(/string, array or object/);
    }
    try {
      isEmpty();
    }
    catch (err) {
      expect(err.message).to.match(/string, array or object/);
    }
  });
});
