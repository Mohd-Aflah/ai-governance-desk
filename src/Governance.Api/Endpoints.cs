// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
using Governance.Core;

namespace Governance.Api;

public static class Endpoints
{
    private const string Person = "person";

    /// <summary>Checks the key before anything in the request is read. Only the catalogue is open.</summary>
    public static async Task RequireKey(HttpContext context, RequestDelegate next)
    {
        var path = context.Request.Path;
        if (path.StartsWithSegments("/api") && path != "/api/catalogue")
        {
            var keys = context.RequestServices.GetRequiredService<ApiKeys>();
            if (keys.FindName(context.Request.Headers[ApiKeys.Header]) is not { } name)
            {
                await Results.Problem("Send a valid key.", statusCode: StatusCodes.Status401Unauthorized)
                    .ExecuteAsync(context);
                return;
            }
            context.Items[Person] = name;
        }
        await next(context);
    }

    public static void MapRegister(this WebApplication app)
    {
        app.MapGet("/api/catalogue", (Lawbook law) => Catalogue.From(law));

        var api = app.MapGroup("/api");
        api.MapPost("/assess", Assess);
        api.MapGet("/systems", List);
        api.MapPost("/systems", async (SaveRequest request, Store store, HttpContext context) =>
            Answer(await store.Add(request, NameOf(context))));
        api.MapGet("/systems/{number:int}", Open);
        api.MapPut("/systems/{number:int}", async (int number, SaveRequest request, Store store, HttpContext context) =>
            await store.Update(number, request, NameOf(context)) is { } result ? Answer(result) : Results.NotFound());
    }

    private static IResult Assess(Dictionary<string, string[]> answers, Registrar registrar, Assessor assessor)
    {
        var problems = registrar.CheckAnswers(answers);
        return problems.Count > 0 ? Results.ValidationProblem(problems) : Results.Ok(assessor.Assess(answers));
    }

    private static async Task<RegisterEntry[]> List(Store store, Assessor assessor) =>
        (await store.List()).Select(file => new RegisterEntry(file, assessor.Assess(file.Details.Answers))).ToArray();

    private static async Task<IResult> Open(int number, Store store, Lawbook law, TimeProvider clock) =>
        await store.Find(number) is { } record
            ? Results.Ok(AuditPaper.Prepare(law, record, clock.GetUtcNow()))
            : Results.NotFound();

    private static IResult Answer(SaveResult result) => result.Status switch
    {
        SaveStatus.Invalid => Results.Json(result, statusCode: StatusCodes.Status400BadRequest),
        SaveStatus.Stale => Results.Json(result, statusCode: StatusCodes.Status409Conflict),
        _ => Results.Ok(result),
    };

    private static string NameOf(HttpContext context) => (string)context.Items[Person]!;
}
