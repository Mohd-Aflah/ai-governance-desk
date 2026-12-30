# Yes, no and unsure: a rule-based aid for the EU AI Act and Indian data protection law

Mohammed Aflah, 2026. Technical report, not peer reviewed.

## Abstract

Companies must find out which duties apply to each of their AI systems, often before all facts are known. This report describes a small rule-based tool for that first step. It holds 33 questions and 85 rules in data files, 66 for the EU AI Act as amended in July 2026, 15 for the Indian Digital Personal Data Protection Act, and 4 for voluntary Indian guidelines. Each rule has a short condition, an article, a start date and a source. Answers may be "unsure". Conditions then have three values, and the tool shows the most serious rating that is still possible. The rules were compared with 68 worked cases whose results were written from the legal text beforehand. On the first run 56 of the 61 cases written by then agreed. The other five showed one fault in the program, which was corrected. All 68 agree now. The same person wrote the rules and the cases, and no lawyer has reviewed either. The agreement shows that the tool follows one reading of the law, not that the reading is right. The tool is an aid and not legal advice.

## Introduction

The EU AI Act [1] sorts systems by risk. Some uses are banned, some are high-risk with many duties, some only need openness with people, and many have general duties only. The dates on which duties start differ, and an amending act of July 2026 [2] changed several of them. A company that also handles personal data in India meets a second law [3] with its own rules [4] and dates.

The first question for each system is therefore simple to say and hard to answer: which of these duties apply, from when, and why? People often do not know all facts at the start. A tool that needs a full set of answers either stops or guesses.

This report asks:

1. Can the main duties be written as short, readable conditions over a questionnaire?
2. How should a tool treat an answer that nobody knows yet?
3. Do the rules give the results that were expected from the text?

The method is old. What is worked out here is a current set of rules for these texts, the handling of open answers, and a trace from each result back to the article and the answers.

## Related work

Writing law as rules for a computer has a long history. Sergot et al. wrote a large part of the British Nationality Act as a logic program [5]. Catala is a language made for this purpose, with the legal text beside the code [6]. The tool here is much simpler: its rules are paraphrases in data files, not a translation of the full text.

For the AI Act, Golpayegani et al. described the facts needed to decide whether a use is high-risk [7]. Veale and Zuiderveen Borgesius analysed the first draft and its unclear parts [8].

The three values yes, no and unsure follow the logic of Kleene [9]. For the records that a company should keep, Mitchell et al. proposed model cards [10], and Raji et al. a full process for internal audits [11]. The audit paper of the tool is a small record in that spirit.

## Data

**Sources of the rules**

| Text | Status |
|---|---|
| Regulation (EU) 2024/1689, consolidated text of 27 July 2026 | Law. The consolidated text itself has no legal effect |
| Regulation (EU) 2026/1744 | Law, amends the AI Act |
| Digital Personal Data Protection Act, 2023, and Rules, 2025 | Law, in force in steps |
| India AI Governance Guidelines [12] | Voluntary guidance |

All nine sources, with their address and a note, are in `sources.json`. They were last checked on 29 December 2026. EUR-Lex refused automated reading, so the EU texts were read from the Publications Office of the EU, which publishes the same documents.

**Questions and rules**

| Item | Number |
|---|---|
| Questions | 33 in 7 sections, 31 of them asked only when earlier answers make them relevant |
| Named facts | 25, such as "high-annex" |
| Rules | 85: 29 that set a class, 39 duties, 13 notes, 4 points of guidance |
| Rules marked "check with a lawyer" | 16 |

**Worked cases.** `cases/worked-cases.json` holds 68 invented cases, 59 on the EU side and 9 on the Indian side. Each has a title, the article, the answers, the reason and the expected result: 11 banned, 25 high-risk, 16 with specific duties, 13 under general rules only and 3 not covered.

## Method

**A rule.** Each rule has a condition over answers and named facts. Two examples from `rules.json`:

```
exempt      annex and profiling=no and influence=no
            and (narrow=procedural or narrow=improve or narrow=patterns or narrow=prepare)
high-annex  eu and annex and not exempt
```

**Three values.** With the order no < unsure < yes,

```
a and b  =  the lower of the two
a or b   =  the higher of the two
not a    =  yes and no exchanged, unsure stays
```

An open answer thus makes a condition unsure only if it can still change the result. If the system is not on the EU market, the answer about banned practices no longer matters for the rating.

**Questions that are not asked.** The questions are taken in order, and each may depend only on those before it. A question whose condition is "no" is skipped, and its options count as "no".

**Rating.** A rule whose condition is not "no" becomes a finding. It is certain when the condition is "yes" and possible when it is "unsure". The levels are ordered: not covered, general rules only, specific duties, high-risk, banned. Then

```
rating    = highest level among all findings
confirmed = highest level among the certain findings
```

The two differ only when something is open. In that case the page writes "may be" and marks the file "needs review". A missing answer can never lower a rating.

**Dates.** A duty can have several start dates with conditions. The tool takes the first that certainly fits. If one that may fit is earlier, it shows the earliest, so that no deadline is missed.

**Reasons.** Each condition passes on the answers that decided it. For "and", these are the parts with the lowest value, and for "or" those with the highest. The page shows them next to the finding.

**Broken rules.** All conditions are read when the program starts. An unknown name, option or source stops it.

## Experiments

**Worked cases.** The expected results were written from the legal text named in each case, before the tool was run on it. A test compares the rating, the confirmed rating, the need for review, the rules that must apply, those that may apply, those that must not, and, in 16 cases, start dates. A further test demands that every one of the 85 rules applies in at least one case.

**Other tests.** They cover the reading of conditions, the three values, the server, the history of changes, and two people saving at once.

There is no comparison with another tool or with the judgement of lawyers.

## Results

| Stage | Cases that agreed |
|---|---|
| First run | 56 of 61 |
| After correcting the program | 61 of 61 |
| With seven cases added later | 68 of 68 |

In the five cases that disagreed, the rating was too high. They had one cause. Questions that were never asked counted as unsure. A system that makes no content was therefore told that it may have to label deep fakes. Skipped questions now count as "no". The expected results were not changed. The seven later cases were added so that every rule appears at least once.

![The worked cases, run in the page](pictures/worked-cases-dark.png)

Two of the 68 cases have open answers. In one, nobody knows whether a grading aid influences the marks: the rating is high-risk and the confirmed one general. In the other, nobody has checked the list of banned practices: the rating is banned and the confirmed one general.

GitHub ran 114 C# tests and 15 tests of the page on 29 December 2026, and all passed.

## Discussion

Most duties fitted into short conditions. The hard part was not the logic but the text. The tool lists five points where the law or its sources are unclear. One example is the start date of the high-risk duties that sit outside Sections 1 to 3 of Chapter III: Article 113(c) postpones only those sections, while the other duties depend on a classification that is postponed. The tool shows the later date and tells the user to ask a lawyer. Another is whether the Indian duties start on 13 or 14 May 2027. It shows the earlier day.

The exemption in Article 6(3) shows how much a reading matters. The tool asks for a listed condition and for no material influence on decisions. That is the stricter reading. A looser reading would give a lower rating to some systems, from the same answers.

Showing the most serious possible rating has a cost. An empty file looks alarming. This is wanted, since the reverse error would hide a ban or a deadline. But a user who sees too many warnings may stop reading them, and this was not studied.

The fault found by the cases was in the program and not in the rules. That is what such cases are good for. They cannot find a wrong reading of the law, because the reader is the same person.

## Limits

- No lawyer has reviewed the rules, the questions or the worked cases.
- The agreement of 68 of 68 is a check against the author's own reading. It is not a rate of accuracy.
- Only two cases test open answers.
- The rules were checked on 29 December 2026 and do not update themselves. The page warns when that check is more than 180 days old.
- The GDPR, copyright, employment and sector law and the laws of single EU countries are not covered. The tool lists nine such gaps.
- The result is only as good as the answers. The tool cannot see the system itself.
- No company has used it, and no users were studied.
- Everyone with a key can read and change every file, and the history can be edited by anyone with access to the database file.

## Ethics and safe use

**This is an aid and not legal advice.** A rating of the tool must not be used as proof that a system follows the law, nor as a reason to skip a lawyer in an important case. The most harmful error would be a rating that is too low. The design works against this for open answers, but it cannot help against a wrong answer or a wrong rule.

The invented systems, teams and suppliers in the demo are not real. In the demo the files stay in the browser of the user.

## Reproducing this work

With the .NET 11 SDK and Node.js 24:

```
dotnet test --project tests/Governance.Tests
cd web && npm install && npm test
```

The rules, questions, sources and cases are in `src/Governance.Core/Law` and `cases`. The live page runs the same C# library in the browser and can show all worked cases there. The first run with 56 of 61 is recorded in the documentation, not in a results file.

To change a rule, read the official text, edit the data file, and write a worked case with the expected result before running the tool on it.

## References

1. Regulation (EU) 2024/1689 of the European Parliament and of the Council of 13 June 2024 laying down harmonised rules on artificial intelligence (Artificial Intelligence Act). Official Journal of the European Union, 12 July 2024. https://eur-lex.europa.eu/eli/reg/2024/1689/oj
2. Regulation (EU) 2026/1744 of the European Parliament and of the Council of 8 July 2026 (Digital Omnibus on AI). Official Journal of the European Union, 24 July 2026. https://eur-lex.europa.eu/eli/reg/2026/1744/oj
3. Digital Personal Data Protection Act, 2023 (22 of 2023). Gazette of India. https://www.meity.gov.in/static/uploads/2024/06/2bf1f0e9f04e6fb4f8fef35e82c42aa5.pdf
4. Digital Personal Data Protection Rules, 2025, G.S.R. 846(E). Gazette of India, 2025. https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf
5. M. J. Sergot, F. Sadri, R. A. Kowalski, F. Kriwaczek, P. Hammond, H. T. Cory. The British Nationality Act as a logic program. Communications of the ACM 29(5), 370-386, 1986. https://doi.org/10.1145/5689.5920
6. D. Merigoux, N. Chataing, J. Protzenko. Catala: a programming language for the law. Proceedings of the ACM on Programming Languages 5(ICFP), 1-29, 2021. https://doi.org/10.1145/3473582
7. D. Golpayegani, H. J. Pandit, D. Lewis. To Be High-Risk, or Not To Be: Semantic Specifications and Implications of the AI Act's High-Risk AI Applications and Harmonised Standards. ACM Conference on Fairness, Accountability, and Transparency, 905-915, 2023. https://doi.org/10.1145/3593013.3594050
8. M. Veale, F. Zuiderveen Borgesius. Demystifying the Draft EU Artificial Intelligence Act. Computer Law Review International 22(4), 97-112, 2021. https://doi.org/10.9785/cri-2021-220402
9. S. C. Kleene. On notation for ordinal numbers. Journal of Symbolic Logic 3(4), 150-155, 1938. https://doi.org/10.2307/2267778
10. M. Mitchell, S. Wu, A. Zaldivar, and others. Model Cards for Model Reporting. Conference on Fairness, Accountability, and Transparency, 2019. https://arxiv.org/abs/1810.03993
11. I. D. Raji, A. Smart, R. N. White, and others. Closing the AI Accountability Gap: Defining an End-to-End Framework for Internal Algorithmic Auditing. 2020. https://arxiv.org/abs/2001.00973
12. India AI Governance Guidelines. Ministry of Electronics and Information Technology, 2025. https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc2025115685601.pdf
