var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var isObject = require('../is-object');

describe('isObject', function () {
  it('should return true for objects', function () {
    expect(isObject({foo:'bar'})).to.be.true();
  });
  it('should return false for non-objects', function () {
    expect(isObject(['foo'])).to.be.false();
    expect(isObject('foo')).to.be.false();
    expect(isObject(101)).to.be.false();
    expect(isObject(function () {})).to.be.false();
    expect(isObject(/re/)).to.be.false();
    expect(isObject(null)).to.be.false();
    expect(isObject(undefined)).to.be.false();
    expect(isObject(new String('hey'))).to.be.false();
    expect(isObject(new Number(101))).to.be.false();
  });
});
