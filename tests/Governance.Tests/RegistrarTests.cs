// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
using Governance.Core;

namespace Governance.Tests;

public sealed class RegistrarTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 29, 9, 0, 0, TimeSpan.Zero);
    private static readonly Registrar Registrar = new(Lawbook.Current);

    [Fact]
    public void Records_who_when_and_what_changed()
    {
        var first = Registrar.Save(null, 4, new SaveRequest(0, Details()), "Asha", Now).File;
        var edited = Details() with
        {
            Owner = "Risk team",
            Answers = new() { ["what"] = ["neither"], ["market"] = ["eu"] },
        };

        var result = Registrar.Save(first, 9, new SaveRequest(1, edited), "Ravi", Now.AddDays(1));

        Assert.Equal(SaveStatus.Saved, result.Status);
        Assert.Equal((4, 2), (result.File!.Number, result.File.Version));
        Assert.Equal(("Ravi", Now.AddDays(1), 2), (result.Change!.Who, result.Change.At, result.Change.Version));
        Assert.Contains(new FieldChange("Owner", "People team", "Risk team"), result.Change.Fields);
        Assert.Contains(result.Change.Fields, field => field is { Label: "What it is", From: "An AI system" });
        Assert.Contains(new FieldChange("Where", "", "European Union"), result.Change.Fields);
        Assert.DoesNotContain(result.Change.Fields, field => field.Label == "Name");
    }

    [Fact]
    public void Refuses_a_change_based_on_an_old_version()
    {
        var first = Registrar.Save(null, 1, new SaveRequest(0, Details()), "Asha", Now).File;
        var second = Registrar.Save(first, 1, new SaveRequest(1, Details() with { Owner = "B" }), "Asha", Now).File;

        var result = Registrar.Save(second, 1, new SaveRequest(1, Details() with { Owner = "C" }), "Ravi", Now);

        Assert.Equal(SaveStatus.Stale, result.Status);
        Assert.Equal("B", result.File!.Details.Owner);
        Assert.Null(result.Change);
    }

    [Fact]
    public void Ignores_a_save_that_changes_nothing()
    {
        var details = Details() with { Answers = new() { ["what"] = ["system"], ["market"] = ["eu", "india"] } };
        var first = Registrar.Save(null, 1, new SaveRequest(0, details), "Asha", Now).File;
        var same = details with
        {
            Name = " CV screening ",
            Answers = new() { ["what"] = ["system"], ["market"] = ["india", "eu"] },
        };

        Assert.Equal(SaveStatus.Unchanged, Registrar.Save(first, 1, new SaveRequest(1, same), "Asha", Now).Status);
    }

    [Theory]
    [InlineData("typo", "yes")]
    [InlineData("what", "typo")]
    [InlineData("what", "system", "model")]
    [InlineData("market", "eu", "none")]
    [InlineData("market", "eu", "eu")]
    [InlineData("market", "none", "unsure")]
    [InlineData("what", "system", "unsure")]
    public void Refuses_an_impossible_answer(string question, params string[] options)
    {
        var details = Details() with { Answers = new() { [question] = options } };
        var result = Registrar.Save(null, 1, new SaveRequest(0, details), "Asha", Now);
        Assert.Equal(SaveStatus.Invalid, result.Status);
        Assert.Equal([$"answers.{question}"], result.Problems!.Keys);
    }

    [Fact]
    public void Refuses_missing_and_overlong_text()
    {
        var details = Details() with { Name = " ", Purpose = new string('x', 1001), Status = "lost" };
        var problems = Registrar.Check(details);
        Assert.Equal(["name", "purpose", "status"], problems.Keys.Order());
    }

    [Fact]
    public void Accepts_text_of_the_longest_length_and_refuses_one_character_more()
    {
        var longest = Details() with
        {
            Name = new string('n', 120),
            Owner = new string('o', 120),
            Supplier = new string('s', 120),
            Purpose = new string('p', 1000),
        };
        var longer = longest with
        {
            Name = new string('n', 121),
            Owner = new string('o', 121),
            Supplier = new string('s', 121),
        };

        Assert.Empty(Registrar.Check(longest));
        Assert.Equal(["name", "owner", "supplier"], Registrar.Check(longer).Keys.Order());
    }

    [Fact]
    public void Needs_an_owner_but_no_supplier_or_purpose()
    {
        var bare = Details() with { Owner = "  ", Supplier = "", Purpose = "" };
        Assert.Equal(["owner"], Registrar.Check(bare).Keys.Order());
    }

    [Fact]
    public void Leaves_answers_to_hidden_questions_out_of_the_file_and_the_history()
    {
        var details = Details() with
        {
            Answers = new() { ["what"] = ["neither"], ["market"] = ["none"], ["banned"] = ["social-score"] },
        };

        var result = Registrar.Save(null, 1, new SaveRequest(0, details), "Asha", Now);

        Assert.Equal(SaveStatus.Saved, result.Status);
        Assert.Equal(["market", "what"], result.File!.Details.Answers.Keys.Order());
        Assert.DoesNotContain(result.Change!.Fields, field => field.Label == "Banned practice");
        Assert.Equal(Level.NotCovered, result.Change.Level);
    }

    [Fact]
    public void Treats_a_cleared_answer_as_no_answer()
    {
        var first = Registrar.Save(null, 1, new SaveRequest(0, Details()), "Asha", Now).File;
        var cleared = Details() with { Answers = new() { ["what"] = ["system"], ["market"] = [] } };

        Assert.Equal(SaveStatus.Unchanged, Registrar.Save(first, 1, new SaveRequest(1, cleared), "Asha", Now).Status);
    }

    [Fact]
    public void Keeps_unsure_beside_other_answers_and_puts_it_last()
    {
        var details = Details() with
        {
            Answers = new() { ["what"] = ["system"], ["market"] = ["unsure", "india", "eu"] },
        };

        var result = Registrar.Save(null, 1, new SaveRequest(0, details), "Asha", Now);

        Assert.Equal("eu india unsure", string.Join(' ', result.File!.Details.Answers["market"]));
        Assert.True(result.Change!.NeedsReview);
    }

    [Fact]
    public void Audit_paper_holds_the_answers_history_and_notice()
    {
        var saved = Registrar.Save(null, 1, new SaveRequest(0, Details()), "Asha", Now);
        var paper = AuditPaper.Prepare(Lawbook.Current, new FileWithHistory(saved.File!, [saved.Change!]), Now);

        Assert.Contains("not legal advice", paper.Notice);
        Assert.Equal("Asha", Assert.Single(paper.History).Who);
        Assert.Contains(new AnsweredQuestion("The basics", "What is it?", "An AI system"), paper.Answers);
        Assert.Contains(paper.Answers, answer => answer.Answer == "Not answered");
        Assert.True(paper.Assessment.NeedsReview);
        Assert.NotEmpty(paper.OpenPoints);
    }

    internal static SystemDetails Details() => new(
        "CV screening", "People team", "Sorts applications", "", "in-use", new() { ["what"] = ["system"] });
}
