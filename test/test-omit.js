var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var omit = require('../omit');

describe('omit', function () {
  it('should omit keys from an object', function () {
    var obj = {
      foo: 1,
      bar: 1,
      qux: 1
    };
    expect(omit(obj, 'bar')).to.equal({
      foo: 1,
      qux: 1
    });
    expect(omit(obj, ['bar'])).to.equal({
      foo: 1,
      qux: 1
    });
    expect(omit(obj, 'foo', 'bar')).to.equal({
      qux: 1,
    });
    expect(omit(obj, ['foo', 'bar'])).to.equal({
      qux: 1,
    });
    expect(omit(obj, ['foo', 'bar'], 'qux')).to.equal({});
    expect(omit(obj, ['foo', 'bar'], ['qux'])).to.equal({});
    expect(omit(obj)).to.equal(obj);
    expect(omit(obj, [])).to.equal(obj);
  });
  it('should omit keys from objects in an array when used with map', function () {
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
    expect(objs.map(omit('bar'))).to.equal([
      {},
      {
        foo: 2,
        qux: 2
      },
      {
        foo: 3,
        koo: 3,
        goo: 3
      }
    ]);
    expect(objs.map(omit(['bar']))).to.equal([
      {},
      {
        foo: 2,
        qux: 2
      },
      {
        foo: 3,
        koo: 3,
        goo: 3
      }
    ]);
    expect(objs.map(omit('foo', 'bar'))).to.equal([
      {},
      {
        qux: 2
      },
      {
        koo: 3,
        goo: 3
      }
    ]);
    expect(objs.map(omit(['foo', 'bar']))).to.equal([
      {},
      {
        qux: 2
      },
      {
        koo: 3,
        goo: 3
      }
    ]);
    expect(objs.map(omit(['foo', 'bar'], 'qux'))).to.equal([
      {},
      {},
      {
        koo: 3,
        goo: 3
      }
    ]);
    expect(objs.map(omit(['foo', 'bar'], ['qux']))).to.equal([
      {},
      {},
      {
        koo: 3,
        goo: 3
      }
    ]);
    var objs2 = [
      {
        bar: 1
      },
      {
        foo: { bar: 2 },
        bar: 2,
        qux: 2
      },
      {
        foo: { bar: 3 },
        bar: 3,
        koo: 3,
        goo: 3
      }
    ];
    expect(objs2.map(omit(['foo.bar', 'bar'], ['qux']))).to.equal([
      {},
      { foo: {} },
      {
        foo: {},
        koo: 3,
        goo: 3
      }
    ]);
    expect(objs.map(omit())).to.equal(objs);
    expect(objs.map(omit([]))).to.equal(objs);
  });
});
