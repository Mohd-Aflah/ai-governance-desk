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

    [Theory]
    [InlineData("children=yes or workplace=yes and significant=yes", Truth.Yes)]
    [InlineData("not children=no and workplace=yes", Truth.No)]
    [InlineData("not (children=no and workplace=yes)", Truth.Yes)]
    public void Not_binds_tightest_then_and_then_or(string text, Truth expected)
    {
        var answers = new Answers(new Dictionary<string, string[]>
        {
            ["children"] = ["yes"], ["significant"] = ["no"], ["workplace"] = ["no"],
        });
        Assert.Equal(expected, ConditionParser.Parse(text).Evaluate(Law.FactsFor(answers)).Truth);
    }

    [Fact]
    public void A_question_depends_only_on_questions_above_it()
    {
        var above = new HashSet<string>();
        foreach (var question in Law.Questions.Questions)
        {
            if (question.AskIf is { } condition)
            {
                Assert.Empty(QuestionsIn(Law.Condition(condition)).Except(above));
            }
            above.Add(question.Id);
        }
    }

    [Fact]
    public void Rules_and_choices_are_named_once_and_no_choice_is_called_unsure()
    {
        var rules = Law.Rules.Rules.Select(rule => rule.Id).ToList();
        Assert.Equal(rules.Distinct(), rules);
        Assert.All(Law.Questions.Questions, question =>
        {
            var choices = question.Options.Select(option => option.Id).ToList();
            Assert.Equal(choices.Distinct(), choices);
            Assert.DoesNotContain(Answers.Unsure, choices);
        });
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
    public void Refuses_a_rule_with_an_unknown_fine_or_note()
    {
        var rule = Law.Rules.Rules[0];
        Rule[] broken = [rule with { Fine = "typo" }, rule with { DateNote = "@typo" }, rule with { Lawyer = "@typo" }];
        Assert.All(broken, item => Assert.Throws<FormatException>(() => With(item)));
        Assert.Equal("Its own note", With(rule with { DateNote = "Its own note" }).Note("Its own note"));

        static Lawbook With(Rule rule) => new(Law.Questions, Law.Rules with { Rules = [rule] }, Law.Sources);
    }

    [Fact]
    public void Refuses_a_fact_that_uses_a_fact_below_it()
    {
        var broken = Law.Rules with { Facts = [.. Law.Rules.Facts.AsEnumerable().Reverse()] };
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

    /// <summary>Every question that a condition reads, also through the facts it names.</summary>
    private static IEnumerable<string> QuestionsIn(Condition condition) => condition switch
    {
        Chosen chosen => [chosen.Question],
        Named named => QuestionsIn(Law.Condition(Law.Rules.Facts.Single(fact => fact.Id == named.Fact).When)),
        Not not => QuestionsIn(not.Inner),
        All all => all.Parts.SelectMany(QuestionsIn),
        Any any => any.Parts.SelectMany(QuestionsIn),
        _ => [],
    };
}
