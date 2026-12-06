var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var clone = require('../clone');
var put = require('../put');
var set = require('../set');

describe('put', function () {
  it('should put a value at a key on a new object', function () {
    var obj = {
      foo: 1,
      bar: 1,
      qux: 1
    };

    var key = 'bar';
    var val = 100;

    var original = clone(obj);

    var expected = clone(obj);
    expected[key] = val;

    expect(put(obj, key, val)).to.equal(expected);
    expect(obj).to.equal(original); // original not modified
  });

  it('should put a value at a key when used with array functions', function () {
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

    var originals = clone(objs);

    var expected = objs.map(function (obj) {
      var out = clone(obj);
      out[key] = val;
      return out;
    });
    expect(objs.map(put(key, val))).to.equal(expected);
    expect(objs).to.equal(originals); // original not modified
  });

  it('should put a key-value set on a new object', function () {
    var obj = {
      foo: 1,
      bar: 1,
      qux: 1
    };

    var key = 'bar';
    var val = 100;
    var putObj = set({}, key, val);

    var original = clone(obj);

    var expected = clone(obj);
    expected[key] = val;

    expect(put(obj, putObj)).to.equal(expected);
    expect(obj).to.equal(original); // original not modified
  });

  it('should put a key-value set when used with array functions', function () {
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
    var putObj = set({}, key, val);

    var originals = clone(objs);

    var expected = objs.map(function (obj) {
      var out = clone(obj);
      out[key] = val;
      return out;
    });
    expect(objs.map(put(putObj))).to.equal(expected);
    expect(objs).to.equal(originals); // original not modified
  });

  describe('keypaths', function () {
    it('should put via keypath object', function () {
      var obj = {
        foo: {
          bar: 1
        }
      }
      var expected = {
        foo: {
          bar: 1,
          qux: 1
        },
        yolo: {
          dolo: 1
        }
      }
      var out = put(obj, { 'foo.qux': 1, 'yolo.dolo': 1 })
      expect(out).to.equal(expected)
    });

    it('should put via keypath and val', function () {
      var obj = {
        foo: {
          bar: 1
        }
      }
      var expected = {
        foo: {
          bar: 1,
          qux: 1
        }
      }
      var out = put(obj, 'foo.qux', 1)
      expect(out).to.equal(expected)
    });

    it('should keep sibling keys when putting a deep keypath with (key, val) (#140)', function () {
      var obj = { foo: { bar: 1 } };
      var out = put('foo.qux', 1)(obj);
      expect(out).to.equal({ foo: { bar: 1, qux: 1 } });
      expect(obj).to.equal({ foo: { bar: 1 } }); // original not modified
    });
  });

  it("shouldn't change the type of the object", function () {
    var obj = new Date();

    var key = 'bar';
    var val = 100;

    var expected = clone(obj);
    expected[key] = val;

    var result = put(obj, key, val);
    expect(result).to.equal(expected);
    expect(result instanceof Date).to.shallow.equal(true);
  });

  it('should put a numeric key when given (key, val) and used as a partial', function () {
    var arr = ['foo', 'bar'];
    var result = put(0, 'qux')(arr);
    expect(result).to.equal(['qux', 'bar']);
    expect(result).to.not.shallow.equal(arr);
    expect(arr).to.equal(['foo', 'bar']); // original not modified
  });

  describe('errors', function() {
    it('should error when given two args other than (key, value) or (obj, putObj)', function () {
      try { put(/whatever/, /whatever/); }
      catch (err) { expect(err).to.exist(); }
    });

    it('should error when given no args', function () {
      try { put(); }
      catch (err) { expect(err).to.exist(); }
    });

    it('should error when one arg other than putObj', function () {
      try { put("anything"); }
      catch (err) { expect(err).to.exist(); }
    });
  });
});
