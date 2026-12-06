# Change Log
All notable changes to this project will be documented in this file.
This project adheres to [Semantic Versioning](http://semver.org/).

## [1.6.4] - Unreleased
### Security
- Fix prototype pollution (CVE-2021-25943, GHSA-cwcx-rxgc-cmw3). `set`, `put`, `del`, `omit`, `pick` and `lens` now skip any keypath that would go through `__proto__`, `constructor` or `prototype` (or the legacy `__lookupGetter__`-style accessors), the same way lodash.set and dot-prop ignore them. A keypath that uses keypather function-call syntax stops before it reads or calls one of those names, or uses one in a call argument: as a string literal, inside an argument keypath, or as a `%` value (e.g. `constructor.assign(__proto__,payload)`); plain reads like `constructor.name` are unchanged. Whatever the keypath, these utilities also no longer set, create or delete a property on a shared prototype other than the root object passed in: an intrinsic prototype of the realm 101 runs in, such as `Object.prototype`, an object that is its own constructor's `prototype`, or an object in the prototype chain of the root or of any object the keypath passed through, as that chain stood when 101 first checked the object during the call. That includes such a prototype when a getter or a called method returns it. `defaults` no longer merges an own `"__proto__"` key (for example from `JSON.parse`) into `Object.prototype`. Skipped keypaths are no-ops rather than new errors (keypather's own errors, such as calling a function that does not exist, are unchanged), and a skipped write does not leave a partly created path behind. Setting or deleting an own `constructor` or `prototype` key as the final key still works, as do keys containing spaces, commas or quotes.
- Limits: a call-syntax keypath runs the target's methods with arguments the keypath chooses, and 101 cannot stop such a method from changing a prototype itself, so keypaths from untrusted input must not use call syntax. App code that changes a prototype chain during the call is not covered either: a getter, setter or Proxy trap that runs during the call (for example when 101 creates a key), or a called method, can give an object on the path a new prototype after 101 has read its chain, and a write into that new prototype goes ahead unless it is of the first two kinds. `pluck`, `hasKeypaths`, `pick` and `lens` getters can still return a prototype that a getter or called method returns. A builtin function's own properties (e.g. `toString.x`), and a prototype that is none of the three kinds above (for example a generator function's own `prototype`, or a prototype from another realm such as a `vm` context), are written like any other object.

### Fixed
- `set(keypath, val)` and `put(keypath, val)` partials no longer replace the parent object of a deep keypath, dropping its other keys ([#140](https://github.com/tjmehta/101/issues/140))

### Changed
- A write, create or delete on a prototype reached through a keypath is now skipped even when the keypath names no blocked key, for example `set(child, '$parent.x', 1)` where `child` inherits from `child.$parent`, or `set({ ref: Foo.prototype }, 'ref.x', fn)`. Pass the prototype as the root to write to it: `set(Foo.prototype, 'x', fn)`.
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
