var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var assign = require('../assign');

// very simple test primarily checking exportation, see npm `assign` module...
describe('assign', function () {
  it('should assign an object', function () {
    var obj = {
      foo: 1,
      bar: 1,
      qux: 1
    };
    var obj2 = {
      you: 1
    };
    var assigned = assign(obj, obj2);
    expect(assigned).to.equal(obj);
    expect(assigned).to.equal({
      foo: 1,
      bar: 1,
      qux: 1,
      you: 1
    });
  });
  it('should support partial functionality', function () {
    var obj = {
      foo: 1,
      bar: 1,
      qux: 1
    };
    var obj2 = {
      you: 1
    };
    var assignPartial = assign(obj2);
    var assigned = assignPartial(obj); // works great with map
    expect(assigned).to.equal(obj);
    expect(assigned).to.equal({
      foo: 1,
      bar: 1,
      qux: 1,
      you: 1
    });
  });
  it('should throw an error if source is undefined', function () {
    try {
      assign(undefined, {});
    }
    catch (e) {
      expect(e.message).to.shallow.equal('Cannot convert first argument to object');
    }
  });
  it('should throw an error if source is null', function () {
    try {
      assign(null, {});
    }
    catch (e) {
      expect(e.message).to.shallow.equal('Cannot convert first argument to object');
    }
  });
  it('should just return the target if sources are undefined or null', function () {
    var obj = {};
    expect(assign(obj, null)).to.equal(obj);
    expect(assign(obj, undefined)).to.equal(obj);
  });
});
