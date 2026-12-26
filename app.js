(() => {
  const QUESTIONS = Array.isArray(window.ELMDOZE_QUESTIONS) ? window.ELMDOZE_QUESTIONS : [];
  if (!QUESTIONS.length) return;

  const params = new URLSearchParams(window.location.search);

  const el = {
    dateline: document.getElementById("dateline"),
    question: document.getElementById("question"),
    heroCopy: document.querySelector(".hero-copy"),
    nowTag: document.getElementById("now-tag"),
    openArchive: document.getElementById("open-archive"),
    backToday: document.getElementById("back-today"),
    dialog: document.getElementById("archive"),
    closeArchive: document.getElementById("close-archive"),
    list: document.getElementById("archive-list"),
    themeMeta: document.querySelector('meta[name="theme-color"]'),
    icon: document.querySelector('link[rel="icon"]'),
  };

  const pad2 = (n) => String(n).padStart(2, "0");

  function parseLocalDate(iso) {
    const parts = String(iso || "").split("-").map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return new Date(2026, 11, 20);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function addDays(date, days) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
  }

  function daySerial(date) {
    return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  }

  const startDate = parseLocalDate(window.ELMDOZE_START_DATE);

  // ?at=2026-07-15T20:30 freezes the clock for previewing seasonal and daypart themes.
  function parseAtParam() {
    const raw = params.get("at");
    if (!raw) return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?$/.exec(raw);
    if (!match) return null;
    const date = new Date(
      Number(match[1]),
      Number(match[2]) - 1,
      Number(match[3]),
      match[4] ? Number(match[4]) : 12,
      match[5] ? Number(match[5]) : 0
    );
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const frozenNow = parseAtParam();

  function now() {
    return frozenNow ? new Date(frozenNow) : new Date();
  }

  function dayNumberFromDate(date) {
    return Math.max(daySerial(date) - daySerial(startDate) + 1, 1);
  }

  // ?day=12 previews a specific entry without touching the system clock.
  function dayNumberForPreview() {
    const raw = params.get("day");
    if (!raw) return null;
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed) || parsed < 1) return null;
    return parsed;
  }

  const previewDay = dayNumberForPreview();
  let todayNumber = previewDay ?? dayNumberFromDate(now());

  function todayIndex() {
    return (todayNumber - 1) % QUESTIONS.length;
  }

  // null means "today"; an integer pins a past entry from the archive.
  let viewingIndex = null;

  /* Time and season theming */

  const SEASON_LABEL = { spring: "春", summer: "夏", autumn: "秋", winter: "冬" };
  const DAYPART_LABEL = { dawn: "清晨", day: "白日", dusk: "黄昏", night: "夜晚" };
  const DAYPART_HOURS = {
    spring: { dawn: 5, day: 8, dusk: 18, night: 20 },
    summer: { dawn: 4, day: 8, dusk: 19, night: 21 },
    autumn: { dawn: 5, day: 8, dusk: 18, night: 20 },
    winter: { dawn: 6, day: 8, dusk: 17, night: 19 },
  };

  function seasonOf(date) {
    const month = date.getMonth();
    if (month >= 2 && month <= 4) return "spring";
    if (month >= 5 && month <= 7) return "summer";
    if (month >= 8 && month <= 10) return "autumn";
    return "winter";
  }

  function daypartOf(date, season) {
    const hours = date.getHours() + date.getMinutes() / 60;
    const bounds = DAYPART_HOURS[season];
    if (hours >= bounds.dawn && hours < bounds.day) return "dawn";
    if (hours >= bounds.day && hours < bounds.dusk) return "day";
    if (hours >= bounds.dusk && hours < bounds.night) return "dusk";
    return "night";
  }

  function updateFavicon(accent, accentInk) {
    if (!el.icon || !accent || !accentInk) return;
    const svg = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">',
      `<rect width="32" height="32" rx="8" fill="${accent}"/>`,
      `<path d="M11.2 21.8C7.6 18.1 7.6 12.2 11.2 8c3.6 4.2 3.6 10.1 0 13.8Z" fill="${accentInk}"/>`,
      `<path d="M19 11.8h4.6l-4.6 4.2h4.6" fill="none" stroke="${accentInk}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
      "</svg>",
    ].join("");
    el.icon.setAttribute("href", `data:image/svg+xml,${encodeURIComponent(svg)}`);
  }

  function applyTheme(date) {
    const season = seasonOf(date);
    const daypart = daypartOf(date, season);
    const root = document.documentElement;

    root.dataset.season = season;
    root.dataset.time = daypart;

    if (el.nowTag) {
      el.nowTag.textContent = `${SEASON_LABEL[season]} · ${DAYPART_LABEL[daypart]}`;
    }

    const styles = getComputedStyle(root);
    const bgTop = styles.getPropertyValue("--bg-top").trim();
    const accent = styles.getPropertyValue("--accent").trim();
    const accentInk = styles.getPropertyValue("--accent-ink").trim();

    if (el.themeMeta && bgTop) el.themeMeta.setAttribute("content", bgTop);
    updateFavicon(accent, accentInk);
  }

  /* Copy and dates */

  const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

  function formatDateLine(date) {
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 · 星期${WEEKDAYS[date.getDay()]}`;
  }

  function formatShortDate(date) {
    return `${pad2(date.getMonth() + 1)}.${pad2(date.getDate())}`;
  }

  function dateForIndex(index) {
    return addDays(startDate, index);
  }

  function currentIndex() {
    return viewingIndex === null ? todayIndex() : viewingIndex;
  }

  function currentDate() {
    if (viewingIndex !== null) return dateForIndex(viewingIndex);
    if (previewDay !== null) return dateForIndex(todayNumber - 1);
    return startOfDay(now());
  }

  function cleanText(text) {
    return text.replaceAll("|", "");
  }

  // Convert "|" break hints into <wbr> without treating copy as HTML.
  function renderTextWithBreaks(target, text) {
    target.replaceChildren();
    text.split("|").forEach((part, i) => {
      if (i > 0) target.appendChild(document.createElement("wbr"));
      target.appendChild(document.createTextNode(part));
    });
  }

  function replaySwitchAnimation() {
    el.heroCopy.classList.remove("is-switching");
    void el.heroCopy.offsetWidth;
    el.heroCopy.classList.add("is-switching");
  }

  function renderToday({ animate = false } = {}) {
    el.dateline.textContent = formatDateLine(currentDate());
    renderTextWithBreaks(el.question, QUESTIONS[currentIndex()]);
    el.backToday.hidden = viewingIndex === null;

    if (animate) replaySwitchAnimation();
  }

  function renderArchive() {
    const visibleCount = Math.min(todayNumber, QUESTIONS.length);
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < visibleCount; i += 1) {
      const text = cleanText(QUESTIONS[i]);
      const isToday = i === todayIndex();

      const li = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "archive-item";

      if (i === currentIndex()) button.setAttribute("aria-current", "true");

      const dateLabel = document.createElement("span");
      dateLabel.className = "item-num";
      dateLabel.textContent = formatShortDate(dateForIndex(i));

      if (isToday) {
        const dot = document.createElement("i");
        dot.className = "now-dot";
        dot.setAttribute("aria-hidden", "true");
        dateLabel.appendChild(dot);
        button.setAttribute("aria-label", `今日，${formatShortDate(dateForIndex(i))}：${text}`);
      }

      const label = document.createElement("span");
      label.className = "item-text";
      label.textContent = text;

      button.append(dateLabel, label);
      button.addEventListener("click", () => {
        viewingIndex = isToday ? null : i;
        renderToday({ animate: true });
        el.dialog.close();
      });

      li.appendChild(button);
      fragment.appendChild(li);
    }

    el.list.replaceChildren(fragment);
  }

  el.openArchive.addEventListener("click", () => {
    renderArchive();
    if (typeof el.dialog.showModal === "function") {
      el.dialog.showModal();
    } else {
      el.dialog.setAttribute("open", "");
    }
  });

  el.closeArchive.addEventListener("click", () => el.dialog.close());

  // Clicking the dimmed backdrop closes the panel.
  el.dialog.addEventListener("click", (event) => {
    if (event.target === el.dialog) el.dialog.close();
  });

  el.backToday.addEventListener("click", () => {
    if (viewingIndex === null) return;
    viewingIndex = null;
    renderToday({ animate: true });
  });

  applyTheme(now());
  renderToday();

  // Keep the theme (and, if left open overnight, the today entry) in step with the clock.
  if (!frozenNow) {
    window.setInterval(() => {
      const current = now();
      applyTheme(current);

      if (previewDay === null) {
        const nextNumber = dayNumberFromDate(current);
        if (nextNumber !== todayNumber) {
          todayNumber = nextNumber;
          if (viewingIndex === null) renderToday({ animate: true });
        }
      }
    }, 60000);
  }
})();
