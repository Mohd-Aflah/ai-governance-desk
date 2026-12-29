// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
using System.Text.Json;
using System.Text.Json.Serialization;

namespace Governance.Core;

/// <summary>JSON code generated at build time, so the library also works trimmed in the browser.</summary>
[JsonSourceGenerationOptions(
    PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase,
    DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    RespectNullableAnnotations = true,
    RespectRequiredConstructorParameters = true,
    Converters = [typeof(CamelCaseEnum<Level>), typeof(CamelCaseEnum<SaveStatus>)])]
[JsonSerializable(typeof(QuestionFile))]
[JsonSerializable(typeof(RuleFile))]
[JsonSerializable(typeof(SourceFile))]
[JsonSerializable(typeof(Catalogue))]
[JsonSerializable(typeof(Assessment))]
[JsonSerializable(typeof(SaveRequest))]
[JsonSerializable(typeof(SaveResult))]
[JsonSerializable(typeof(RegisterEntry[]))]
[JsonSerializable(typeof(FileWithHistory))]
[JsonSerializable(typeof(AuditPaper))]
[JsonSerializable(typeof(FieldChange[]))]
[JsonSerializable(typeof(Dictionary<string, string[]>))]
public sealed partial class CoreJson : JsonSerializerContext;

public sealed class CamelCaseEnum<T>() : JsonStringEnumConverter<T>(JsonNamingPolicy.CamelCase)
    where T : struct, Enum;
