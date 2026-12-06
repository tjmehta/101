var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var xor = require('../xor');

describe('xor', function() {
  it('should work with reduce', function () {
    expect([true, true, true].reduce(xor, true)).to.shallow.equal(false);
    expect([false, false, false].reduce(xor, false)).to.shallow.equal(false);
    expect([false, false, false].reduce(xor, true)).to.shallow.equal(true);
    expect([true, false, false].reduce(xor)).to.shallow.equal(true);
    expect([false, true, false].reduce(xor)).to.shallow.equal(true);
    expect([false, false, true].reduce(xor)).to.shallow.equal(true);
    expect([false, true, true].reduce(xor)).to.shallow.equal(false);
    expect([true, false, true].reduce(xor)).to.shallow.equal(false);
    expect([true, true, false].reduce(xor)).to.shallow.equal(false);
  });
});
