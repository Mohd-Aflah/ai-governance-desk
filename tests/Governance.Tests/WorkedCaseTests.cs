// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
using System.Text.Json;
using Governance.Core;

namespace Governance.Tests;

public sealed record WorkedCase(
    string Title, string Article, string Why, string Base, Dictionary<string, string[]> Answers, Level Level,
    Level? Confirmed = null, bool NeedsReview = false, string[]? Applies = null, string[]? Absent = null,
    string[]? Possible = null, Dictionary<string, DateOnly>? Starts = null)
{
    public override string ToString() => $"{Article}: {Title}";
}

public sealed record CaseFile(Dictionary<string, Dictionary<string, string[]>> Bases, WorkedCase[] Cases)
{
    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web)
    {
        Converters = { new CamelCaseEnum<Level>() },
    };

    public static CaseFile Current { get; } =
        JsonSerializer.Deserialize<CaseFile>(File.ReadAllText("worked-cases.json"), Options)!;

    public Dictionary<string, string[]> AnswersOf(WorkedCase item)
    {
        var answers = new Dictionary<string, string[]>(Bases[item.Base]);
        foreach (var (question, options) in item.Answers)
        {
            answers[question] = options;
        }
        return answers;
    }
}

/// <summary>
/// Expected results come from the legal text. See cases/worked-cases.json for the article and the reason.
/// </summary>
public sealed class WorkedCaseTests
{
    private static readonly Assessor Assessor = new(Lawbook.Current);

    public static TheoryData<string> Titles => new(CaseFile.Current.Cases.Select(item => item.Title));

    [Theory]
    [MemberData(nameof(Titles))]
    public void Matches_the_legal_text(string title)
    {
        var item = CaseFile.Current.Cases.Single(known => known.Title == title);
        var answers = CaseFile.Current.AnswersOf(item);
        Assert.Empty(new Registrar(Lawbook.Current).CheckAnswers(answers));

        var result = Assessor.Assess(answers);

        Assert.Equal(item.Level, result.Level);
        Assert.Equal(item.Confirmed ?? item.Level, result.Confirmed);
        Assert.Equal(item.NeedsReview, result.NeedsReview);
        var certain = result.Findings.Where(finding => finding.Certain).Select(finding => finding.Rule).ToList();
        var open = result.Findings.Where(finding => !finding.Certain).Select(finding => finding.Rule).ToList();
        Assert.All(item.Applies ?? [], rule => Assert.Contains(rule, certain));
        Assert.All(item.Possible ?? [], rule => Assert.Contains(rule, open));
        Assert.All(item.Absent ?? [], rule => Assert.DoesNotContain(rule, certain.Concat(open)));
        Assert.All(item.Starts ?? [], start =>
            Assert.Equal(start.Value, result.Findings.Single(finding => finding.Rule == start.Key).Starts));
    }

    [Fact]
    public void Name_only_rules_that_exist()
    {
        var known = Lawbook.Current.Rules.Rules.Select(rule => rule.Id).ToHashSet();
        var named = CaseFile.Current.Cases.SelectMany(item =>
            new[] { item.Applies, item.Absent, item.Possible, item.Starts?.Keys.ToArray() }.SelectMany(ids => ids ?? []));
        Assert.Empty(named.Except(known));
    }

    [Fact]
    public void Cover_every_rule()
    {
        var seen = CaseFile.Current.Cases.Select(CaseFile.Current.AnswersOf)
            .SelectMany(answers => Assessor.Assess(answers).Findings)
            .Where(finding => finding.Certain).Select(finding => finding.Rule);
        Assert.Empty(Lawbook.Current.Rules.Rules.Select(rule => rule.Id).Except(seen));
    }
}
