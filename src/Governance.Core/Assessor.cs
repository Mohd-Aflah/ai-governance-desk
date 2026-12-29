// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
namespace Governance.Core;

/// <summary>A question and the answer given to it, in words.</summary>
public sealed record Reason(string Question, string Label, string Answer);

/// <summary>A rule that applies, or that may apply once open questions are answered.</summary>
public sealed record Finding(
    string Rule, string Regime, string Kind, Level Level, bool Certain, string Title, string Text, string Cite,
    string Link, DateOnly CheckedOn, IReadOnlyList<Reason> Because,
    DateOnly? Starts = null, string? DateNote = null, string? Fine = null, string? Lawyer = null);

/// <summary>
/// <paramref name="Level"/> is the most serious level that the answers leave possible, and
/// <paramref name="Confirmed"/> the most serious one they settle. They differ only when something is open.
/// </summary>
public sealed record Rating(string Regime, Level Level, Level Confirmed);

public sealed record Assessment(
    Level Level, Level Confirmed, bool NeedsReview, IReadOnlyList<Rating> Regimes,
    IReadOnlyList<Finding> Findings, IReadOnlyList<Reason> Open, IReadOnlyList<string> Asked, DateOnly CheckedOn);

/// <summary>Applies every rule to one set of answers.</summary>
public sealed class Assessor(Lawbook law)
{
    public static readonly IReadOnlyList<string> Regimes = ["eu", "dpdp", "guidelines"];

    public Assessment Assess(IReadOnlyDictionary<string, string[]> chosen)
    {
        var answers = KeepAsked(chosen);
        var facts = law.FactsFor(answers);
        var asked = law.Questions.Questions.Where(question => !answers.IsSkipped(question.Id)).ToList();
        var findings = law.Rules.Rules.Select(rule => Apply(rule, facts)).OfType<Finding>().ToList();
        var open = asked.Where(question => answers.IsOpen(question.Id))
            .Select(question => new Reason(question.Id, question.Label, Describe(question, answers)))
            .ToList();
        return new Assessment(
            Highest(findings), Highest(findings.Where(finding => finding.Certain)), open.Count > 0,
            Regimes.Select(regime => Rate(regime, findings)).ToList(),
            findings, open, asked.Select(question => question.Id).ToList(), law.Sources.CheckedOn);
    }

    /// <summary>
    /// Drops answers to questions that earlier answers have made pointless. The questions are taken in order,
    /// because a question may only depend on those before it.
    /// </summary>
    public Answers KeepAsked(IReadOnlyDictionary<string, string[]> chosen)
    {
        var kept = new Dictionary<string, string[]>();
        var skipped = new HashSet<string>();
        var answers = new Answers(kept, skipped);
        foreach (var question in law.Questions.Questions)
        {
            if (question.AskIf is { } condition
                && law.Condition(condition).Evaluate(law.FactsFor(answers)).Truth == Truth.No)
            {
                skipped.Add(question.Id);
            }
            else if (chosen.TryGetValue(question.Id, out var options))
            {
                kept.Add(question.Id, options);
            }
        }
        return answers;
    }

    public static string Describe(Question question, Answers answers)
    {
        var given = answers.For(question.Id);
        return given.Count == 0 ? "Not answered" : string.Join("; ", given.Select(id => LabelOf(question, id)));
    }

    private Finding? Apply(Rule rule, Facts facts)
    {
        var verdict = law.Condition(rule.When).Evaluate(facts);
        if (verdict.Truth == Truth.No)
        {
            return null;
        }
        return new Finding(
            rule.Id, rule.Regime, rule.Kind, rule.Level, verdict.Truth == Truth.Yes, rule.Title, rule.Text, rule.Cite,
            $"{law.Source(rule.Source).Url}#{rule.Anchor}", law.Sources.CheckedOn, Explain(verdict, facts.Answers),
            StartOf(rule, facts), law.Note(rule.DateNote),
            rule.Fine is null ? null : law.Rules.Fines[rule.Fine], law.Note(rule.Lawyer));
    }

    /// <summary>The first start that certainly fits, or the earliest that may fit, so no deadline is missed.</summary>
    private DateOnly? StartOf(Rule rule, Facts facts)
    {
        var possible = new List<DateOnly>();
        foreach (var start in rule.Starts)
        {
            var truth = start.When is null ? Truth.Yes : law.Condition(start.When).Evaluate(facts).Truth;
            if (truth != Truth.No)
            {
                possible.Add(start.Date);
            }
            if (truth == Truth.Yes)
            {
                break;
            }
        }
        return possible.Count == 0 ? null : possible.Min();
    }

    private List<Reason> Explain(Verdict verdict, Answers answers)
    {
        var byQuestion = verdict.Because.ToLookup(trace => trace.Question, trace => trace.Option);
        return law.Questions.Questions
            .Where(question => byQuestion.Contains(question.Id) && !answers.IsSkipped(question.Id))
            .Select(question => new Reason(question.Id, question.Label, Relevant(question, byQuestion[question.Id])))
            .ToList();

        string Relevant(Question question, IEnumerable<string> traced)
        {
            var chosen = traced.Where(answers.For(question.Id).Contains).Select(id => LabelOf(question, id)).ToList();
            return chosen.Count > 0 ? string.Join("; ", chosen) : Describe(question, answers);
        }
    }

    private static string LabelOf(Question question, string option) =>
        option == Answers.Unsure ? "Unsure" : question.Options.First(known => known.Id == option).Label;

    private static Rating Rate(string regime, List<Finding> findings)
    {
        var own = findings.Where(finding => finding.Regime == regime).ToList();
        return new Rating(regime, Highest(own), Highest(own.Where(finding => finding.Certain)));
    }

    private static Level Highest(IEnumerable<Finding> findings) =>
        findings.Select(finding => finding.Level).DefaultIfEmpty(Level.NotCovered).Max();
}
