// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
namespace Governance.Core;

/// <summary>One option of one question that helped to decide a condition.</summary>
public sealed record Trace(string Question, string Option);

/// <summary>The value of a condition and the answers that decided it.</summary>
public sealed record Verdict(Truth Truth, IReadOnlyList<Trace> Because);

public abstract record Condition
{
    public abstract Verdict Evaluate(Facts facts);
}

/// <summary>True when the option was chosen, unsure when the question is open or "unsure" was chosen.</summary>
public sealed record Chosen(string Question, string Option) : Condition
{
    public override Verdict Evaluate(Facts facts) =>
        new(facts.Answers.Has(Question, Option), [new Trace(Question, Option)]);
}

/// <summary>Refers to a named condition, such as "high-annex".</summary>
public sealed record Named(string Fact) : Condition
{
    public override Verdict Evaluate(Facts facts) => facts[Fact];
}

public sealed record Not(Condition Inner) : Condition
{
    public override Verdict Evaluate(Facts facts)
    {
        var inner = Inner.Evaluate(facts);
        return inner with { Truth = Truth.Yes - (int)inner.Truth };
    }
}

public sealed record All(IReadOnlyList<Condition> Parts) : Condition
{
    public override Verdict Evaluate(Facts facts) => Combine(Parts, facts, values => values.Min());

    /// <summary>Only the parts that share the final value explain it.</summary>
    internal static Verdict Combine(
        IReadOnlyList<Condition> parts, Facts facts, Func<IEnumerable<Truth>, Truth> pick)
    {
        var verdicts = parts.Select(part => part.Evaluate(facts)).ToList();
        var truth = pick(verdicts.Select(verdict => verdict.Truth));
        var because = verdicts.Where(verdict => verdict.Truth == truth).SelectMany(verdict => verdict.Because);
        return new Verdict(truth, because.Distinct().ToList());
    }
}

public sealed record Any(IReadOnlyList<Condition> Parts) : Condition
{
    public override Verdict Evaluate(Facts facts) => All.Combine(Parts, facts, values => values.Max());
}

/// <summary>Looks up named conditions and works each one out once.</summary>
public sealed class Facts(IReadOnlyDictionary<string, Condition> conditions, Answers answers)
{
    private readonly Dictionary<string, Verdict> _known = [];

    public Answers Answers { get; } = answers;

    public Verdict this[string name]
    {
        get
        {
            if (!_known.TryGetValue(name, out var verdict))
            {
                verdict = conditions[name].Evaluate(this);
                _known[name] = verdict;
            }
            return verdict;
        }
    }
}
