# Nxt.UI

Shared Blazor component library for the family of apps: **Makdous** (NxtWeek), **NxtTask** (task-breaker), **Syrian Radio**, **Matmoura** and **NxtShift**.

Each app consumes it as a git submodule at `lib/Nxt.UI` with a `ProjectReference`.

## What's inside
- Design tokens + light/dark theme (`wwwroot/nxt.css`), runtime helpers (`wwwroot/nxt.js`)
- Components: `NxtButton`, `NxtIconButton`, `NxtCard`, `NxtPageHeader`, `NxtBottomSheet`, `NxtEmptyState`, `NxtTextInput`, `NxtChip`, `NxtSegmented`, `NxtSwitch`, `NxtStepper`, `NxtTimeInput`, `NxtProgressRing`, `NxtStatTile` (in a `.nxt-stat-grid`), `NxtListRow` (in a `.nxt-list`), `NxtSpinner`, `NxtSkeleton`, `NxtToastHost` (+ `ToastService`), `NxtVersionBanner`, `NxtInstallCarousel`, `NxtAppLogo`, `NxtIcon` (line icons by name; `NxtSettingsSection` and `NxtPageHeader` take an icon name, or an emoji as before)
- The frame of an app: `NxtBottomNav` (its tabs are `NxtNavTab`s: address, icon, text, optional badge and the deeper addresses that belong to it; optional action button in the middle, and a column at the side on a wide screen; a tab with `OnClick` is a button, for a bar that controls the page), `NxtAvatar` and `NxtProfileButton` (picture, letter or figure, with a dot), `NxtPopover` (a panel under the button it belongs to) with `NxtMenuItem`s, `NxtDialog` (a native `<dialog>`: middle or side), `NxtBottomSheet`
- Small controls: `NxtToggle` (only the switch; `NxtSwitch` is the row with a label), `NxtSegmented` (radio buttons, so the arrow keys work), `NxtToast` (one message with an optional action; `NxtToastHost` shows those of `ToastService`)
- Offers and adding to the Home Screen: `NxtOfferCard`, `NxtSteps` / `NxtStep`, `NxtInstallGuide` (where the button is in this browser), `NxtInstallFilm` (a recording that marks its steps)
- `NxtSettingsPage`: the same settings cards in every app (app sections → language → appearance → AI → install → feedback, with `ShowFeedback` → about)
- Feedback to the developer: `NxtFeedbackSection` (a settings card), or `NxtFeedback` with `OpenAsync(kind)` for an app with lines of its own. It sends to the Worker in [feedback-worker/](feedback-worker/README.md), keeps an unsent message on the device, and opens by itself on `settings?feedback=problem`. `nxt-error.js` is the bar after an unhandled error, with a link there
- AI: `GeminiClient` (structured JSON; tries the chosen model, then up to three chat models the key can reach, and reports it in `LastFallback`; failures are `GeminiApiException` with Google's own reason, shown in the user's language by `NxtText.AiError`); `GenerateImageAsync` draws a picture with an image-capable Gemini model the key can reach (`IsImageModel`, `RankImageModels`), returning bytes and type, with the same errors, `AiSettingsService` (the model saves as soon as it is picked), and the `AiChat` component
- `StoredLocale`: a switchable `INxtLocale` (kept in `nxt.language`) for apps without their own localization; call `InitializeAsync()` in the main layout
- `nxt.js` extras: `nxt.notify` (local notifications while the page is alive; no scheduling for a closed app), `nxt.download` (save text as a file, share sheet on iOS), `nxt.chime(pattern)` (`"tick"`, `"done"` or the default two-tone; audio unlocks on the first tap), `nxt.onVisible`
- `wwwroot/logos/`: the family logos (PNG, cut from `design/family-icons-source.webp`): NxtTask, Makdous, Syrian Radio, Courses, Carousel Engine, NxtShift. `tools/export-icons.sh <name> <dir>` writes an app's favicon, PWA and apple-touch icons

## Using it in an app
```html
<!-- index.html <head>, before the app's own css -->
<link rel="stylesheet" href="_content/Nxt.UI/nxt.css" />
<link rel="stylesheet" href="css/app.css" />
<script src="_content/Nxt.UI/nxt.js"></script>
<script src="_content/Nxt.UI/nxt-overlay.js"></script> <!-- NxtPopover, NxtDialog, NxtBottomSheet with Focus -->
<script src="_content/Nxt.UI/nxt-install.js"></script> <!-- NxtInstallGuide; in <head>, the browser may ask before the app starts -->
```
```csharp
builder.Services.AddSingleton<INxtLocale>(new FixedLocale(FixedLocale.Arabic)); // or an adapter
builder.Services.AddNxtUi(o => { o.App = NxtAppId.Radio; o.LogoUrl = "img/logo.png"; });
```
Put `<NxtToastHost />` and `<NxtVersionBanner />` in the main layout.

After an error the app can't recover from, at the start of `<body>` in place of the template's `#blazor-error-ui`:
```html
<script src="_content/Nxt.UI/nxt-error.js" data-settings="settings"></script>
```

## Tests
`dotnet test tests/Nxt.UI.Tests` and `node --test feedback-worker/index.test.mjs`.

## Making it look like the app
A component has no colours or sizes of its own: they are variables with a default at the end of `nxt.css` (`--nxt-nav-*`, `--nxt-profile-*`, `--nxt-menu-*`, `--nxt-sheet-*`, `--nxt-dialog-*`, `--nxt-offer-*`, `--nxt-install-*`, `--nxt-step-*`, `--nxt-segmented-*`, `--nxt-switch-*`, `--nxt-toast-*`, `--nxt-stat-*`, `--nxt-icon-button-*`). An app sets the ones it wants in its own css, for the whole app in `:root` or for one place in a class passed as `CssClass`:
```css
:root { --nxt-nav-h: 66px; --nxt-nav-mark: rgb(0 0 0 / .07); --nxt-segmented-radius: 12px; }
```
So change an app's look in the app, and how a component behaves here. `nxt.css` sets the dark colours with `:root[data-theme="dark"]`; a colour that is the same in both themes has to be set there too.

Components that need no `AddNxtUi`: everything about the frame except `NxtPopover` and `NxtBottomSheet`, the small controls except `NxtToastHost`, and `NxtOfferCard`. Matmoura uses only those.
