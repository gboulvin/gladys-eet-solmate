# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-16

### Added

- EET SolMate device (cloud): battery level, solar production and power injected into the home.
- Scene triggers: battery low, SolMate offline, SolMate back online.
- Scene actions: refresh, set the maximum injection, set the minimum battery level, boost the injection.
- Dashboard widget "SolMate status" and a "Test the connection" button in the configuration.
- Manifest descriptions, texts and documentation in English, French, German and Spanish; new cover image.

### Removed

- The template demo devices, the weather example and their manifest entries, tests and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-eet-solmate/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-eet-solmate/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-eet-solmate/releases/tag/v1.1.0
