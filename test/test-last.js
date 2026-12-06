var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var last = require('../last');

describe('last', function () {
  it('should return the last a val from an array, string, or object', function () {
    expect(last([1, 2, 3])).to.shallow.equal(3);
    expect(last('123')).to.shallow.equal('3');
    expect(last(function (a) {})).to.shallow.equal('}');
    expect(last(null)).to.shallow.equal(undefined);
  });
});
