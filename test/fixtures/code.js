// Shared @hapi/code instance for the suite.
// code@1 compared prototypes in deep.equal; @hapi/code defaults to false.
// Keep the old, stricter behavior so no assertion gets weaker.
var Code = require('@hapi/code');
Code.settings.comparePrototypes = true;
module.exports = Code;
