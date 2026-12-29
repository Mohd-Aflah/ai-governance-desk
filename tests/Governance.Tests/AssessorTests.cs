// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
using Governance.Core;

namespace Governance.Tests;

public sealed class AssessorTests
{
    private const int Rounds = 3000;
    private static readonly Lawbook Law = Lawbook.Current;
    private static readonly Assessor Assessor = new(Law);

    [Fact]
    public void Unsure_never_lowers_the_rating_and_always_needs_review()
    {
        var random = new Random(20261229);
        for (var round = 0; round < Rounds; round++)
        {
            var answers = Complete(random);
            var before = Assessor.Assess(answers);
            var question = before.Asked[random.Next(before.Asked.Count)];
            var known = before.Findings.Select(finding => finding.Rule).ToHashSet();

            // "Unsure" may replace the answer, or be ticked beside it where several answers are allowed.
            var beside = Law.FindQuestion(question)!.Multi && answers[question] is not ["none"] && random.Next(2) == 0;
            answers[question] = beside ? [.. answers[question], "unsure"] : ["unsure"];
            var after = Assessor.Assess(answers);

            Assert.True(after.Level >= before.Level, $"\"{question}\" lowered the level in round {round}.");
            Assert.True(after.NeedsReview, $"\"{question}\" did not ask for review in round {round}.");
            Assert.Subset(after.Findings.Select(finding => finding.Rule).ToHashSet(), known);
        }
    }

    [Fact]
    public void A_complete_questionnaire_leaves_nothing_open()
    {
        var random = new Random(7);
        for (var round = 0; round < Rounds; round++)
        {
            var result = Assessor.Assess(Complete(random));
            Assert.False(result.NeedsReview);
            Assert.Equal(result.Level, result.Confirmed);
            Assert.All(result.Findings, finding => Assert.True(finding.Certain, finding.Rule));
        }
    }

    [Fact]
    public void An_empty_questionnaire_needs_review_at_the_highest_level()
    {
        var result = Assessor.Assess(new Dictionary<string, string[]>());
        Assert.Equal(Level.Prohibited, result.Level);
        Assert.Equal(Level.NotCovered, result.Confirmed);
        Assert.True(result.NeedsReview);
    }

    [Fact]
    public void Answers_to_hidden_questions_have_no_effect()
    {
        var answers = new Dictionary<string, string[]>
        {
            ["what"] = ["system"],
            ["market"] = ["none"],
            ["role"] = ["provider"],
            ["banned"] = ["social-score"],
        };
        Assert.Equal(["market", "what"], Assessor.KeepAsked(answers).Chosen.Keys.Order());
        Assert.Equal(Level.NotCovered, Assessor.Assess(answers).Level);
    }

    [Fact]
    public void Reasons_name_the_answers_that_decided()
    {
        var item = CaseFile.Current.Cases.Single(known => known.Title.StartsWith("A private bank"));
        var result = Assessor.Assess(CaseFile.Current.AnswersOf(item));

        var reasons = result.Findings.Single(finding => finding.Rule == "eu-rights-assessment").Because;

        var credit = reasons.Single(reason => reason.Question == "annex3");
        Assert.Equal("Creditworthiness or credit scores of people", credit.Answer);
        Assert.Contains(reasons, reason => reason is { Question: "profiling", Answer: "Yes" });
        Assert.DoesNotContain(reasons, reason => reason.Question is "body" or "interacts");
        Assert.DoesNotContain(reasons, reason => reason.Question is "influence" or "narrow");
    }

    [Fact]
    public void An_open_rule_names_only_what_is_still_open()
    {
        var item = CaseFile.Current.Cases.Single(known => known.Title.StartsWith("Nobody knows whether"));
        var result = Assessor.Assess(CaseFile.Current.AnswersOf(item));

        var finding = result.Findings.Single(known => known.Rule == "eu-high-education");

        Assert.Equal(["influence"], finding.Because.Select(reason => reason.Question));
    }

    [Fact]
    public void An_unknown_release_date_uses_the_earliest_possible_start()
    {
        var cases = CaseFile.Current;
        var item = cases.Cases.Single(known => known.Title.StartsWith("An image generator released in 2025"));
        var answers = cases.AnswersOf(item);
        answers["release"] = ["unsure"];

        var finding = Assessor.Assess(answers).Findings.Single(known => known.Rule == "eu-mark-content");

        Assert.Equal(new DateOnly(2026, 8, 2), finding.Starts);
    }

    /// <summary>Answers every question that is asked, in order, with a random valid answer.</summary>
    private static Dictionary<string, string[]> Complete(Random random)
    {
        var answers = new Dictionary<string, string[]>();
        while (Assessor.Assess(answers).Open is [var open, ..])
        {
            var options = Law.FindQuestion(open.Question)!.Options.Select(option => option.Id).ToArray();
            var count = Law.FindQuestion(open.Question)!.Multi && random.Next(3) == 0 ? 2 : 1;
            var picked = random.GetItems(options, count).Distinct().ToArray();
            answers[open.Question] = picked.Length > 1 ? picked.Where(option => option != "none").ToArray() : picked;
        }
        return answers;
    }
}
