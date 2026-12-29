// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
using System.Text.Json;
using System.Text.Json.Serialization.Metadata;

namespace Governance.Core;

/// <summary>How serious a finding is. Higher values are more serious.</summary>
public enum Level
{
    NotCovered,
    General,
    Duties,
    High,
    Prohibited,
}

public sealed record Section(string Id, string Title);

public sealed record Option(string Id, string Label, string? Help = null);

public sealed record Question(
    string Id, string Section, string Label, string Text, Option[] Options,
    string? Help = null, string? AskIf = null, bool Multi = false);

public sealed record Source(string Id, string Title, string Publisher, string Url, bool Official, string Note);

public sealed record OpenPoint(string Title, string Text);

public sealed record Fact(string Id, string When);

public sealed record Start(DateOnly Date, string? When = null);

/// <summary>A rule as stored. The texts are paraphrases, not quotations.</summary>
public sealed record Rule(
    string Id, string Regime, string Kind, string Title, string Text, string Cite, string Source, string Anchor,
    string When, Start[] Starts, Level Level = Level.NotCovered,
    string? Fine = null, string? DateNote = null, string? Lawyer = null);

public sealed record QuestionFile(Section[] Sections, Question[] Questions);

public sealed record SourceFile(DateOnly CheckedOn, Source[] Sources, OpenPoint[] OpenPoints, string[] NotCovered);

public sealed record RuleFile(
    Fact[] Facts, Dictionary<string, string> Notes, Dictionary<string, string> Fines, Rule[] Rules);

/// <summary>The questions, rules and sources, with every condition parsed and every reference checked.</summary>
public sealed class Lawbook
{
    private static readonly Lazy<Lawbook> Embedded = new(() => new Lawbook(
        Read("questions.json", CoreJson.Default.QuestionFile),
        Read("rules.json", CoreJson.Default.RuleFile),
        Read("sources.json", CoreJson.Default.SourceFile)));

    private readonly Dictionary<string, Condition> _parsed = [];
    private readonly Dictionary<string, Condition> _facts = [];
    private readonly Dictionary<string, Question> _questions;
    private readonly Dictionary<string, Source> _sources;

    public Lawbook(QuestionFile questions, RuleFile rules, SourceFile sources)
    {
        Questions = questions;
        Rules = rules;
        Sources = sources;
        _questions = questions.Questions.ToDictionary(question => question.Id);
        _sources = sources.Sources.ToDictionary(source => source.Id);
        ParseConditions();
        CheckReferences();
    }

    public static Lawbook Current => Embedded.Value;

    public QuestionFile Questions { get; }

    public RuleFile Rules { get; }

    public SourceFile Sources { get; }

    public Question? FindQuestion(string id) => _questions.GetValueOrDefault(id);

    public Source Source(string id) => _sources[id];

    public Condition Condition(string text) => _parsed[text];

    public Facts FactsFor(Answers answers) => new(_facts, answers);

    /// <summary>A note that starts with "@" points to a shared text.</summary>
    public string? Note(string? note) => note is ['@', ..] ? Rules.Notes[note[1..]] : note;

    private void ParseConditions()
    {
        // A fact may only use facts defined above it, which rules out circular definitions.
        foreach (var fact in Rules.Facts)
        {
            _facts.Add(fact.Id, Parse(fact.When));
        }
        var others = Questions.Questions.Select(question => question.AskIf)
            .Concat(Rules.Rules.Select(rule => rule.When))
            .Concat(Rules.Rules.SelectMany(rule => rule.Starts).Select(start => start.When));
        foreach (var text in others.OfType<string>())
        {
            Parse(text);
        }
    }

    private Condition Parse(string text)
    {
        if (!_parsed.TryGetValue(text, out var condition))
        {
            condition = ConditionParser.Parse(text);
            CheckNames(condition, text);
            _parsed.Add(text, condition);
        }
        return condition;
    }

    private void CheckNames(Condition condition, string text)
    {
        if (!IsKnown(condition))
        {
            throw new FormatException($"The condition \"{text}\" uses an unknown name: {condition}.");
        }
        IReadOnlyList<Condition> parts = condition switch
        {
            Not not => [not.Inner],
            All all => all.Parts,
            Any any => any.Parts,
            _ => [],
        };
        foreach (var part in parts)
        {
            CheckNames(part, text);
        }
    }

    private bool IsKnown(Condition condition) => condition switch
    {
        Chosen leaf => FindQuestion(leaf.Question)?.Options.Any(option => option.Id == leaf.Option) ?? false,
        Named leaf => _facts.ContainsKey(leaf.Fact),
        _ => true,
    };

    private void CheckReferences()
    {
        foreach (var rule in Rules.Rules)
        {
            string?[] notes = [rule.DateNote, rule.Lawyer];
            var complete = _sources.ContainsKey(rule.Source)
                && (rule.Fine is null || Rules.Fines.ContainsKey(rule.Fine))
                && notes.All(note => note is not ['@', ..] || Rules.Notes.ContainsKey(note[1..]));
            if (!complete)
            {
                throw new FormatException($"The rule {rule.Id} refers to a source, fine or note that does not exist.");
            }
        }
    }

    private static T Read<T>(string name, JsonTypeInfo<T> type)
    {
        using var stream = typeof(Lawbook).Assembly.GetManifestResourceStream(name)
            ?? throw new InvalidOperationException($"{name} is missing from the library.");
        return JsonSerializer.Deserialize(stream, type) ?? throw new InvalidOperationException($"{name} is empty.");
    }
}
