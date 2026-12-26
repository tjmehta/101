# Change Log
All notable changes to this project will be documented in this file.
This project adheres to [Semantic Versioning](http://semver.org/).

## [1.6.4] - 2026-12-26
### Security
- Fix prototype pollution (CVE-2021-25943, GHSA-cwcx-rxgc-cmw3). In 1.6.3 and earlier, a keypath such as `__proto__.x` or `constructor.prototype.x` passed to `set`, `put`, `del`, `omit`, `pick` or `lens`, or an own `__proto__` key passed to deep `defaults`, could change `Object.prototype`.
- Unsafe writes and deletes are now skipped without an error. This also applies when the keypath reaches a class's `prototype`, or a prototype of the root or of an object on the path, without naming it, such as `set({ ref: Foo.prototype }, 'ref.x', 1)`. To change a prototype, pass it as the root object.
- Do not use call syntax (`foo.bar()`) with untrusted keypaths: it runs the object's own methods. Calls that name `__proto__`, `constructor` or `prototype` now stop early, but other methods can still do harm.

### Fixed
- `set(keypath, val)` and `put(keypath, val)` partials keep the sibling keys of a deep keypath ([#140](https://github.com/tjmehta/101/issues/140))

### Changed
- `keypather` is no longer a dependency. 101 includes the parts of keypather 1.10.2 it uses, so keypaths parse as before.
- CI runs on GitHub Actions with Node.js 22, 24 and 26, and the test tools are updated

## [0.18.0] - 2015-05-09
### Added
- [`indexBy`](https://github.com/tjmehta/101#indexBy) module

## [0.17.0] - 2015-05-07
### Added
- [`bindAll`](https://github.com/tjmehta/101#bindAll) module
- [`keysIn`](https://github.com/tjmehta/101#keysIn) module
- This CHANGELOG file

[0.17.0]: https://github.com/tjmehta/101/compare/v0.16.1...v0.17.0
