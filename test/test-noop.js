var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var noop = require('../noop');

describe('noop', function () {
  it('should do nothing', function () {
    var doNothing = function () {};
    expect(noop.toString()).to.shallow.equal(doNothing.toString());
    expect(noop()).to.shallow.equal(undefined);
  });
});
