// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
using System.Runtime.InteropServices.JavaScript;
using System.Runtime.Versioning;
using System.Text.Json;
using Governance.Core;

namespace Governance.Browser;

/// <summary>
/// Lets the page call the same C# library as the server. It holds no data: the page passes in what it stored
/// in the browser and saves what comes back. Text in and out is JSON.
/// </summary>
[SupportedOSPlatform("browser")]
public static partial class Program
{
    private static readonly Lawbook Law = Lawbook.Current;
    private static readonly Assessor Assessor = new(Law);
    private static readonly Registrar Registrar = new(Law);

    /// <summary>The page calls the exports below, so there is nothing to run at the start.</summary>
    public static void Main()
    {
    }

    [JSExport]
    internal static string ReadCatalogue() =>
        JsonSerializer.Serialize(Catalogue.From(Law), CoreJson.Default.Catalogue);

    [JSExport]
    internal static string Assess(string answers) => JsonSerializer.Serialize(
        Assessor.Assess(JsonSerializer.Deserialize(answers, CoreJson.Default.DictionaryStringStringArray)!),
        CoreJson.Default.Assessment);

    /// <param name="current">The stored file, or null for a new system.</param>
    [JSExport]
    internal static string Save(string? current, int number, string request, string who)
    {
        var file = current is null ? null : JsonSerializer.Deserialize(current, CoreJson.Default.SystemFile);
        var wanted = JsonSerializer.Deserialize(request, CoreJson.Default.SaveRequest)!;
        var result = Registrar.Save(file, number, wanted, who, TimeProvider.System.GetUtcNow());
        return JsonSerializer.Serialize(result, CoreJson.Default.SaveResult);
    }

    [JSExport]
    internal static string PreparePaper(string record)
    {
        var stored = JsonSerializer.Deserialize(record, CoreJson.Default.FileWithHistory)!;
        var paper = AuditPaper.Prepare(Law, stored, TimeProvider.System.GetUtcNow());
        return JsonSerializer.Serialize(paper, CoreJson.Default.AuditPaper);
    }
}
