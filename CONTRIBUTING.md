# Contributing

Small changes with one purpose are the easiest to review.

## What you need

- The .NET 11 SDK
- Node.js 24, for the pages in `web`

## Check your change

GitHub runs these on every push and pull request, see `.github/workflows/test.yml`. Run them from the main folder before you send a change.

```bash
dotnet test --project tests/Governance.Tests
cd web
npm ci --ignore-scripts
npm run site -- --check
npm test
npm run build
```

- The build treats warnings as errors.
- `npm run site -- --check` fails when the documentation pages are out of date. They are built from `README.md` and `docs/DOCUMENTATION.md`.
- GitHub also starts the server with a key and opens its page.

## Rules, questions and sources

Read "Changing a rule" in [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md) first. A change to a rule comes with a worked case in `cases/worked-cases.json` that names the article.

## Tests

- The tests need no secret and no network. The keys in them are made up. Keep it that way.
- Name a test as a sentence that says what must hold, such as `Refuses_a_change_based_on_an_old_version`.

## What a change starts on `main`

A change under `src/Governance.Core`, `src/Governance.Browser`, `cases`, `web`, `site` or `docs`, or to `README.md`, publishes the demo again.

## Style

- Plain, short sentences in text, comments and commit messages
- British spelling, as in "licence"

## Security problems

Do not open a public issue. See [SECURITY.md](SECURITY.md).
