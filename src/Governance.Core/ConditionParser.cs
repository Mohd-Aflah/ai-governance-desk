// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
using System.Text.RegularExpressions;

namespace Governance.Core;

/// <summary>
/// Reads conditions such as <c>eu and annex3=credit and not exempt</c>.
/// "not" binds tightest, then "and", then "or". Brackets group. A bare name refers to a fact.
/// </summary>
public sealed partial class ConditionParser
{
    private readonly string _text;
    private readonly List<string> _tokens;
    private int _next;

    private ConditionParser(string text)
    {
        _text = text;
        _tokens = Token().Matches(text).Select(match => match.Value).ToList();
        if (string.Concat(_tokens) != text.Replace(" ", ""))
        {
            throw Error("it contains a character that is not allowed");
        }
    }

    public static Condition Parse(string text)
    {
        var parser = new ConditionParser(text);
        var condition = parser.ReadAny();
        return parser._next == parser._tokens.Count ? condition : throw parser.Error("it has text left over");
    }

    private Condition ReadAny()
    {
        var parts = ReadList("or", ReadAll);
        return parts.Count == 1 ? parts[0] : new Any(parts);
    }

    private Condition ReadAll()
    {
        var parts = ReadList("and", ReadOne);
        return parts.Count == 1 ? parts[0] : new All(parts);
    }

    private List<Condition> ReadList(string separator, Func<Condition> read)
    {
        var parts = new List<Condition> { read() };
        while (Take(separator))
        {
            parts.Add(read());
        }
        return parts;
    }

    private Condition ReadOne()
    {
        if (Take("not"))
        {
            return new Not(ReadOne());
        }
        if (Take("("))
        {
            var inner = ReadAny();
            return Take(")") ? inner : throw Error("a bracket is not closed");
        }
        var name = _next < _tokens.Count ? _tokens[_next++] : throw Error("it ends too early");
        if (name is "and" or "or" or ")")
        {
            throw Error($"\"{name}\" is in the wrong place");
        }
        var parts = name.Split('=');
        return parts.Length == 2 ? new Chosen(parts[0], parts[1]) : new Named(name);
    }

    private bool Take(string token)
    {
        if (_next >= _tokens.Count || _tokens[_next] != token)
        {
            return false;
        }
        _next++;
        return true;
    }

    private FormatException Error(string problem) => new($"Cannot read the condition \"{_text}\": {problem}.");

    [GeneratedRegex(@"[a-z0-9-]+(=[a-z0-9-]+)?|[()]")]
    private static partial Regex Token();
}
