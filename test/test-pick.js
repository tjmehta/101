var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var pick = require('../pick');

var Animal = function (obj) {
  var self = this
  Object.keys(obj).forEach(function (key) {
    var val = obj[key]
    self[key] = val
  })
}

describe('pick', function () {
  it('should pick keys from an object', function () {
    var obj = {
      foo: 1,
      bar: 1,
      qux: 1
    };
    expect(pick(obj, 'bar')).to.equal({
      bar: 1
    });
    expect(pick(obj, ['bar'])).to.equal({
      bar: 1
    });
    expect(pick(obj, 'foo', 'bar')).to.equal({
      foo: 1,
      bar: 1
    });
    expect(pick(obj, ['foo', 'bar'])).to.equal({
      foo: 1,
      bar: 1
    });
    expect(pick(obj, ['foo', 'bar'], 'qux')).to.equal({
      foo: 1,
      bar: 1,
      qux: 1
    });
    expect(pick(obj, ['foo', 'bar'], ['qux'])).to.equal({
      foo: 1,
      bar: 1,
      qux: 1
    });
    expect(pick(obj)).to.equal({});
    expect(pick(obj, [])).to.equal({});
    expect(pick(obj, RegExp('a'))).to.equal({
      bar: 1
    });
    expect(pick(obj, RegExp('a'), 'foo')).to.equal({
      foo: 1,
      bar: 1
    });
    expect(pick(obj, [RegExp('q|b')], 'bar')).to.equal({
      bar: 1,
      qux: 1
    });
    expect(pick(obj, [RegExp('q'), RegExp('f')], ['bar'])).to.equal({
      foo: 1,
      bar: 1,
      qux: 1
    });
    expect(pick(obj, [RegExp('q'), 'foo'], 'bar')).to.equal({
      foo: 1,
      bar: 1,
      qux: 1
    });
    expect(pick(obj, [RegExp('x$'), 'foo'], [RegExp('b')])).to.equal({
      foo: 1,
      bar: 1,
      qux: 1
    });
  });
  it('should pick keys from objects when using keypaths', function () {
    var obj = {
      koo: 1,
      qux: 1,
      fiz: {
        buz: 1
      },
      'fiz.buz': 2
    };
    expect(pick(obj, 'fiz')).to.equal({ fiz: { buz: 1 } });
    expect(pick(obj, 'fiz.buz')).to.equal({ fiz: { buz: 1 } });
    expect(pick(obj, '["fiz.buz"]')).to.equal({ 'fiz.buz': 2 });
    expect(pick(obj, 'fiz.nop')).to.equal({});
  });
  it('should pick keys/keypaths from objects using RegExp', function () {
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
      },
      {
        deep: {
          keypath: 1
        }
      }
    ];
    expect(objs.map(pick(RegExp('q|g')))).to.equal([
      {},
      {
        qux: 2
      },
      {
        goo: 3
      },
      { }
    ]);
    expect(objs.map(pick(RegExp('BAR', 'i'), 'foo'))).to.equal([
      {
        bar: 1
      },
      {
        foo: 2,
        bar: 2
      },
      {
        foo: 3,
        bar: 3
      },
      { }
    ]);
    expect(objs.map(pick([RegExp('b')], 'foo'))).to.equal([
      {
        bar: 1
      },
      {
        foo: 2,
        bar: 2
      },
      {
        foo: 3,
        bar: 3
      },
      { }
    ]);
    expect(objs.map(pick([RegExp('b'), 'qux'], ['foo']))).to.equal([
      {
        bar: 1
      },
      {
        bar: 2,
        foo: 2,
        qux: 2
      },
      {
        foo: 3,
        bar: 3
      },
      { }
    ]);
    expect(objs.map(pick([RegExp('b'), RegExp('^f')], [RegExp('oo$')]))).to.equal([
      {
        bar: 1
      },
      {
        bar: 2,
        foo: 2
      },
      {
        bar: 3,
        foo: 3,
        koo: 3,
        goo: 3
      },
      { }
    ]);
    expect(objs.map(pick([RegExp('^d')]))).to.equal([
      { },
      { },
      { },
      {
        deep: {
          keypath: 1
        }
      },
    ]);
  });
  it('should pick keypaths inside arrays using RegExp', function () {
    var obj = { list: [{ foo: 1, bar: 2 }, 3], other: 5 };
    expect(pick(obj, /^list/)).to.equal({ list: [{ foo: 1, bar: 2 }, 3] });
    expect(pick(obj, /^list\[0\]\.foo$/)).to.equal({ list: [{ foo: 1 }] });
    expect(pick(/^\[0\]/)([{ foo: 1 }, 2])).to.equal({ 0: { foo: 1 } });
  });
  it('should pick keys from objects in an array when used with map', function () {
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
      }, {
        yolo: undefined,
        yoloyolo: false
      }
    ];
    expect(objs.map(pick('bar'))).to.equal([
      {
        bar: 1
      },
      {
        bar: 2
      },
      {
        bar: 3
      },
      {}
    ]);
    expect(objs.map(pick(['bar']))).to.equal([
      {
        bar: 1
      },
      {
        bar: 2
      },
      {
        bar: 3
      },
      {}
    ]);
    expect(objs.map(pick('foo', 'bar'))).to.equal([
      {
        bar: 1
      },
      {
        foo: 2,
        bar: 2
      },
      {
        foo: 3,
        bar: 3
      },
      {}
    ]);
    expect(objs.map(pick(['foo', 'bar']))).to.equal([
      {
        bar: 1
      },
      {
        foo: 2,
        bar: 2
      },
      {
        foo: 3,
        bar: 3
      },
      {}
    ]);
    expect(objs.map(pick(['foo', 'bar'], 'qux'))).to.equal([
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
        bar: 3
      },
      {}
    ]);
    expect(objs.map(pick(['foo', 'bar'], ['qux']))).to.equal([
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
        bar: 3
      },
      {}
    ]);
    expect(objs.map(pick(['foo', 'bar', 'qux', 'yolo', 'yoloyolo']))).to.equal([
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
        bar: 3
      }, {
        yolo: undefined,
        yoloyolo: false
      }
    ]);
    expect(objs.map(pick())).to.equal([
      {}, {}, {}, {}
    ]);
    expect(objs.map(pick([]))).to.equal([
      {}, {}, {}, {}
    ]);
    objs = [
      new Animal({ bar: 1 })
    ]
    expect(objs.map(pick('bar'))).to.equal([
      { bar: 1 }
    ]);
  });
});
