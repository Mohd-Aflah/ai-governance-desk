// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
namespace Governance.Core;

public sealed record AnsweredQuestion(string Section, string Text, string Answer);

/// <summary>Everything the interface needs to know about the questions and the law behind the rules.</summary>
public sealed record Catalogue(
    string Notice, Section[] Sections, Question[] Questions, SourceFile Law, int Rules)
{
    public const string LegalNotice =
        "This is an aid, not legal advice. No lawyer has reviewed these rules. Check important decisions with one.";

    public static Catalogue From(Lawbook law) => new(
        LegalNotice, law.Questions.Sections, law.Questions.Questions, law.Sources, law.Rules.Rules.Length);
}

/// <summary>One line of the register.</summary>
public sealed record RegisterEntry(SystemFile File, Assessment Assessment);

/// <summary>A complete record of one system: details, answers, rating, reasons, history and limits.</summary>
public sealed record AuditPaper(
    string Notice, DateTimeOffset PreparedAt, SystemFile File, IReadOnlyList<AnsweredQuestion> Answers,
    Assessment Assessment, IReadOnlyList<Change> History, IReadOnlyList<Source> Sources,
    IReadOnlyList<OpenPoint> OpenPoints, IReadOnlyList<string> NotCovered)
{
    public static AuditPaper Prepare(Lawbook law, FileWithHistory record, DateTimeOffset now)
    {
        var assessment = new Assessor(law).Assess(record.File.Details.Answers);
        var answers = new Answers(record.File.Details.Answers);
        var titles = law.Questions.Sections.ToDictionary(section => section.Id, section => section.Title);
        var asked = law.Questions.Questions.Where(question => assessment.Asked.Contains(question.Id))
            .Select(question => new AnsweredQuestion(
                titles[question.Section], question.Text, Assessor.Describe(question, answers)));
        return new AuditPaper(
            Catalogue.LegalNotice, now, record.File, asked.ToList(), assessment, record.History,
            law.Sources.Sources, law.Sources.OpenPoints, law.Sources.NotCovered);
    }
}
