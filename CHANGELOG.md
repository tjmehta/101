# Change Log
All notable changes to this project will be documented in this file.
This project adheres to [Semantic Versioning](http://semver.org/).

## [Unreleased]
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
