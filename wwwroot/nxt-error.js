// The bar Blazor shows after an error it can't recover from: load the app again, or report the problem. A classic script at the start
// of <body>, in place of the template's own #blazor-error-ui. Its data-settings is the address of the page with the feedback form;
// data-en, data-ar and data-de say something else than "Something went wrong."
(() => {
  const own = document.currentScript.dataset, settings = own.settings || "settings";
  const texts = {
    en: ["Something went wrong.", "Reload", "Report a problem", "Close"],
    ar: ["حدث خطأ غير متوقع.", "إعادة التحميل", "أبلغ عن مشكلة", "إغلاق"],
    de: ["Etwas ist schiefgelaufen.", "Neu laden", "Problem melden", "Schließen"]
  };
  const bar = document.createElement("div");
  bar.id = "blazor-error-ui"; // Blazor looks for these names: the id, reload and dismiss
  bar.className = "nxt-error";
  bar.setAttribute("role", "alert");
  bar.style.display = "none";
  document.body.prepend(bar);

  // Blazor only makes it visible, and gives its buttons their work the first time. So they are made now, and get their words then.
  const [message, reload, report, dismiss] = ["span", "button", "a", "button"].map(tag => bar.appendChild(document.createElement(tag)));
  reload.className = "reload";
  dismiss.className = "dismiss";
  report.target = "_top"; // a real load of the page: Blazor leaves links with a target alone, and it may no longer work
  new MutationObserver(() => {
    if (bar.style.display === "none") return;
    const lang = document.documentElement.lang.slice(0, 2), known = texts[lang] ? lang : "en", words = [own[known] || texts[known][0], ...texts[known].slice(1)];
    bar.lang = known;
    bar.dir = lang === "ar" ? "rtl" : "ltr";
    [message, reload, report, dismiss].forEach((part, i) => { if (part.textContent !== words[i]) part.textContent = words[i]; });
    report.href = `${settings}?feedback=problem&from=${encodeURIComponent(location.pathname)}`;
  }).observe(bar, { attributes: true, attributeFilter: ["style"] });
})();
