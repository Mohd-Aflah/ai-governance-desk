// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
namespace Governance.Core;

/// <summary>What people enter about a system. The answers hold option ids for each question id.</summary>
public sealed record SystemDetails(
    string Name, string Owner, string Purpose, string Supplier, string Status, Dictionary<string, string[]> Answers);

/// <summary>One system in the register. The version rises by one with every saved change.</summary>
public sealed record SystemFile(int Number, int Version, SystemDetails Details, DateTimeOffset At, string Who);

public sealed record FieldChange(string Label, string From, string To);

/// <summary>One entry in the history. It keeps the rating given at that time and the date of the rules used.</summary>
public sealed record Change(
    int Version, DateTimeOffset At, string Who, IReadOnlyList<FieldChange> Fields,
    Level Level, Level Confirmed, bool NeedsReview, DateOnly RulesCheckedOn);

public sealed record FileWithHistory(SystemFile File, Change[] History);

public enum SaveStatus
{
    Saved,
    Unchanged,
    Invalid,
    Stale,
}

/// <summary><paramref name="BasedOn"/> is the version the person was looking at, or 0 for a new system.</summary>
public sealed record SaveRequest(int BasedOn, SystemDetails Details);

public sealed record SaveResult(
    SaveStatus Status, SystemFile? File = null, Change? Change = null,
    IReadOnlyDictionary<string, string[]>? Problems = null);

/// <summary>Decides whether a change may be saved and what goes into the history. It does not store anything.</summary>
public sealed class Registrar(Lawbook law)
{
    private const int ShortText = 120;
    private const int LongText = 1000;

    public static readonly IReadOnlyDictionary<string, string> Statuses = new Dictionary<string, string>
    {
        ["planned"] = "Planned",
        ["in-use"] = "In use",
        ["retired"] = "Retired",
    };

    private readonly Assessor _assessor = new(law);

    /// <param name="current">The stored file, or null when the system is new.</param>
    /// <param name="number">The number to give to a new file.</param>
    public SaveResult Save(SystemFile? current, int number, SaveRequest request, string who, DateTimeOffset now)
    {
        if (request.BasedOn != (current?.Version ?? 0))
        {
            return new SaveResult(SaveStatus.Stale, current);
        }
        var problems = Check(request.Details);
        if (problems.Count > 0)
        {
            return new SaveResult(SaveStatus.Invalid, Problems: problems);
        }
        var details = Tidy(request.Details);
        var fields = Compare(current?.Details, details);
        if (fields.Count == 0)
        {
            return new SaveResult(SaveStatus.Unchanged, current);
        }
        var file = new SystemFile(current?.Number ?? number, request.BasedOn + 1, details, now, who);
        var rating = _assessor.Assess(details.Answers);
        var change = new Change(
            file.Version, now, who, fields, rating.Level, rating.Confirmed, rating.NeedsReview, law.Sources.CheckedOn);
        return new SaveResult(SaveStatus.Saved, file, change);
    }

    public Dictionary<string, string[]> Check(SystemDetails details)
    {
        var problems = new Dictionary<string, string[]>();
        CheckText("name", details.Name, ShortText, required: true);
        CheckText("owner", details.Owner, ShortText, required: true);
        CheckText("supplier", details.Supplier, ShortText, required: false);
        CheckText("purpose", details.Purpose, LongText, required: false);
        if (!Statuses.ContainsKey(details.Status))
        {
            problems["status"] = ["Choose planned, in use or retired."];
        }
        foreach (var (id, problem) in CheckAnswers(details.Answers))
        {
            problems.Add(id, problem);
        }
        return problems;

        void CheckText(string field, string value, int longest, bool required)
        {
            if (required && string.IsNullOrWhiteSpace(value))
            {
                problems[field] = ["Fill this in."];
            }
            else if (value.Length > longest)
            {
                problems[field] = [$"Use at most {longest} characters."];
            }
        }
    }

    public Dictionary<string, string[]> CheckAnswers(IReadOnlyDictionary<string, string[]> answers) =>
        answers.Select(pair => (pair.Key, Problem: FindProblem(pair.Key, pair.Value)))
            .Where(found => found.Problem is not null)
            .ToDictionary(found => $"answers.{found.Key}", found => new[] { found.Problem! });

    private string? FindProblem(string id, string[]? options)
    {
        var question = law.FindQuestion(id);
        if (question is null)
        {
            return "This question does not exist.";
        }
        var known = question.Options.Select(option => option.Id).Append(Answers.Unsure).ToHashSet();
        if (options is null || options.Distinct().Count() != options.Length || !options.All(known.Contains))
        {
            return "This answer is not one of the choices.";
        }
        if (!question.Multi && options.Length > 1)
        {
            return "Choose one answer.";
        }
        return options.Length > 1 && options.Contains(Answers.None)
            ? "\"None\" cannot be combined with another answer."
            : null;
    }

    private SystemDetails Tidy(SystemDetails details) => new(
        details.Name.Trim(), details.Owner.Trim(), details.Purpose.Trim(), details.Supplier.Trim(), details.Status,
        _assessor.KeepAsked(details.Answers).Chosen.Where(pair => pair.Value.Length > 0)
            .ToDictionary(pair => pair.Key, pair => InOrder(pair.Key, pair.Value)));

    /// <summary>Uses the order of the form, so that ticking boxes in another order is not a change.</summary>
    private string[] InOrder(string id, string[] options)
    {
        var order = law.FindQuestion(id)!.Options.Select(option => option.Id).ToList();
        return options.OrderBy(option => option == Answers.Unsure ? int.MaxValue : order.IndexOf(option)).ToArray();
    }

    private List<FieldChange> Compare(SystemDetails? before, SystemDetails after)
    {
        var changes = new List<FieldChange>();
        Add("Name", before?.Name, after.Name);
        Add("Owner", before?.Owner, after.Owner);
        Add("Purpose", before?.Purpose, after.Purpose);
        Add("Supplier", before?.Supplier, after.Supplier);
        Add("Status", before is null ? null : Statuses[before.Status], Statuses[after.Status]);
        var old = new Answers(before?.Answers ?? []);
        var current = new Answers(after.Answers);
        foreach (var question in law.Questions.Questions)
        {
            Add(question.Label, InWords(question, old), InWords(question, current));
        }
        return changes;

        void Add(string label, string? from, string to)
        {
            if ((from ?? "") != to)
            {
                changes.Add(new FieldChange(label, from ?? "", to));
            }
        }

        static string InWords(Question question, Answers answers) =>
            answers.For(question.Id).Count == 0 ? "" : Assessor.Describe(question, answers);
    }
}
