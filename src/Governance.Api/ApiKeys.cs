// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
using System.Security.Cryptography;
using System.Text;

namespace Governance.Api;

/// <summary>One key for each person, so the history shows who made a change. The keys never leave memory.</summary>
public sealed class ApiKeys
{
    public const string Variable = "GOVERNANCE_API_KEYS";
    public const string Header = "X-Api-Key";
    private const int ShortestKey = 16;

    private readonly List<(string Name, byte[] Hash)> _people;

    private ApiKeys(List<(string, byte[])> people) => _people = people;

    /// <summary>Reads "asha=first-key;ravi=second-key". Refuses to continue when nothing usable is set.</summary>
    public static ApiKeys Parse(string? setting)
    {
        var people = new List<(string, byte[])>();
        const StringSplitOptions clean = StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries;
        var entries = (setting ?? "").Split(';', clean);
        foreach (var entry in entries)
        {
            var parts = entry.Split('=', 2, StringSplitOptions.TrimEntries);
            if (parts.Length != 2 || parts[0].Length is 0 or > 60 || parts[1].Length < ShortestKey)
            {
                throw new InvalidOperationException(
                    $"{Variable} must look like name=key;name=key, with keys of at least {ShortestKey} characters.");
            }
            people.Add((parts[0], Hash(parts[1])));
        }
        return people.Count > 0
            ? new ApiKeys(people)
            : throw new InvalidOperationException($"Set {Variable} before you start the server.");
    }

    public string? FindName(string? key)
    {
        if (string.IsNullOrEmpty(key))
        {
            return null;
        }
        var hash = Hash(key);
        string? found = null;
        foreach (var (name, known) in _people)
        {
            // Every key is compared in constant time, so timing does not reveal a near miss.
            if (CryptographicOperations.FixedTimeEquals(hash, known))
            {
                found = name;
            }
        }
        return found;
    }

    private static byte[] Hash(string key) => SHA256.HashData(Encoding.UTF8.GetBytes(key));
}
