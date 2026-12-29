// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
using Governance.Core;

namespace Governance.Tests;

public sealed class LawbookTests
{
    private static readonly Lawbook Law = Lawbook.Current;

    [Theory]
    [InlineData("what=system and", "too early")]
    [InlineData("(what=system", "not closed")]
    [InlineData("what=system what=model", "left over")]
    [InlineData("or what=system", "wrong place")]
    [InlineData("what=system & eu", "not allowed")]
    public void Refuses_a_broken_condition(string text, string problem)
    {
        var error = Assert.Throws<FormatException>(() => ConditionParser.Parse(text));
        Assert.Contains(problem, error.Message);
    }

    [Theory]
    [InlineData("yes", "yes", "yes", Truth.Yes)]
    [InlineData("no", "yes", "no", Truth.No)]
    [InlineData("no", "yes", "yes", Truth.Yes)]
    [InlineData("unsure", "yes", "no", Truth.Unsure)]
    [InlineData("unsure", "no", "no", Truth.No)]
    [InlineData("yes", "unsure", "unsure", Truth.Unsure)]
    public void Combines_three_values(string children, string significant, string workplace, Truth expected)
    {
        var answers = new Answers(new Dictionary<string, string[]>
        {
            ["children"] = [children], ["significant"] = [significant], ["workplace"] = [workplace],
        });
        // "and" binds tighter than "or", so the brackets matter here.
        var condition = ConditionParser.Parse("(children=yes or workplace=yes) and not significant=no");
        Assert.Equal(expected, condition.Evaluate(Law.FactsFor(answers)).Truth);
    }

    [Fact]
    public void Refuses_a_rule_with_an_unknown_name()
    {
        var broken = Law.Rules with { Rules = [Law.Rules.Rules[0] with { When = "eu and annex3=typo" }] };
        Assert.Throws<FormatException>(() => new Lawbook(Law.Questions, broken, Law.Sources));
    }

    [Fact]
    public void Refuses_a_rule_with_an_unknown_source()
    {
        var broken = Law.Rules with { Rules = [Law.Rules.Rules[0] with { Source = "typo" }] };
        Assert.Throws<FormatException>(() => new Lawbook(Law.Questions, broken, Law.Sources));
    }

    [Fact]
    public void Every_rule_cites_an_official_source()
    {
        string[] hosts = ["eur-lex.europa.eu", "www.meity.gov.in", "static.pib.gov.in"];
        Assert.All(Law.Rules.Rules, rule =>
        {
            Assert.Matches("(Article|Section|Part|rule)", rule.Cite);
            Assert.True(Law.Source(rule.Source).Official, rule.Id);
            Assert.Contains(new Uri(Law.Source(rule.Source).Url).Host, hosts);
        });
    }

    [Fact]
    public void Guidance_is_kept_apart_from_law()
    {
        var guidance = Law.Rules.Rules.Where(rule => rule.Kind == "guidance").ToList();
        Assert.NotEmpty(guidance);
        Assert.All(guidance, rule => Assert.Equal(("guidelines", Level.General), (rule.Regime, rule.Level)));
        Assert.All(Law.Rules.Rules.Except(guidance), rule => Assert.NotEqual("guidelines", rule.Regime));
    }
}
