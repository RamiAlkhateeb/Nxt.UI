// What NxtPopover, NxtDialog and the Focus of NxtBottomSheet need from the browser. A classic script, loaded in <head>. It stands
// on its own, so an app that keeps its own theme code can load it without nxt.js.
window.nxtOverlay = {
  /**
   * Puts the panel under the button it belongs to: centred on it as far as the screen allows, and above it when there is no room
   * between the button and the tab bar.
   */
  openPopover(panel, anchorId) {
    const anchor = document.getElementById(anchorId);
    if (!panel) return;
    if (anchor) {
      const seen = anchor.getBoundingClientRect(), gap = 8, edge = 14;
      // The button's own size: under the finger it may be drawn a little smaller, and the panel would sit closer.
      const middle = seen.left + seen.width / 2, half = (anchor.offsetHeight || seen.height) / 2;
      const under = seen.top + seen.height / 2 + half, over = under - 2 * half;
      const w = panel.offsetWidth, h = panel.offsetHeight;
      const bar = document.querySelector(".nxt-nav")?.getBoundingClientRect();
      // As a column at the side it takes no room at the bottom.
      const floor = (bar && bar.height < window.innerHeight / 2 ? bar.top : window.innerHeight) - gap;
      const left = Math.max(edge, Math.min(middle - w / 2, document.documentElement.clientWidth - w - edge));
      const above = under + gap + h > floor && over - gap - h > edge;
      const top = above ? over - gap - h : Math.max(edge, Math.min(under + gap, floor - h));
      // right, not inset-inline-end: in Arabic that is the left edge, and would undo it.
      Object.assign(panel.style, { left: `${left}px`, top: `${top}px`, right: "auto", transformOrigin: `${middle - left}px ${above ? "100%" : "0"}` });
    }
    panel.classList.add("is-placed");
    panel.focus({ preventScroll: true });
  },

  /** The focus goes back to the button. */
  closedPopover(anchorId) {
    document.getElementById(anchorId)?.focus({ preventScroll: true });
  },

  /** A tap outside closes it, like Escape and Android's Back do, unless it stays until one of its own buttons is used. */
  openDialog(dialog, field, stays) {
    if (stays) dialog.addEventListener("cancel", e => e.preventDefault());
    else dialog.addEventListener("click", e => {
      if (e.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
    });
    dialog.showModal();
    const input = field && document.getElementById(field);
    input?.focus();
    input?.select?.();
  },

  closeDialog(dialog) {
    dialog.close();
  },

  /** Focuses what the selector finds inside the element, or the element itself. */
  focusIn(element, selector) {
    this.opener = document.activeElement;
    ((selector && element?.querySelector(selector)) || element)?.focus();
  },

  /** Once that element is gone, the focus returns to what had it before, unless something else has taken it. */
  focusBack() {
    const opener = this.opener;
    this.opener = null;
    setTimeout(() => {
      if (opener?.isConnected && opener !== document.body && (!document.activeElement || document.activeElement === document.body)) opener.focus({ preventScroll: true });
    });
  },

  /** What a report of a problem says about the device: "iPhone · Safari 27", the window's size, and whether there is a connection. */
  surroundings() {
    const ua = navigator.userAgent, find = rules => rules.find(([rule]) => rule.test(ua));
    const touchMac = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1; // an iPad says it is a Mac
    const device = touchMac ? "iPad" : find([[/iPhone/, "iPhone"], [/iPad/, "iPad"], [/Android/, "Android"], [/Windows/, "Windows"], [/Macintosh/, "Mac"], [/CrOS/, "ChromeOS"], [/Linux/, "Linux"]])?.[1];
    const browser = find([[/Edg\w*\/(\d+)/, "Edge"], [/OPR\/(\d+)/, "Opera"], [/SamsungBrowser\/(\d+)/, "Samsung Internet"], [/(?:Firefox|FxiOS)\/(\d+)/, "Firefox"], [/(?:Chrome|CriOS)\/(\d+)/, "Chrome"], [/Version\/(\d+).*Safari/, "Safari"]]);
    const installed = navigator.standalone || matchMedia("(display-mode: standalone)").matches;
    return {
      device: [device, browser && `${browser[1]} ${ua.match(browser[0])[1]}`, installed && "installed"].filter(Boolean).join(" · "),
      screen: `${innerWidth} × ${innerHeight}`,
      online: navigator.onLine
    };
  }
};
