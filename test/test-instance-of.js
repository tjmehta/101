var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var instanceOf = require('../instance-of');

describe('instanceOf', function () {
  it('should return true for instances of a class when used with map', function () {
    var regexps = [/one/, /two/];
    expect(regexps.map(instanceOf(RegExp)))
      .to.equal([true, true]);
  });
  it('should return false for non-instance of a class when used with map', function () {
    var nonRegExps = ['string', function () {}, [], true, {}, null, undefined];
    expect(nonRegExps.map(instanceOf(RegExp)))
      .to.equal([false, false, false, false, false, false, false]);
  });
});
