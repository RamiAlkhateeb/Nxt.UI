using System.Net;
using System.Text.Json;
using Xunit;

namespace Nxt.UI.Tests;

public class FeedbackTests
{
    private static readonly FeedbackDraft Draft = new("a1", FeedbackKind.Problem, " It stops ", " sam@example.com ");
    private static readonly FeedbackDetails Details = new("1.0", "/week", "iPhone", "390 × 844", "en");

    private sealed class Server(Func<HttpResponseMessage> answer) : HttpMessageHandler
    {
        public JsonElement Asked;
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancel)
        {
            Asked = JsonDocument.Parse(await request.Content!.ReadAsStringAsync(cancel)).RootElement;
            return answer();
        }
    }

    private static async Task<(FeedbackResult Result, string? Number, JsonElement Asked)> Send(FeedbackDraft draft, Func<HttpResponseMessage> answer)
    {
        var server = new Server(answer);
        var (result, number) = await FeedbackClient.SendAsync("nxttask", draft, Details, null, new HttpClient(server));
        return (result, number, server.Asked);
    }

    private static HttpResponseMessage Answer(HttpStatusCode status, string body) => new(status) { Content = new StringContent(body, null, "application/json") };

    [Fact]
    public async Task Sends_what_the_worker_reads_and_gives_the_number()
    {
        var (result, number, asked) = await Send(Draft, () => Answer(HttpStatusCode.OK, """{"number":"K7M4Q2"}"""));
        Assert.Equal((FeedbackResult.Sent, "K7M4Q2"), (result, number));
        Assert.Equal(["a1", "nxttask", "problem", "It stops", "sam@example.com"], new[] { "id", "app", "kind", "text", "email" }.Select(name => asked.GetProperty(name).GetString()));
        Assert.Equal("/week", asked.GetProperty("details").GetProperty("page").GetString());
    }

    [Theory, InlineData(FeedbackKind.Idea), InlineData(FeedbackKind.Other)]
    public async Task Details_go_only_with_a_problem(FeedbackKind kind)
    {
        var (_, _, asked) = await Send(Draft with { Kind = kind }, () => Answer(HttpStatusCode.OK, """{"number":"K7M4Q2"}"""));
        Assert.Equal(JsonValueKind.Null, asked.GetProperty("details").ValueKind);
    }

    [Theory]
    [InlineData(HttpStatusCode.TooManyRequests, """{"error":"too_many"}""", FeedbackResult.TooMany)]
    [InlineData(HttpStatusCode.BadRequest, """{"error":"email"}""", FeedbackResult.BadEmail)]
    [InlineData(HttpStatusCode.BadGateway, """{"error":"email"}""", FeedbackResult.Failed)]
    [InlineData(HttpStatusCode.ServiceUnavailable, """{"error":"not_set_up"}""", FeedbackResult.Failed)]
    [InlineData(HttpStatusCode.OK, "<html>a sign-in page</html>", FeedbackResult.Failed)]
    [InlineData(HttpStatusCode.OK, "{}", FeedbackResult.Failed)]
    public async Task Says_sent_only_when_it_was(HttpStatusCode status, string body, FeedbackResult expected) =>
        Assert.Equal(expected, (await Send(Draft, () => Answer(status, body))).Result);

    [Fact]
    public async Task No_connection_or_no_answer_is_a_failure()
    {
        Assert.Equal(FeedbackResult.Failed, (await Send(Draft, () => throw new HttpRequestException())).Result);
        Assert.Equal(FeedbackResult.Failed, (await Send(Draft, () => throw new TaskCanceledException())).Result);
    }

    [Theory]
    [InlineData("", true), InlineData("a@b.co", true), InlineData("nobody", false), InlineData("a@b", false), InlineData("a@b.c, d@e.f", false), InlineData("a@b.c\nd", false)]
    public void Checks_the_address(string email, bool good) => Assert.Equal(good, (Draft with { Email = email }).HasGoodEmail);

    [Fact]
    public void Reads_the_link_of_the_error_bar()
    {
        Assert.Null(FeedbackClient.ReadLink("https://app.test/settings"));
        Assert.Null(FeedbackClient.ReadLink("https://app.test/settings?install=1"));
        Assert.Equal((FeedbackKind.Problem, "/week/a b"), FeedbackClient.ReadLink("https://app.test/settings?feedback=problem&from=%2Fweek%2Fa%20b"));
        Assert.Equal((FeedbackKind.Idea, null), FeedbackClient.ReadLink("https://app.test/settings?feedback=idea&from="));
    }

    [Fact]
    public void Every_language_has_every_text()
    {
        foreach (var texts in new[] { FeedbackTexts.English, FeedbackTexts.Arabic, FeedbackTexts.German })
        {
            foreach (var part in typeof(FeedbackTexts).GetProperties().Where(p => p.PropertyType == typeof(string))) Assert.False(string.IsNullOrWhiteSpace((string?)part.GetValue(texts)), part.Name);
            foreach (var list in new[] { texts.Kinds, texts.Questions, texts.Hints }) Assert.Equal(Enum.GetValues<FeedbackKind>().Length, list.Length);
            Assert.Equal(2, texts.Number.Split("{0}").Length);
        }
        Assert.Same(FeedbackTexts.English, FeedbackTexts.For("fr"));
    }
}
