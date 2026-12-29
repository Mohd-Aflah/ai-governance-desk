# AI Governance Desk

Keep a register of the AI systems in a company, answer a short questionnaire on each, and see which duties apply under the EU AI Act and Indian data protection law. Every result shows its date, the article it comes from and the answers that led to it.

> **This is an aid, not legal advice. No lawyer has reviewed these rules.** Check important decisions with one.

![AI Governance Desk screenshot](docs/screenshot.png)

**Live demo:** https://mohd-aflah.github.io/ai-governance-desk/

## Features

- Rates each system as banned, high-risk, with specific duties, under general rules only, or not covered
- Covers the EU AI Act as amended in July 2026: banned practices, Annex III and the exemption in Article 6(3), products, transparency, general-purpose models, and the roles of provider, deployer, importer and distributor
- Covers India's Digital Personal Data Protection Act and Rules, and lists the India AI Governance Guidelines apart from them as voluntary
- Takes "unsure" as an answer. It marks the file "needs review" and shows the most serious rating still possible, never a lower one
- Explains each result and links to the official text, with the day it was last checked
- Keeps a history of who changed what and when, and stops two people from overwriting each other
- Makes an audit paper for one system, to print or to download as JSON
- Lists the points where the law or the sources are unclear, and what the tool leaves out

## Run it

The [live demo](https://mohd-aflah.github.io/ai-governance-desk/) needs no installation. It starts with five invented systems, and your files stay in your browser.

To share one register in a team, you need the .NET 11 SDK and Node.js 24:

```bash
cd web && npm install && npm run build && cd ..
export GOVERNANCE_API_KEYS="asha=a-long-secret-key;ravi=another-long-key"
dotnet run --project src/Governance.Api
```

Then open http://127.0.0.1:5080 and enter one of the keys. Choose your own keys of at least 16 characters, one for each person. The name in front of the key appears in the history. In PowerShell, set the variable with `$env:GOVERNANCE_API_KEYS = "..."`.

## Test it

```bash
dotnet test --project tests/Governance.Tests
cd web && npm install && npm test
```

GitHub runs both on every push: 114 C# tests and 15 page tests, all passing on 29 December 2026. Among them, all 68 worked cases agree with the outcome worked out beforehand from the article each one names. GitHub also starts the server and opens its page. Adding a file and refusing an outdated edit were also tried once in Chrome against the running server.

## How it works

1. The questions, rules and sources are data files in `src/Governance.Core/Law`. Each rule has a short condition, such as `eu and annex3=credit and not exempt`, with its article, start date and source.
2. A condition is yes, no or unsure. An open answer makes a rule unsure only if it could still change the outcome.
3. The rating is the most serious level among the rules that apply or may still apply.
4. The conditions report which answers decided them, and the page shows these as the reason.
5. The same C# library runs on the server and, compiled to WebAssembly, in the browser demo.

More detail is in [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md).

## Limits

- No lawyer has reviewed the rules, the questions or the worked cases
- The worked cases were written by the same person as the rules. They show that the tool follows one reading of the law, not that the reading is right
- The rules were checked on 29 December 2026 and do not update themselves. The page warns when that check is more than 180 days old
- EUR-Lex refused automated reading, so the EU texts were read from the Publications Office of the EU, which publishes the same documents. The links go to EUR-Lex
- Some points are unsettled, such as the start of the high-risk duties outside Sections 1 to 3 of Chapter III, and whether the Indian duties start on 13 or 14 May 2027. The page explains each one
- Only the AI Act and the Indian texts above are covered, not the GDPR, copyright, employment or sector law, or the laws of single EU countries
- It is only as good as the answers. It cannot see the system itself
- Everyone with a key can read and change every file. There are no roles, and the history can be edited by anyone with access to the database file
- The server has been tested with automatic tests, not with a real team. It has no encryption of its own, so put it behind HTTPS before you use it on a network

## Credits

- EU law: [EUR-Lex](https://eur-lex.europa.eu), © European Union. Only the texts in the Official Journal are authentic
- Indian law and guidance: [Ministry of Electronics and Information Technology](https://www.meity.gov.in) and [Press Information Bureau](https://www.pib.gov.in)
- [.NET and Entity Framework Core](https://github.com/dotnet), [React](https://react.dev), [Vite](https://vite.dev), [Vitest](https://vitest.dev), MIT Licence, and [xUnit](https://xunit.net), Apache 2.0
- Typeface: Archivo, SIL Open Font Licence
- The rules are paraphrased. All sample systems, teams and suppliers are invented

## Support

Questions or bugs: [support@aflah.xyz](mailto:support@aflah.xyz)

## Licence and copyright

Copyright © 2026 Mohammed Aflah ([aflah.xyz](https://aflah.xyz)). Released under the [MIT Licence](LICENSE). Third-party parts keep their own licences.
