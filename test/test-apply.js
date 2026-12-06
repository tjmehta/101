var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var before = lab.before;
var after = lab.after;
var Code = require('./fixtures/code');
var expect = Code.expect;

var apply = require('../apply');

describe('apply', function () {
  var ctx = {};
  before(function () {
    ctx.args = [1,2,3];
  });
  after(function () {
    delete ctx.args;
  });
  it('should apply context and arguments to a function - working array functions', function () {
    expect([sum].map(apply(null, ctx.args))).to.equal([sum.apply(null, ctx.args)]);
  });
  describe('context', function() {
    before(function () {
      ctx.ctx = { foo: 1 };
    });
    after(function () {
      delete ctx.ctx;
    });
    it('should apply context and arguments to a function - working array functions', function () {
      var context = {};
      apply(context)(checkContext);
      function checkContext () {
        return expect(this).to.equal(context);
      }
    });
  });
});

function sum (/* args */) {
  var args = Array.prototype.slice.call(arguments);
  return args.reduce(function (memo, item) {
    return memo + item;
  }, 0);
}

