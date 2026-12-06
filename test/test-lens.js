var Lab = require('@hapi/lab');
var lens = require('../lens');
var lab = exports.lab = Lab.script();
var describe = lab.describe;
var it = lab.it;
var beforeEach = lab.beforeEach;
var Code = require('./fixtures/code');
var expect = Code.expect;

describe('lens', function() {
  var toUpper = function(str) { return str.toUpperCase(); };
  var obj, arr;

  beforeEach(function () {
    obj = {
      foo: 'foo',
      bar: 'bar'
    };

    arr = ['foo', 'bar'];

  });

  it('should create a lense', function () {
    var l = lens('foo');

    expect(typeof l).to.shallow.equal('function');
    expect(typeof l.set).to.shallow.equal('function');
    expect(typeof l.mod).to.shallow.equal('function');
  });

  it('should create a lense for a given key', function () {
    var l = lens('foo');

    expect(l(obj)).to.shallow.equal('foo');
    expect(l.set('moo', obj).foo).to.shallow.equal('moo');
    expect(l.mod(toUpper, obj).foo).to.shallow.equal('FOO');
  });

  it('should create a lense with a given getter and setter', function () {
    var first = lens(
        function(arr) { return arr[0]; },
        function(val, arr) { var clone = arr.slice(); clone[0] = val; return clone; }
    );

    expect(first(arr)).to.shallow.equal('foo');
    expect(first.set('moo', arr)[0]).to.shallow.equal('moo');
    expect(first.mod(toUpper, arr)[0]).to.shallow.equal('FOO');
  });

  it('should create a curryied set and mod', function () {
    var l = lens('foo');

    expect(l(obj)).to.shallow.equal('foo');
    expect(l.set('moo')(obj).foo).to.shallow.equal('moo');
    expect(l.mod(toUpper)(obj).foo).to.shallow.equal('FOO');

    var first = lens(
        function(arr) { return arr[0]; },
        function(val, arr) { var clone = arr.slice(); clone[0] = val; return clone; }
    );

    expect(first(arr)).to.shallow.equal('foo');
    expect(first.set('moo')(arr)[0]).to.shallow.equal('moo');
    expect(first.mod(toUpper)(arr)[0]).to.shallow.equal('FOO');
  });
});
