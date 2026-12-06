var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var or = require('../or');

describe('or', function() {
  it('should work with reduce', function () {
    expect([true, true, true].reduce(or)).to.shallow.equal(true);
    expect([true, false, false].reduce(or)).to.shallow.equal(true);
    expect([false, false, false].reduce(or)).to.shallow.equal(false);
  });
});
