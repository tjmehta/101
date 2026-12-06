var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var bindAll = require('../bind-all');

describe('bind-all', function() {
  it('should bind all the methods', function () {
    var res;
    var Test = function() {
      bindAll(this);
      this.run(this.fn);
    };
    Test.prototype = {
      run: function(fn) { return fn(); },
      fn: function() { res = this instanceof Test; }
    };
    new Test();

    expect(res).to.be.true();
  });

  it('should bind only the specified method', function () {
    var binded;
    var unbinded;
    var Test = function() {
      bindAll(this, ['fn']);
      this.run(this.fn, this.not);
    };
    Test.prototype = {
      run: function(one, two) { one(); two(); },
      fn: function() { binded = this instanceof Test; },
      not: function() { unbinded = this instanceof Test; }
    };
    new Test();

    expect(binded).to.be.true();
    expect(unbinded).to.be.false();
  });

  it('should bind an array with multiple keys', function () {
    var binded;
    var also;
    var Test = function() {
      bindAll(this, ['fn', 'also']);
      this.run(this.fn, this.also);
    };
    Test.prototype = {
      run: function(one, two) { one(); two(); },
      fn: function() { binded = this instanceof Test; },
      also: function() { also = this instanceof Test; }
    };
    new Test();

    expect(binded).to.be.true();
    expect(also).to.be.true();
  });

  it('should trow an error when a wrong format is passed', function () {
    var object = {};
    expect(bindAll.bind(this, object, 'key')).to.throw(TypeError);
  });

  it('should return the original object', function () {
    var object = {
      hello: function() {}
    };

    expect(bindAll(object)).to.equal(object);
  });

  it('should return the original empty object', function () {
    var object = {};
    var res = bindAll(object);

    expect(res).to.equal(object);
  });

  it('should not try to bind non-functions keys', function () {
    var object = {
      bool: true,
      str: 'hello',
      call: function() {},
    };

    expect(bindAll(object)).to.equal(object);
  });

  it('should not fail when we specify a non-existing key', function () {
    var object = {
      call: function() {}
    };

    expect(bindAll(object, ['call', 'world'])).to.equal(object);
  });
});
