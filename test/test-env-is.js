var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var envIs = require('../env-is');

describe('envIs', function() {
  it('should return true when the argument matches the environment', function () {
    process.env.NODE_ENV='test';
    expect(envIs('test')).to.shallow.equal(true);
  });
  it('should return false when the argument doesnt match the environment', function () {
    process.env.NODE_ENV='test';
    expect(envIs('development')).to.shallow.equal(false);
  });
  it('should "or" if passed multiple environments', function () {
    process.env.NODE_ENV='test';
    expect(envIs('development', 'test')).to.shallow.equal(true);
  });
});
