var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var equals = require('../equals');

describe('equals', function() {
  it('should work like Object.is', function () {
    var obj = {};
    var compares = [
      ['hey', 'hey'],
      [2, 2],
      [obj, obj],
      ['hey', 'hey'],
      [2, '3'],
      [obj, {}],
      [false, ''],
      [+0, -0],
      [Number.NaN, NaN],
      [0, 0],
      [0, 1]
    ];
    compares.forEach(function (items) {
      expect(equals(items[0], items[1])).to.shallow.equal(Object.is(items[0], items[1]));
    });
    // Monkey patching Object.is, better way?
    var temp = Object.is;
    Object.is = false;
    compares.forEach(function (items) {
      expect(equals(items[0], items[1])).to.shallow.equal(temp(items[0], items[1]));
    });
    Object.is = temp;
  });
  it('should works with array functions', function () {
    expect([1,2,3].map(equals(1))).to.equal([true, false, false]);
  });
});
