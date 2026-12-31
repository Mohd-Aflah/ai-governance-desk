# Changelog

What changed in this project, newest first. The layout follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

No version has been released yet. The earlier entries are taken from the commits and listed by the day of each commit.

## Unreleased

### Added

- Page tests for the requests to the server: the kept key, a refused save and a missing file
- A page test that a visitor without a name is called "Visitor" and that a refused save is not kept in the browser
- A page test that a day is listed once for each law, with rules that may apply, and without a duty that starts today
- A page test that a worked case differs when a rule that should be open is certain or missing
- A page test that "unsure" can stand beside other answers, but not beside "none"
- `CHANGELOG.md`, `CONTRIBUTING.md` and `SECURITY.md`

## 2026-12-31

### Added

- A research paper about this project, linked from the documentation

### Changed

- The project has its own look and new pictures

## 2026-12-30

### Changed

- The site is rebuilt as a governance tool with its documentation inside
- The page is published in its own job
- Generated documentation pages are left out of the search for repeated code

## 2026-12-29

### Added

- The AI governance desk: rules, server, browser demo and tests
- A worked case for every rule
- The test summary on the run page
- The test results in the README

### Changed

- Shortened JSON is read
- Server messages are left out of the test summary
- The pages are served from the server's own folder
- The screenshot is refreshed
- The links go to the project's own address

### Fixed

- The server settings are found from any folder
