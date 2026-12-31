// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Governance.Api;
using Governance.Core;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace Governance.Tests;

public sealed class ApiTests : IDisposable
{
    private const string Asha = "asha-test-key-0001";
    private const string Ravi = "ravi-test-key-0002";
    private readonly string _database = Path.Combine(Path.GetTempPath(), $"governance-{Guid.NewGuid():N}.db");
    private readonly WebApplicationFactory<Program> _server;

    public ApiTests() => _server = new WebApplicationFactory<Program>().WithWebHostBuilder(host =>
    {
        host.UseSetting("GOVERNANCE_DB", $"{_database};Pooling=False");
        host.UseSetting(ApiKeys.Variable, $"Asha={Asha};Ravi={Ravi}");
    });

    public void Dispose()
    {
        _server.Dispose();
        File.Delete(_database);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("wrong-key-000000000")]
    public async Task Refuses_a_missing_or_wrong_key(string? key)
    {
        var response = await Client(key).GetAsync("/api/systems");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Refuses_the_key_before_reading_the_body()
    {
        var body = new StringContent("{ not json", Encoding.UTF8, "application/json");
        var response = await Client(null).PostAsync("/api/systems", body);
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("Asha=short")]
    [InlineData("a-key-without-a-name")]
    public void Does_not_start_without_usable_keys(string? setting) =>
        Assert.Throws<InvalidOperationException>(() => ApiKeys.Parse(setting));

    [Fact]
    public void Finds_the_holder_of_a_key_and_nobody_for_any_other()
    {
        var keys = ApiKeys.Parse(" asha = 1234567890123456 ; ravi=key=with=signs-01 ;");

        Assert.Equal("asha", keys.FindName("1234567890123456"));
        Assert.Equal("ravi", keys.FindName("key=with=signs-01"));
        Assert.Null(keys.FindName("123456789012345"));
        Assert.Null(keys.FindName("1234567890123456 "));
        Assert.Null(keys.FindName(""));
        Assert.Null(keys.FindName(null));
    }

    [Fact]
    public void Takes_a_key_of_sixteen_characters_and_a_name_of_sixty_and_nothing_past_them()
    {
        var name = new string('a', 60);

        Assert.Equal(name, ApiKeys.Parse($"{name}=1234567890123456").FindName("1234567890123456"));
        Assert.Throws<InvalidOperationException>(() => ApiKeys.Parse($"{name}a=1234567890123456"));
        Assert.Throws<InvalidOperationException>(() => ApiKeys.Parse("asha=123456789012345"));
        Assert.Throws<InvalidOperationException>(() => ApiKeys.Parse("=1234567890123456"));
    }

    [Fact]
    public async Task Gives_the_catalogue_without_a_key_and_nothing_else()
    {
        var catalogue = await Client(null).GetFromJsonAsync("/api/catalogue", CoreJson.Default.Catalogue);

        Assert.Contains("not legal advice", catalogue!.Notice);
        Assert.Equal(Lawbook.Current.Rules.Rules.Length, catalogue.Rules);
        string[] closed = ["/api", "/api/catalogue/", "/API/Systems", "/api/systems/1"];
        foreach (var path in closed)
        {
            Assert.Equal(HttpStatusCode.Unauthorized, (await Client(null).GetAsync(path)).StatusCode);
        }
        var answers = new Dictionary<string, string[]> { ["what"] = ["neither"] };
        var rating = await Client(null).PostAsJsonAsync("/api/assess", answers);
        Assert.Equal(HttpStatusCode.Unauthorized, rating.StatusCode);
    }

    [Fact]
    public async Task Saves_a_system_and_returns_its_paper_with_the_key_holder_as_author()
    {
        var added = await Post(Client(Asha), Request(0));
        var paper = await Client(Ravi).GetFromJsonAsync(
            $"/api/systems/{added.File!.Number}", CoreJson.Default.AuditPaper);

        Assert.Equal(1, added.File.Version);
        Assert.Equal("CV screening", paper!.File.Details.Name);
        Assert.Equal("Asha", Assert.Single(paper.History).Who);
    }

    [Fact]
    public async Task Lists_every_system_with_its_rating()
    {
        await Post(Client(Asha), Request(0));
        await Post(Client(Asha), Request(0, "Risk team"));

        var entries = await Client(Ravi).GetFromJsonAsync("/api/systems", CoreJson.Default.RegisterEntryArray);

        Assert.NotNull(entries);
        Assert.Equal([1, 2], entries.Select(entry => entry.File.Number));
        Assert.Equal(["People team", "Risk team"], entries.Select(entry => entry.File.Details.Owner));
        Assert.All(entries, entry => Assert.True(entry.Assessment.NeedsReview));
    }

    [Fact]
    public async Task Answers_a_save_that_changes_nothing_without_adding_to_the_history()
    {
        var number = (await Post(Client(Asha), Request(0))).File!.Number;

        var response = await Put(Client(Ravi), number, Request(1));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var answer = await response.Content.ReadFromJsonAsync(CoreJson.Default.SaveResult);
        Assert.Equal((SaveStatus.Unchanged, 1), (answer!.Status, answer.File!.Version));
        var paper = await Client(Asha).GetFromJsonAsync($"/api/systems/{number}", CoreJson.Default.AuditPaper);
        Assert.Equal("Asha", Assert.Single(paper!.History).Who);
    }

    [Fact]
    public async Task Refuses_the_second_of_two_edits_made_from_the_same_version()
    {
        var number = (await Post(Client(Asha), Request(0))).File!.Number;
        var first = await Put(Client(Asha), number, Request(1, "Risk team"));
        var second = await Put(Client(Ravi), number, Request(1, "Audit team"));

        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, second.StatusCode);
        var answer = await second.Content.ReadFromJsonAsync(CoreJson.Default.SaveResult);
        Assert.Equal((SaveStatus.Stale, 2), (answer!.Status, answer.File!.Version));
        Assert.Equal("Risk team", answer.File.Details.Owner);
    }

    [Fact]
    public async Task Lets_only_one_of_many_simultaneous_edits_through()
    {
        var number = (await Post(Client(Asha), Request(0))).File!.Number;
        var edits = Enumerable.Range(1, 8).Select(team => Put(Client(Ravi), number, Request(1, $"Team {team}")));

        var statuses = (await Task.WhenAll(edits)).Select(response => response.StatusCode).ToList();

        Assert.Single(statuses, HttpStatusCode.OK);
        Assert.Equal(7, statuses.Count(status => status == HttpStatusCode.Conflict));
        var paper = await Client(Asha).GetFromJsonAsync($"/api/systems/{number}", CoreJson.Default.AuditPaper);
        Assert.Equal([1, 2], paper!.History.Select(change => change.Version));
    }

    [Fact]
    public async Task Refuses_bad_input_without_showing_internals()
    {
        var client = Client(Asha);
        string[] bodies = ["{ not json", """{"basedOn":0}""", """{"basedOn":0,"details":null}""", Unnamed()];
        foreach (var body in bodies)
        {
            var json = new StringContent(body, Encoding.UTF8, "application/json");
            var response = await client.PostAsync("/api/systems", json);
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
            Assert.DoesNotContain("   at ", await response.Content.ReadAsStringAsync());
        }
        var unanswered = new Dictionary<string, string[]?> { ["what"] = null };
        var nothing = await client.PostAsJsonAsync("/api/assess", unanswered);
        Assert.Equal(HttpStatusCode.BadRequest, nothing.StatusCode);

        static string Unnamed() => JsonSerializer.Serialize(
            new SaveRequest(0, RegistrarTests.Details() with { Name = "" }), CoreJson.Default.SaveRequest);
    }

    [Fact]
    public async Task Writes_ratings_as_words()
    {
        var answers = new Dictionary<string, string[]> { ["what"] = ["neither"] };
        var text = await (await Client(Asha).PostAsJsonAsync("/api/assess", answers)).Content.ReadAsStringAsync();
        Assert.Contains("\"level\":\"notCovered\"", text);
    }

    [Fact]
    public async Task Answers_not_found_for_a_number_that_does_not_exist()
    {
        Assert.Equal(HttpStatusCode.NotFound, (await Client(Asha).GetAsync("/api/systems/99")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Put(Client(Asha), 99, Request(1))).StatusCode);
    }

    private static SaveRequest Request(int basedOn, string owner = "People team") =>
        new(basedOn, RegistrarTests.Details() with { Owner = owner });

    private HttpClient Client(string? key)
    {
        var client = _server.CreateClient();
        if (key is not null)
        {
            client.DefaultRequestHeaders.Add(ApiKeys.Header, key);
        }
        return client;
    }

    private static async Task<SaveResult> Post(HttpClient client, SaveRequest request)
    {
        var response = await client.PostAsJsonAsync("/api/systems", request, CoreJson.Default.SaveRequest);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync(CoreJson.Default.SaveResult))!;
    }

    private static Task<HttpResponseMessage> Put(HttpClient client, int number, SaveRequest request) =>
        client.PutAsJsonAsync($"/api/systems/{number}", request, CoreJson.Default.SaveRequest);
}
