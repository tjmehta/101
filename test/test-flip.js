var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var flip = require('../flip');

function prefix(pre, str) {
  return pre + str;
}

describe('flip', function() {
  it('should flip a function', function () {
    expect(flip(prefix)('hello', '_')).to.shallow.equal('_hello');
  });
});
