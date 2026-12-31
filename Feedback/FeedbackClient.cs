using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace Nxt.UI;

public enum FeedbackKind { Problem, Idea, Other }

public enum FeedbackResult { Sent, Failed, TooMany, BadEmail }

/// <summary>What the person wrote, kept on the device until it is sent. The Id lets the server see that a second try is the same message.</summary>
public sealed record FeedbackDraft(string Id, FeedbackKind Kind, string Text, string Email)
{
    public const int MaxText = 2000;
    public static FeedbackDraft New(FeedbackKind kind) => new(Guid.NewGuid().ToString("N"), kind, "", "");
    public bool CanSend => Text.Trim().Length >= 3;
    /// <summary>The same rule as in the Worker (feedback-worker/index.mjs).</summary>
    public bool HasGoodEmail => Email.Trim() is var email && (email == "" || email.Length <= 200 && Regex.IsMatch(email, """^[^\s@,;:<>()"[\]\\]+@[^\s@,;:<>()"[\]\\]+\.[^\s@,;:<>()"[\]\\]+\z"""));
}

/// <summary>Shown to the person before it is sent, and only sent with a problem.</summary>
public sealed record FeedbackDetails(string? Version, string? Page, string? Device, string? Screen, string? Language);

/// <summary>Sends feedback to the Worker in feedback-worker, which emails it to the developer.</summary>
public static class FeedbackClient
{
    public const string Address = "https://nxt-feedback.rami13195.workers.dev/";

    // Not the app's own client: that one may add the account's key, or keep requests for later.
    private static readonly HttpClient Own = new() { Timeout = TimeSpan.FromSeconds(20) };

    /// <summary>Sent only when the email was accepted. The number is what the developer sees in the subject.</summary>
    public static async Task<(FeedbackResult Result, string? Number)> SendAsync(string app, FeedbackDraft draft, FeedbackDetails? details, string? hidden = null, HttpClient? http = null)
    {
        if (!draft.HasGoodEmail) return (FeedbackResult.BadEmail, null);
        try
        {
            using var response = await (http ?? Own).PostAsJsonAsync(Address, new
            {
                id = draft.Id,
                app,
                kind = draft.Kind.ToString().ToLowerInvariant(),
                text = draft.Text.Trim(),
                email = draft.Email.Trim(),
                website = hidden,
                details = draft.Kind == FeedbackKind.Problem ? details : null
            });
            if (response.StatusCode == HttpStatusCode.TooManyRequests) return (FeedbackResult.TooMany, null);
            var answer = await response.Content.ReadFromJsonAsync<JsonElement>();
            string? Read(string name) => answer.ValueKind == JsonValueKind.Object && answer.TryGetProperty(name, out var value) ? value.GetString() : null;
            if (response.IsSuccessStatusCode) return Read("number") is { Length: > 0 } number ? (FeedbackResult.Sent, number) : (FeedbackResult.Failed, null);
            return (Read("error") == "email" && response.StatusCode == HttpStatusCode.BadRequest ? FeedbackResult.BadEmail : FeedbackResult.Failed, null);
        }
        catch (Exception e) when (e is HttpRequestException or OperationCanceledException or JsonException or NotSupportedException or InvalidOperationException)
        {
            return (FeedbackResult.Failed, null);
        }
    }

    /// <summary>
    /// What an address like settings?feedback=problem&amp;from=/week asks for (the link of nxt-error.js), or null: the form to open, and
    /// the page the person comes from.
    /// </summary>
    public static (FeedbackKind Kind, string? From)? ReadLink(string address)
    {
        var values = new Uri(address).Query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries).Select(pair => pair.Split('=', 2))
            .Where(pair => pair.Length == 2).GroupBy(pair => pair[0]).ToDictionary(pairs => pairs.Key, pairs => Uri.UnescapeDataString(pairs.First()[1].Replace('+', ' ')));
        if (!values.TryGetValue("feedback", out var kind)) return null;
        return (kind == "idea" ? FeedbackKind.Idea : FeedbackKind.Problem, values.GetValueOrDefault("from") is { Length: > 0 } from ? from : null);
    }
}
