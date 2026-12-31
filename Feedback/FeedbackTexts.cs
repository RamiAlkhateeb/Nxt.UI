namespace Nxt.UI;

/// <summary>Every word of the feedback section and its form. The same in every app.</summary>
public sealed record FeedbackTexts
{
    public required string Title { get; init; }
    public required string Description { get; init; }
    public required string Report { get; init; }
    public required string ReportHint { get; init; }
    public required string Suggest { get; init; }
    public required string SuggestHint { get; init; }
    public required string FormTitle { get; init; }
    /// <summary>In the order of <see cref="FeedbackKind"/>, like the two after it.</summary>
    public required string[] Kinds { get; init; }
    public required string[] Questions { get; init; }
    public required string[] Hints { get; init; }
    public required string Email { get; init; }
    public required string EmailNote { get; init; }
    public required string Include { get; init; }
    public required string ShowDetails { get; init; }
    public required string DetailApp { get; init; }
    public required string DetailVersion { get; init; }
    public required string DetailPage { get; init; }
    public required string DetailDevice { get; init; }
    public required string DetailScreen { get; init; }
    public required string DetailLanguage { get; init; }
    public required string Send { get; init; }
    public required string Sending { get; init; }
    public required string Close { get; init; }
    public required string Failed { get; init; }
    public required string Offline { get; init; }
    public required string TooMany { get; init; }
    public required string BadEmail { get; init; }
    public required string Sent { get; init; }
    public required string SentWithEmail { get; init; }
    public required string SentWithout { get; init; }
    /// <summary>{0} is the number.</summary>
    public required string Number { get; init; }

    public static FeedbackTexts For(string? language) => language switch { "ar" => Arabic, "de" => German, _ => English };

    public static readonly FeedbackTexts English = new()
    {
        Title = "Feedback",
        Description = "Your message goes straight to the developer.",
        Report = "Report a problem",
        ReportHint = "Something is broken or looks wrong",
        Suggest = "Share an idea",
        SuggestHint = "What would make the app better",
        FormTitle = "Send feedback",
        Kinds = ["Problem", "Idea", "Other"],
        Questions = ["What went wrong?", "What would you like to see?", "What would you like to say?"],
        Hints = ["What did you do, and what happened instead?", "For example: I wish I could…", "Write your message"],
        Email = "Your email",
        EmailNote = "(optional, only for a reply)",
        Include = "Include app details with the report",
        ShowDetails = "See what is included",
        DetailApp = "App",
        DetailVersion = "Version",
        DetailPage = "Page",
        DetailDevice = "Device",
        DetailScreen = "Screen",
        DetailLanguage = "Language",
        Send = "Send",
        Sending = "Sending…",
        Close = "Close",
        Failed = "It could not be sent. Your message is saved here, so you can try again.",
        Offline = "You are offline. Your message is saved here until you are back.",
        TooMany = "Too many messages were sent just now. Yours is saved here, so please try again later.",
        BadEmail = "Check the email address.",
        Sent = "Sent. Thank you!",
        SentWithEmail = "You will get a reply by email if one is needed.",
        SentWithout = "Your message was delivered.",
        Number = "Message number: {0}"
    };

    public static readonly FeedbackTexts Arabic = new()
    {
        Title = "رأيك يهمنا",
        Description = "تصل رسالتك إلى المطوّر مباشرة.",
        Report = "أبلغ عن مشكلة",
        ReportHint = "شيء لا يعمل أو لا يظهر كما يجب",
        Suggest = "شارك فكرة",
        SuggestHint = "ما الذي يجعل التطبيق أفضل",
        FormTitle = "أرسل رأيك",
        Kinds = ["مشكلة", "فكرة", "غير ذلك"],
        Questions = ["ما المشكلة؟", "ماذا تحب أن ترى؟", "ماذا تريد أن تقول؟"],
        Hints = ["ماذا فعلت، وماذا حدث؟", "مثلًا: أتمنى لو أستطيع…", "اكتب رسالتك"],
        Email = "بريدك الإلكتروني",
        EmailNote = "(اختياري، للرد عليك فقط)",
        Include = "أرفق معلومات التطبيق مع البلاغ",
        ShowDetails = "اعرض ما سيُرفق",
        DetailApp = "التطبيق",
        DetailVersion = "الإصدار",
        DetailPage = "الصفحة",
        DetailDevice = "الجهاز",
        DetailScreen = "الشاشة",
        DetailLanguage = "اللغة",
        Send = "إرسال",
        Sending = "جارٍ الإرسال…",
        Close = "إغلاق",
        Failed = "تعذّر الإرسال. رسالتك محفوظة هنا، ويمكنك المحاولة مرة أخرى.",
        Offline = "لا يوجد اتصال. رسالتك محفوظة هنا إلى أن يعود.",
        TooMany = "أُرسلت رسائل كثيرة قبل قليل. رسالتك محفوظة هنا، حاول مرة أخرى لاحقًا.",
        BadEmail = "تحقّق من البريد الإلكتروني.",
        Sent = "وصلت رسالتك. شكرًا لك!",
        SentWithEmail = "سنرد عليك بالبريد إذا لزم الأمر.",
        SentWithout = "وصلت رسالتك إلى المطوّر.",
        Number = "رقم الرسالة: {0}"
    };

    public static readonly FeedbackTexts German = new()
    {
        Title = "Feedback",
        Description = "Deine Nachricht geht direkt an den Entwickler.",
        Report = "Problem melden",
        ReportHint = "Etwas geht nicht oder sieht falsch aus",
        Suggest = "Idee teilen",
        SuggestHint = "Was die App besser machen würde",
        FormTitle = "Feedback senden",
        Kinds = ["Problem", "Idee", "Anderes"],
        Questions = ["Was ist schiefgelaufen?", "Was wünschst du dir?", "Was möchtest du sagen?"],
        Hints = ["Was hast du gemacht, und was ist passiert?", "Zum Beispiel: Ich würde gern…", "Schreib deine Nachricht"],
        Email = "Deine E-Mail",
        EmailNote = "(freiwillig, nur für eine Antwort)",
        Include = "App-Angaben mitsenden",
        ShowDetails = "Zeigen, was mitgesendet wird",
        DetailApp = "App",
        DetailVersion = "Version",
        DetailPage = "Seite",
        DetailDevice = "Gerät",
        DetailScreen = "Bildschirm",
        DetailLanguage = "Sprache",
        Send = "Senden",
        Sending = "Wird gesendet…",
        Close = "Schließen",
        Failed = "Das Senden hat nicht geklappt. Deine Nachricht ist hier gespeichert, versuch es noch einmal.",
        Offline = "Du bist offline. Deine Nachricht bleibt hier gespeichert, bis du wieder verbunden bist.",
        TooMany = "Gerade wurden zu viele Nachrichten gesendet. Deine ist hier gespeichert, versuch es später noch einmal.",
        BadEmail = "Prüf die E-Mail-Adresse.",
        Sent = "Gesendet. Danke!",
        SentWithEmail = "Du bekommst eine Antwort per E-Mail, wenn eine nötig ist.",
        SentWithout = "Deine Nachricht ist angekommen.",
        Number = "Nummer der Nachricht: {0}"
    };
}
