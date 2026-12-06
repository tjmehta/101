var Lab = require('@hapi/lab');
var lab = exports.lab = Lab.script();

var describe = lab.describe;
var it = lab.it;
var Code = require('./fixtures/code');
var expect = Code.expect;

var keysIn = require('../keys-in');

describe('keys-in', function() {
  it('should return all the keys of an object', function () {
    var object = {
      hello: true,
      world: true
    };

    var keys = keysIn(object);

    expect(keys).to.have.length(2);
    expect(keys).to.equal(['hello', 'world']);
  });

  it('should return an empty array', function () {
    var keys = keysIn();

    expect(Array.isArray(keys)).to.be.true();
    expect(keys.length).to.shallow.equal(0);
  });
});
