var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var values = require('../values');

describe('values', function () {
  it('should return all of the values for all '+
     'of the properties in a given object as '+
     'an Array', function () {
    expect(values({foo:'1', bar:'a'})).to.equal(['1', 'a']);
  });

  it('should handle object with no keys', function () {
    expect(values({})).to.equal([]);
  });
});
