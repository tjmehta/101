var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var clone = require('clone');
var set = require('../set');
var pluck = require('../pluck');

describe('set', function () {
  it('should set a key with value on a object', function () {
    var obj = {
      foo: 1,
      bar: 1,
      qux: 1
    };

    var key = 'bar';
    var val = 100;

    var expected = clone(obj);
    expected[key] = val;

    expect(set(obj, key, val)).to.equal(expected);
    expect(obj[key]).to.shallow.equal(100); // original obj modified
  });
  it('should set a key with a val when used with array functions', function () {
    var objs = [
      {
        bar: 1
      },
      {
        foo: 2,
        bar: 2,
      },
      {
        foo: 3,
        bar: 3,
        koo: 3,
        goo: 3
      }
    ];
    var key = 'bar';
    var val = 100;
    var expected = objs.map(function (obj) {
      var out = clone(obj);
      out[key] = val;
      return out;
    });
    expect(objs.map(set(key, val))).to.equal(expected);
    expect(objs.map(pluck(key))).to.equal([100, 100, 100]); // original obj modified
  });
  it('should set a set of keys and vals when given an object', function () {
    var obj = {
      foo: 1,
      bar: 1,
      qux: 1
    };

    var key = 'bar';
    var val = 100;
    var setObj = {};
    setObj[key] = val;

    var expected = clone(obj);
    expected[key] = val;

    expect(set(obj, setObj)).to.equal(expected);
    expect(obj[key]).to.shallow.equal(100); // original obj modified
  });
  it('should set the right value when given an object and a keypath', function () {
    var obj = {
      foo: 1,
      qux: 1
    };

    var expected = {
      foo: 1,
      bar: {
        baz: 100
      },
      qux: 1
    };

    expect(set(obj, 'bar.baz', 100)).to.equal(expected);
    expect(obj).to.equal(expected);
  });
  it('should set the right value when given an object and a keypath object', function () {
    var obj = {
      foo: 1,
      qux: 1
    };

    var keypathObj = {
      'bar.baz' : 100,
      yolo: 1
    };

    var expected = {
      foo: 1,
      bar: {
        baz: 100
      },
      qux: 1,
      yolo: 1
    };
    expect(set(obj, keypathObj)).to.equal(expected);
    expect(obj).to.equal(expected);
  });
  it('should set a set of keys and vals when given an object when used with array functions', function () {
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
    var key = 'bar';
    var val = 100;
    var setObj = {};
    setObj[key] = val;
    var expected = objs.map(function (obj) {
      var copy = clone(obj);
      copy[key] = val;
      return copy;
    });
    expect(objs.map(set(setObj))).to.equal(expected);
    expect(objs.map(pluck(key))).to.equal([100, 100, 100]); // original obj modified
  });
  it('should set a numeric key when given (key, val) and used as a partial', function () {
    var arr = ['foo', 'bar'];
    expect(set(0, 'qux')(arr)).to.shallow.equal(arr);
    expect(arr).to.equal(['qux', 'bar']);
  });
  describe('deep', function () {
    it('should set a deep keypath', function () {
      const obj = {
        // foo: 1,
        bar: 2
      }
      const out = set(obj, 'foo.qux', 100);
      expect(out).to.equal({ foo: { qux: 100 }, bar: 2 });
    })
    it('should create an array for a number in brackets and an object for a string', function () {
      expect(set({}, 'foo[0].bar', 1)).to.equal({ foo: [{ bar: 1 }] });
      expect(set({}, 'foo["qux"].bar', 1)).to.equal({ foo: { qux: { bar: 1 } } });
    })
    it('should keep existing keys when a keypath starts with a bracket', function () {
      expect(set({ 'a.b': { foo: 1 } }, '["a.b"].bar', 2)).to.equal({ 'a.b': { foo: 1, bar: 2 } });
    })
    it('should keep sibling keys when setting a deep keypath with (key, val) (#140)', function () {
      var obj = { foo: { qux: 1 } };
      expect(set('foo.bar', true)(obj)).to.shallow.equal(obj);
      expect(obj).to.equal({ foo: { qux: 1, bar: true } });
      expect(set({ foo: { qux: 1 } }, 'foo.bar', true)).to.equal({ foo: { qux: 1, bar: true } });
    })
  })
  describe('errors', function() {
    it('should error when given two args that artent str, val or obj, obj', function () {
      try {
        set(/what/, /what/);
      }
      catch (err) {
        expect(err).to.exist();
      }
    });
  });
});
