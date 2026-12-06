var Lab = require('@hapi/lab');
var curry = require('../curry');
var lab = exports.lab = Lab.script();
var describe = lab.describe;
var it = lab.it;
var beforeEach = lab.beforeEach;
var Code = require('./fixtures/code');
var expect = Code.expect;

describe('curry', function() {
  var x, y, f, g, h;

  beforeEach(function () {
    var slice = Array.prototype.slice;

    f = function(a) {
      return a;
    };

    g = function(a, b) {
      return a + b;
    };

    h = function() {
      return slice.call(arguments).join();
    };

    x = Math.random();
    y = Math.random();

  });

  it('curry(f)(1) should be identical to f(1)', function () {
    var expected = f(x);
    var curryF = curry(f);
    var actual = curryF(x);
    expect(actual).to.shallow.equal(expected);
  });

  it('curry(g)(1)(2) should be identical to g(1, 2)', function () {
    var expected = g(x, y);
    var curryG = curry(g);
    var actual = curryG(x)(y);
    expect(actual).to.shallow.equal(expected);
  });

  it('curry(g)(1, 2) should be identical to g(1, 2)', function () {
    var expected = g(x, y);
    var curryG = curry(g);
    var actual = curryG(x, y);
    expect(actual).to.shallow.equal(expected);
  });

  it('curry(h, 3)(1, 2, 3) should be identical to h(1, 2, 3)', function () {
    var expected = h(x, y, y);
    var curryH = curry(h, 3);
    var actual = curryH(x, y, y);
    expect(actual).to.shallow.equal(expected);
  });

  it('curry(g)(1, 2, 3) should be identical to g(1, 2)', function () {
    var expected = g(x, y);
    var curryG = curry(g);
    var actual = curryG(x, y, y);
    expect(actual).to.shallow.equal(expected);
  });

  it('curry(h, 2)(1, 2, 3) should be identical to h(1, 2)', function () {
    var expected = h(x, y);
    var curryH = curry(h, 2);
    var actual = curryH(x, y, y);
    expect(actual).to.shallow.equal(expected);
  });
});
