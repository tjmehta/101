var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var and = require('../and');

describe('and', function() {
  it('should work with reduce', function () {
    expect([true, true, false].reduce(and)).to.shallow.equal(false);
    expect([true, true, true].reduce(and)).to.shallow.equal(true);
  });
});
