var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var clone = require('../clone');

// very simple test primarily checking exportation, see npm `clone` module...
describe('clone', function () {
  it('should clone an object', function () {
    var obj = {
      foo: 1,
      bar: 1,
      qux: 1
    };
    expect(clone(obj)).to.equal({
      foo: 1,
      bar: 1,
      qux: 1
    });
  });
});
