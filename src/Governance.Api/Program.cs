// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
using System.Text.Json;
using Governance.Api;
using Governance.Core;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;

const int LargestRequest = 64 * 1024;

// The settings file lies beside the program, not in the folder that the server is started from.
var builder = WebApplication.CreateBuilder(
    new WebApplicationOptions { Args = args, ContentRootPath = AppContext.BaseDirectory });
builder.WebHost.ConfigureKestrel(kestrel => kestrel.Limits.MaxRequestBodySize = LargestRequest);
builder.Services.ConfigureHttpJsonOptions(json => UseCoreJson(json.SerializerOptions));
builder.Services.Configure<RouteHandlerOptions>(routes => routes.ThrowOnBadRequest = false);
builder.Services.AddProblemDetails();
builder.Services.AddSingleton(ApiKeys.Parse(builder.Configuration[ApiKeys.Variable]));
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton(Lawbook.Current);
builder.Services.AddSingleton<Assessor>();
builder.Services.AddSingleton<Registrar>();
builder.Services.AddScoped<Store>();
builder.Services.AddDbContext<RegisterDb>(options =>
    options.UseSqlite($"Data Source={builder.Configuration["GOVERNANCE_DB"] ?? "governance.db"}"));

var app = builder.Build();
using (var scope = app.Services.CreateScope())
{
    scope.ServiceProvider.GetRequiredService<RegisterDb>().Database.EnsureCreated();
}

app.UseExceptionHandler();
app.UseStatusCodePages();
app.Use((context, next) =>
{
    var headers = context.Response.Headers;
    headers.ContentSecurityPolicy = "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'";
    headers.XContentTypeOptions = "nosniff";
    headers["Referrer-Policy"] = "no-referrer";
    return next(context);
});

var pages = Path.Combine(Directory.GetCurrentDirectory(), "web", "dist");
if (Directory.Exists(pages))
{
    app.UseFileServer(new FileServerOptions { FileProvider = new PhysicalFileProvider(pages) });
}
app.Use(Endpoints.RequireKey);
app.MapRegister();
app.Run();

// The settings of a JSON context do not travel with it, so they are repeated for the web server.
static void UseCoreJson(JsonSerializerOptions options)
{
    var core = CoreJson.Default.Options;
    options.TypeInfoResolverChain.Insert(0, CoreJson.Default);
    options.DefaultIgnoreCondition = core.DefaultIgnoreCondition;
    options.RespectNullableAnnotations = core.RespectNullableAnnotations;
    options.RespectRequiredConstructorParameters = core.RespectRequiredConstructorParameters;
    foreach (var converter in core.Converters)
    {
        options.Converters.Add(converter);
    }
}

public partial class Program;
