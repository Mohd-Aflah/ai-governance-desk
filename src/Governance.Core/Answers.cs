// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
namespace Governance.Core;

/// <summary>
/// Chosen option ids for each question id. A question without an entry has not been answered. A skipped question
/// was never asked, because other answers made it pointless, so none of its options can be true.
/// </summary>
public sealed class Answers(IReadOnlyDictionary<string, string[]> chosen, IReadOnlySet<string>? skipped = null)
{
    public const string Unsure = "unsure";
    public const string None = "none";

    public IReadOnlyDictionary<string, string[]> Chosen => chosen;

    public IReadOnlyList<string> For(string question) =>
        chosen.TryGetValue(question, out var options) ? options : [];

    public bool IsSkipped(string question) => skipped?.Contains(question) ?? false;

    public bool IsOpen(string question) =>
        !IsSkipped(question) && (For(question).Count == 0 || For(question).Contains(Unsure));

    public Truth Has(string question, string option)
    {
        if (For(question).Contains(option))
        {
            return Truth.Yes;
        }
        return IsOpen(question) ? Truth.Unsure : Truth.No;
    }
}
