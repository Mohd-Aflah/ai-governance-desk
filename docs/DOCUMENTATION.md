# AI Governance Desk: documentation

## Files

| File | Purpose |
|---|---|
| `src/Governance.Core/Law/questions.json` | The questionnaire, and when each question is asked |
| `src/Governance.Core/Law/rules.json` | The rules, with article, dates, fines and notes |
| `src/Governance.Core/Law/sources.json` | The sources, the day they were checked, open points and gaps |
| `src/Governance.Core/Condition.cs`, `ConditionParser.cs` | The conditions and how they are read |
| `src/Governance.Core/Assessor.cs` | Works out the rating, the duties and the reasons |
| `src/Governance.Core/Register.cs` | Checks and saves changes, and writes the history |
| `src/Governance.Core/AuditPaper.cs` | The full record of one system |
| `src/Governance.Api/` | The server, with SQLite |
| `src/Governance.Browser/` | Lets the demo page call the library in the browser |
| `cases/worked-cases.json` | The worked cases, used by the tests and by the page |
| `web/` | The React pages |
| `site/` | Menu, address and chapters of the web page, and `build.mjs`, which writes the documentation pages |
| `docs/PAPER.md` | The research paper: question, method, data, results, limits and references |

## Ratings

| Rating | Meaning |
|---|---|
| Banned | An answer matches a practice in Article 5 of the AI Act |
| High-risk | Annex III or Annex I applies, and the exemption does not |
| Specific duties | A transparency, model or data protection duty applies |
| General rules only | Covered, with nothing more specific, or only voluntary guidance |
| Not covered | None of the rules here apply |

While an answer is open, the rating reads "may be", and the file is marked "needs review".

## Changing a rule

1. Read the official text and edit the file in `src/Governance.Core/Law`.
2. A condition uses `and`, `or`, `not`, brackets, answers such as `role=provider`, and the facts at the top of `rules.json`. A question may only depend on questions above it. Unknown names stop the program at the start.
3. Add a worked case with the article and the outcome that the text requires, before you run the tool on it.
4. Change `checkedOn` only after you have checked every source again.

## The server

| Request | Purpose |
|---|---|
| `GET /api/catalogue` | Questions and sources. The only one that needs no key |
| `POST /api/assess` | Rates a set of answers without saving |
| `GET /api/systems` | All systems with their ratings |
| `POST /api/systems` | Adds a system |
| `GET /api/systems/{number}` | The audit paper of one system |
| `PUT /api/systems/{number}` | Saves a change |

Send the key in the `X-Api-Key` header. Each save names the version it was based on in `basedOn`. If someone else has saved since, the server answers with status 409 and the newer file, and saves nothing.

| Setting | Meaning |
|---|---|
| `GOVERNANCE_API_KEYS` | `name=key;name=key`. The server does not start without it |
| `GOVERNANCE_DB` | The database file, `src/Governance.Api/governance.db` when you start the server as above |
| `URLS` | The address, `http://127.0.0.1:5080` unless you change it |

A system cannot be deleted. Set its status to retired, so that its history stays.

## A fault that the worked cases found

On the first run, 56 of the 61 worked cases written by then agreed. In the other five, the rating was too high. Questions that were never asked counted as unsure, so a system that makes no content was told it may have to label deep fakes. Skipped questions now count as "no". The expected results were not changed. Seven more cases were added later, so that every rule appears in at least one.

## Support

support@aflah.xyz

Copyright © 2026 Mohammed Aflah
