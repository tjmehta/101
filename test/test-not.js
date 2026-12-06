var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var isString = require('../is-string');
var not = require('../not');

describe('not', function() {
  it('should inverse a function (and work with array functions)', function () {
    expect([true, 1, 'hey'].map(not(isString)))
      .to.equal([true, true, false]);
  });
  it('should inverse a function (and work with array functions)', function () {
    expect([true, 1, false].map(not))
      .to.equal([false, false, true]);
  });
});
