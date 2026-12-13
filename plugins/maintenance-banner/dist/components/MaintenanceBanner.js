import { h } from "preact";

const styles = `
.tdoc-maintenance-banner{box-sizing:border-box;width:100%;display:flex;align-items:flex-start;gap:14px;padding:13px 18px;margin:0 0 16px;border:1px solid var(--secondary);border-left:4px solid var(--secondary);border-radius:8px;background:var(--highlight);color:var(--dark);font-size:.95rem;line-height:1.45}
.tdoc-maintenance-banner__icon{flex:none;font-size:1.25rem;line-height:1.3}
.tdoc-maintenance-banner__content{flex:1;min-width:0}
.tdoc-maintenance-banner__title{font-weight:700;margin:0 0 3px}
.tdoc-maintenance-banner__message{margin:0 0 5px}
.tdoc-maintenance-banner__time{font-size:.88em;color:var(--darkgray);margin:0}
.tdoc-maintenance-banner__close{flex:none;border:0;background:transparent;color:var(--darkgray);font:inherit;font-size:1.35rem;line-height:1;cursor:pointer;padding:2px 5px;border-radius:4px}
.tdoc-maintenance-banner__close:hover{background:var(--lightgray);color:var(--dark)}
.tdoc-maintenance-banner[hidden]{display:none}
@media(max-width:800px){.tdoc-maintenance-banner{gap:9px;padding:11px 12px;margin-bottom:12px;font-size:.9rem}.tdoc-maintenance-banner__time{font-size:.82em}}
`;

function formatDate(value, timeZone) {
  const date = new Date(value);
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export default function MaintenanceBanner(options = {}) {
  const Banner = () => {
    if (options.enabled !== true) return null;

    const start = Date.parse(options.start ?? "");
    const end = Date.parse(options.end ?? "");
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || Date.now() >= end) {
      return null;
    }

    const timeZone = options.timeZone || "Europe/Moscow";
    let schedule;
    try {
      schedule = `С ${formatDate(options.start, timeZone)} до ${formatDate(options.end, timeZone)} (${timeZone})`;
    } catch {
      schedule = `С ${options.start} до ${options.end}`;
    }

    const script = `
(function () {
  var key = "tdoc-maintenance-banner-dismissed";
  function setupMaintenanceBanner() {
    var banner = document.querySelector("[data-tdoc-maintenance-banner]");
    if (!banner) return;
    var end = Number(banner.getAttribute("data-end"));
    if (!Number.isFinite(end) || Date.now() >= end) {
      banner.hidden = true;
      return;
    }
    try {
      if (sessionStorage.getItem(key) === "1") {
        banner.hidden = true;
        return;
      }
    } catch (_) {}
    var close = banner.querySelector("[data-tdoc-maintenance-close]");
    if (close && !close.dataset.bound) {
      close.dataset.bound = "1";
      close.addEventListener("click", function () {
        banner.hidden = true;
        try { sessionStorage.setItem(key, "1"); } catch (_) {}
      });
    }
    if (!banner.dataset.expiryBound) {
      banner.dataset.expiryBound = "1";
      window.setTimeout(function () { banner.hidden = true; }, Math.max(0, end - Date.now()));
    }
  }
  setupMaintenanceBanner();
  document.addEventListener("nav", setupMaintenanceBanner);
})();
`;

    return h("aside", {
      class: "tdoc-maintenance-banner",
      role: "status",
      "aria-live": "polite",
      "data-tdoc-maintenance-banner": "",
      "data-end": String(end),
    },
      h("style", { dangerouslySetInnerHTML: { __html: styles } }),
      h("span", { class: "tdoc-maintenance-banner__icon", "aria-hidden": "true" }, "⚠"),
      h("div", { class: "tdoc-maintenance-banner__content" },
        h("p", { class: "tdoc-maintenance-banner__title" }, options.title || "Плановые сервисные работы"),
        h("p", { class: "tdoc-maintenance-banner__message" }, options.message || ""),
        h("p", { class: "tdoc-maintenance-banner__time" }, schedule),
      ),
      h("button", {
        type: "button",
        class: "tdoc-maintenance-banner__close",
        "data-tdoc-maintenance-close": "",
        "aria-label": "Закрыть уведомление",
        title: "Закрыть",
      }, "×"),
      h("script", { dangerouslySetInnerHTML: { __html: script } }),
    );
  };
  return Banner;
}
