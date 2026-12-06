var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var isString = require('../is-string');

describe('isString', function () {
  it('should return true for numbers', function () {
    expect(isString('foo')).to.be.true();
    expect(isString(new String('hey'))).to.be.true();
  });
  it('should return false for non-numbers', function () {
    expect(isString(['foo'])).to.be.false();
    expect(isString(function () {})).to.be.false();
    expect(isString(101)).to.be.false();
    expect(isString({})).to.be.false();
    expect(isString(/re/)).to.be.false();
    expect(isString(true)).to.be.false();
    expect(isString(null)).to.be.false();
    expect(isString(undefined)).to.be.false();
    expect(isString(new Number(101))).to.be.false();
  });
});
