using Microsoft.AspNetCore.Components;

namespace Nxt.UI.Components;

/// <summary>One tab of <see cref="NxtBottomNav"/>.</summary>
/// <param name="Href">The page it opens, relative to the base address; "" is the start page. Also names the tab.</param>
/// <param name="Label">The word under the icon.</param>
/// <param name="Icon">An svg; it takes the size and line width of the bar.</param>
public sealed record NxtNavTab(string Href, string Label, RenderFragment Icon)
{
    /// <summary>Other pages (and what is below them) that belong to this tab, so it stays lit there.</summary>
    public IReadOnlyList<string> Children { get; init; } = [];

    /// <summary>A number on the icon, already written the way the language writes numbers. Null shows none.</summary>
    public string? Badge { get; init; }

    /// <summary>What the number means, read aloud instead of the bare number.</summary>
    public string? BadgeLabel { get; init; }

    /// <summary>A dot on the icon: something here needs attention.</summary>
    public bool Dot { get; init; }

    /// <summary>Read aloud after the label, e.g. what the dot means.</summary>
    public string? Note { get; init; }

    /// <summary>Set it for a tab that does something on this page: it is a button then, and <see cref="Href"/> only names it.</summary>
    public EventCallback OnClick { get; init; }

    /// <summary>For a button: it opens a sheet or dialog, which screen readers say.</summary>
    public bool OpensDialog { get; init; }

    /// <summary>For a button: lit, because what it stands for is on, e.g. a running timer.</summary>
    public bool On { get; init; }

    /// <summary>Only the icon shows. The label is still read aloud.</summary>
    public bool IconOnly { get; init; }

    /// <summary>Whether <paramref name="path"/> (relative, without query) is this tab's page or belongs to it.</summary>
    public bool Holds(string path) => IsOrIsBelow(path, Href) || Children.Any(child => IsOrIsBelow(path, child));

    private static bool IsOrIsBelow(string path, string page) =>
        path.Equals(page, StringComparison.OrdinalIgnoreCase) || page.Length > 0 && path.StartsWith(page + "/", StringComparison.OrdinalIgnoreCase);
}

/// <summary>How <see cref="NxtBottomNav"/> marks the open tab, besides its colour.</summary>
public enum NxtNavMark
{
    None,
    /// <summary>A rounded shape behind the whole tab that slides to the open one.</summary>
    Slide,
    /// <summary>A pill behind the icon.</summary>
    Icon
}
