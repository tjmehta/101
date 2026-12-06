var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var pluck = require('../pluck');

describe('pluck', function () {
  it('should pluck a key from an object', function () {
    var obj = {
      foo: 1,
      bar: 1,
      qux: 1
    };
    expect(pluck(obj, 'bar')).to.shallow.equal(1);
    expect(pluck(obj, ['bar'])).to.shallow.equal(1);
    expect(pluck(obj)).to.shallow.equal(undefined);
    expect(pluck(obj, [])).to.shallow.equal(undefined);
  });
  it('should pluck keys from objects in an array when used with map', function () {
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
    expect(objs.map(pluck('bar'))).to.equal([
      1,
      2,
      3
    ]);
    expect(objs.map(pluck(['bar']))).to.equal([
      1,
      2,
      3
    ]);
    expect(objs.map(pluck())).to.equal([
      undefined, undefined, undefined
    ]);
    expect(objs.map(pluck([]))).to.equal([
      undefined, undefined, undefined
    ]);
  });
  describe('isKeypath', function() {
    var objs = [{
      foo: {
        bar: 1
      },
      'foo.bar': 2
    }];
    var obj = objs[0];
    describe('true and default', function () {
      it('should pluck a keypath from an object', function () {
        expect(pluck(obj, 'foo.bar')).to.shallow.equal(1);
        expect(pluck(obj, 'foo.bar', true)).to.shallow.equal(1);
      });
      it('should pluck keypaths from objects in an array when used with map', function () {
        expect(objs.map(pluck('foo.bar'))).to.equal([1]);
        expect(objs.map(pluck('foo.bar', true))).to.equal([1]);
      });
    });
    describe('false', function () {
      it('should pluck a key from an object', function () {
        expect(pluck(obj, 'foo.bar', false)).to.shallow.equal(2);
      });
      it('should pluck keys from objects in an array when used with map', function () {
        expect(objs.map(pluck('foo.bar', false))).to.equal([2]);
      });
    });
  });
});
