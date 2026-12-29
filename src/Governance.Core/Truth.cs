// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
namespace Governance.Core;

/// <summary>Three-valued logic. The order matters: "and" takes the lowest value, "or" the highest.</summary>
public enum Truth
{
    No,
    Unsure,
    Yes,
}
