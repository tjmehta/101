var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var clone = require('clone');
var del = require('../del');
var pluck = require('../pluck');

describe('del', function () {
  it('should del a key with value on a object', function () {
    var obj = {
      foo: 1,
      bar: 1,
      qux: 1
    };

    var key = 'bar';

    var expected = clone(obj);
    delete expected[key];

    expect(del(obj, key)).to.equal(expected);
    expect(obj[key]).to.shallow.equal(undefined); // original obj modified
  });
  it('should support keypaths', function () {
    var obj = {
      foo: {
        moo: 1,
        boo: 2
      },
      bar: 1,
      qux: 1
    };

    var key = 'foo.moo';

    var expected = clone(obj);
    delete expected.foo.moo;

    expect(del(obj, key)).to.equal(expected);
    expect(obj.foo.moo).to.shallow.equal(undefined); // original obj modified
  });
  it('should ignore a keypath that ends in a function call', function () {
    var called = false;
    var obj = { foo: function () { called = true; } };
    expect(del(obj, 'foo()')).to.shallow.equal(obj);
    expect(Object.keys(obj)).to.equal(['foo']);
    expect(called).to.be.false();
  });
  it('should del a set of keys when given an array', function () {
    var obj = {
      foo: 1,
      bar: 1,
      qux: 1
    };

    var delKeys = ['foo', 'bar'];

    var expected = clone(obj);
    delete expected.foo;
    delete expected.bar;

    expect(del(obj, delKeys)).to.equal(expected);
    expect(obj.foo).to.shallow.equal(undefined); // original obj modified
    expect(obj.bar).to.shallow.equal(undefined); // original obj modified
  });
  it('should del a set of keys when given an array when used with array functions', function () {
    var objs = [
      {
        bar: 1
      },
      {
        foo: 2,
        bar: 2,
        qux: 2
      },
      {
        foo: 3,
        bar: 3,
        koo: 3,
        goo: 3
      }
    ];

    var delKeys = ['foo', 'bar'];

    var expected = objs.map(function (obj) {
      var copy = clone(obj);
      delete copy.foo;
      delete copy.bar;
      return copy;
    });
    expect(objs.map(del(delKeys))).to.equal(expected);
    expect(objs.map(pluck('foo'))).to.equal([undefined, undefined, undefined]); // original obj modified
  });
  describe('errors', function() {
    it('should error when given two args that artent str, val or obj, obj', function () {
      try {
        del(/what/, /what/);
      }
      catch (err) {
        expect(err).to.exist();
      }
    });
    it('should throw a TypeError when given an object and a key that is not a string, number or array', function () {
      expect(function () {
        del({}, {});
      }).to.throw(TypeError, 'Invalid arguments: expected str, val or val, obj');
    });
  });
});
