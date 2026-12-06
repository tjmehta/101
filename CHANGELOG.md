# Change Log
All notable changes to this project will be documented in this file.
This project adheres to [Semantic Versioning](http://semver.org/).

## [1.6.4] - Unreleased
### Security
- Fix prototype pollution (CVE-2021-25943, GHSA-cwcx-rxgc-cmw3). `set`, `put`, `del`, `omit`, `pick` and `lens` now skip any keypath that would go through `__proto__`, `constructor` or `prototype` (or the legacy `__lookupGetter__`-style accessors), the same way lodash.set and dot-prop ignore them. A keypath that uses keypather function-call syntax stops before it reads, calls or passes one of those names, including in a call's arguments (e.g. `constructor.assign(__proto__,payload)`, or a `%` argument whose value is one of those names), and `pluck`, `hasKeypaths`, `pick` and `lens` getters then return `undefined`/`false`; plain reads like `constructor.name` are unchanged. `defaults` no longer merges an own `"__proto__"` key (for example from `JSON.parse`) into `Object.prototype`. Skipped keypaths are no-ops rather than new errors (keypather's own errors, such as calling a function that does not exist, are unchanged), and a skipped write does not leave a partly created path behind. Setting or deleting an own `constructor` or `prototype` key as the final key still works, as do keys containing spaces, commas or quotes.

### Fixed
- `set(keypath, val)` and `put(keypath, val)` partials no longer replace the parent object of a deep keypath, dropping its other keys ([#140](https://github.com/tjmehta/101/issues/140))

### Changed
- CI runs on GitHub Actions against the Node.js LTS lines (22, 24, 26); Travis CI and Coveralls config removed
- Dev tooling: `lab`/`code` replaced by their current releases `@hapi/lab`/`@hapi/code`, `sinon` updated; `npm test` still enforces 100% coverage
- README badges point at npm and GitHub Actions; README has an index of utils ([#149](https://github.com/tjmehta/101/issues/149))
- No runtime dependency changes

## [0.18.0] - 2015-05-09
### Added
- [`indexBy`](https://github.com/tjmehta/101#indexBy) module

## [0.17.0] - 2015-05-07
### Added
- [`bindAll`](https://github.com/tjmehta/101#bindAll) module
- [`keysIn`](https://github.com/tjmehta/101#keysIn) module
- This CHANGELOG file

[0.17.0]: https://github.com/tjmehta/101/compare/v0.16.1...v0.17.0
