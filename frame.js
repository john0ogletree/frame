// Frame — write a text update and keep it inside the 4:5 feed safe zone
// of a 9:16 story frame. Draws on a canvas in this browser and downloads PNGs.
// No network, no cookies, no tracking. The draft stays in this browser only.
(() => {
  "use strict";

  const STORY_W = 1080;
  const STORY_H = 1920;
  const SAFE_H = (STORY_W * 5) / 4;
  const SAFE_TOP = (STORY_H - SAFE_H) / 2;
  const SAFE_BOTTOM = SAFE_TOP + SAFE_H;
  const PAD_X = 88;
  const PAD_Y = 92;
  const FOOTER_MAX = 60;
  const STORAGE_KEY = "frame-draft-v1";
  const LINE_HEIGHT = 1.16;
  const MIN_SIZE = 1;
  const MAX_SIZE = 150;
  // Text under this size on the 1080-wide canvas shows under 12 px on a
  // 390 px wide phone, so it is hard to read in the image.
  const READABLE_SIZE = 34;

  const THEMES = {
    night: { name: "Night", bg: "#0b0d0c", ink: "#f0f3ee", accent: "#a4c639" },
    paper: { name: "Paper", bg: "#f3f6f0", ink: "#141a16", accent: "#2c6b4f" },
    moss: { name: "Moss", bg: "#2c6b4f", ink: "#f7faf3", accent: "#cfe98a" },
    sun: { name: "Sun", bg: "#f7d774", ink: "#1f1600", accent: "#7a2a09" },
    plum: { name: "Plum", bg: "#2a1d3d", ink: "#f6f0ff", accent: "#f2ab6d" },
    remembrance: { name: "Remembrance", bg: "#1b1d2a", ink: "#f3f1ec", accent: "#e6c07b" }
  };

  const FONTS = {
    sans: 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    serif: 'Georgia, "Times New Roman", Times, serif',
    mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
  };

  const PLATFORMS = {
    none: "None",
    instagram: "Instagram",
    tiktok: "TikTok",
    x: "X",
    threads: "Threads",
    facebook: "Facebook",
    bluesky: "Bluesky",
    github: "GitHub",
    twitch: "Twitch",
    youtube: "YouTube",
    snapchat: "Snapchat",
    linkedin: "LinkedIn",
    website: "Website"
  };

  // Keep the order of the earlier icons so saved drafts draw the same way.
  const PLATFORM_ORDER = ["instagram", "tiktok", "x", "threads", "facebook", "bluesky", "github", "twitch", "youtube", "snapchat", "linkedin", "website"];

  // These fields are the draft. The guide setting is not kept.
  const state = {
    text: "",
    footer: "",
    platforms: [],
    theme: "night",
    font: "sans",
    bold: true,
    align: "center"
  };
  let showGuide = true;
  // The fitted text size of the last draw, so the editor can warn when the
  // text is very small in the image.
  let fitSize = null;

  const canvas = document.getElementById("preview");
  const ctx = canvas.getContext("2d");
  const editorEl = document.querySelector(".editor");
  const updateText = document.getElementById("updateText");
  const footerInput = document.getElementById("footerText");
  const countEl = document.getElementById("count");
  const smallNote = document.getElementById("smallNote");
  const themeName = document.getElementById("themeName");
  const guideToggle = document.getElementById("guideToggle");
  const guideEl = document.getElementById("guide");
  const storyBtn = document.getElementById("downloadStory");
  const feedBtn = document.getElementById("downloadFeed");
  const statusEl = document.getElementById("status");
  const platformName = document.getElementById("platformName");
  const platformsEl = document.getElementById("platforms");

  // Each platform button holds the vector path that the canvas draws.
  const ICONS = {};
  for (const btn of platformsEl.querySelectorAll("button[data-value]")) {
    const path = btn.querySelector("path");
    if (path) ICONS[btn.dataset.value] = new Path2D(path.getAttribute("d"));
  }

  // Restore a local draft when it is valid.
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && typeof saved === "object") {
      if (typeof saved.text === "string") state.text = saved.text;
      if (typeof saved.footer === "string") state.footer = saved.footer.slice(0, FOOTER_MAX);
      if (THEMES[saved.theme]) state.theme = saved.theme;
      if (FONTS[saved.font]) state.font = saved.font;
      if (Array.isArray(saved.platforms)) state.platforms = PLATFORM_ORDER.filter((key) => saved.platforms.includes(key));
      else if (typeof saved.platform === "string" && PLATFORM_ORDER.includes(saved.platform)) state.platforms = [saved.platform];
      if (typeof saved.bold === "boolean") state.bold = saved.bold;
      if (saved.align === "left" || saved.align === "center") state.align = saved.align;
    }
  } catch (err) {
    // Storage can be off. The tool still works without it.
  }

  function saveDraft() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      // Storage can be off. The tool still works without it.
    }
  }

  function fontString(weight, size, stack) {
    return weight + " " + size + "px " + stack;
  }

  // Split text into lines that fit maxWidth. Keep line breaks and split a
  // single word when it is wider than the full line.
  function wrapText(g, text, maxWidth) {
    const lines = [];
    const paragraphs = text.replace(/\r\n?/g, "\n").split("\n");
    for (const raw of paragraphs) {
      const para = raw.trim();
      if (!para) {
        lines.push("");
        continue;
      }
      let line = "";
      for (const word of para.split(/\s+/)) {
        const test = line ? line + " " + word : word;
        if (g.measureText(test).width <= maxWidth) {
          line = test;
          continue;
        }
        if (line) {
          lines.push(line);
          line = "";
        }
        if (g.measureText(word).width > maxWidth) {
          let chunk = "";
          for (const ch of Array.from(word)) {
            const next = chunk + ch;
            if (chunk && g.measureText(next).width > maxWidth) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk = next;
            }
          }
          line = chunk;
        } else {
          line = word;
        }
      }
      lines.push(line);
    }
    while (lines.length && lines[0] === "") lines.shift();
    while (lines.length && lines[lines.length - 1] === "") lines.pop();
    return lines.length ? lines : [""];
  }

  // Pick the largest font size where all the text fits the box. The text has
  // no character limit, so the size shrinks from MAX_SIZE down to 1 px to fit
  // every line. Very many line breaks can need less than 1 px; the line height
  // then scales down below 1 px and every line is still kept inside the box.
  function fitText(g, text, stack, weight, maxWidth, maxHeight) {
    function layout(size) {
      g.font = fontString(weight, size, stack);
      const lines = wrapText(g, text, maxWidth);
      const lineHeight = size * LINE_HEIGHT;
      return { size, lines, lineHeight, height: lines.length * lineHeight };
    }

    let low = MIN_SIZE;
    let high = MAX_SIZE;
    let best = null;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const attempt = layout(mid);
      if (attempt.height <= maxHeight) {
        best = attempt;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    if (best) return best;

    const base = layout(MIN_SIZE);
    const lineHeight = maxHeight / Math.max(1, base.lines.length);
    const size = Math.min(MIN_SIZE, lineHeight / LINE_HEIGHT);
    return { size, lines: base.lines, lineHeight, height: lineHeight * base.lines.length };
  }

  function drawIcon(g, key, x, y, size) {
    const path = ICONS[key];
    if (!path) return;
    g.save();
    g.translate(x, y - size / 2);
    g.scale(size / 24, size / 24);
    g.fill(path);
    g.restore();
  }

  function activePlatforms() {
    return PLATFORM_ORDER.filter((key) => state.platforms.includes(key) && ICONS[key]);
  }

  function drawFooter(g, text, theme, stack) {
    const maxWidth = STORY_W - PAD_X * 2;
    const icons = activePlatforms();
    let size = 38;
    function measure(s) {
      g.font = fontString(700, s, stack);
      const iconSize = icons.length ? Math.round(s * 0.9) : 0;
      const iconGap = icons.length > 1 ? Math.round(s * 0.22) : 0;
      const iconTotal = icons.length ? icons.length * iconSize + (icons.length - 1) * iconGap : 0;
      const textGap = icons.length && text ? Math.round(s * 0.3) : 0;
      const textWidth = text ? g.measureText(text).width : 0;
      return { iconSize, iconGap, iconTotal, textGap, textWidth, total: iconTotal + textGap + textWidth };
    }
    let m = measure(size);
    while (size > 22 && m.total > maxWidth) {
      size -= 2;
      m = measure(size);
    }
    // The text is squeezed to the space left after the icons, so use that
    // width to place the row. With many icons and a long footer, the row
    // then stays inside the side padding.
    const textLimit = Math.max(0, maxWidth - m.iconTotal - m.textGap);
    const drawnWidth = m.iconTotal + (text ? m.textGap + Math.min(m.textWidth, textLimit) : 0);
    const startX = state.align === "center" ? (STORY_W - drawnWidth) / 2 : PAD_X;
    const y = SAFE_BOTTOM - PAD_Y - 22;
    g.fillStyle = theme.accent;
    g.textBaseline = "middle";
    let x = startX;
    for (let i = 0; i < icons.length; i += 1) {
      drawIcon(g, icons[i], x, y, m.iconSize);
      x += m.iconSize;
      if (i < icons.length - 1) x += m.iconGap;
    }
    if (icons.length && text) x += m.textGap;
    if (text) {
      g.textAlign = "left";
      // maxWidth keeps the line inside the padding on any device font.
      g.fillText(text, x, y, textLimit);
    }
  }

  function drawScene(g) {
    const theme = THEMES[state.theme];
    const stack = FONTS[state.font];
    const text = state.text.replace(/\r\n?/g, "\n");
    const footer = state.footer.replace(/\s+/g, " ").trim();
    const hasFooter = Boolean(footer || activePlatforms().length);
    const hasText = text.trim().length > 0;

    g.save();
    g.fillStyle = theme.bg;
    g.fillRect(0, 0, STORY_W, STORY_H);

    const footerSpace = hasFooter ? 92 : 0;
    const areaTop = SAFE_TOP + PAD_Y;
    const areaBottom = SAFE_BOTTOM - PAD_Y - footerSpace;

    if (hasText) {
      const weight = state.bold ? 800 : 400;
      const fit = fitText(g, text, stack, weight, STORY_W - PAD_X * 2, areaBottom - areaTop);
      fitSize = fit.size;
      g.fillStyle = theme.ink;
      g.textAlign = state.align === "center" ? "center" : "left";
      g.textBaseline = "middle";
      g.font = fontString(weight, fit.size, stack);
      const blockHeight = fit.lines.length * fit.lineHeight;
      const firstCenter = (areaTop + areaBottom) / 2 - blockHeight / 2 + fit.lineHeight / 2;
      const x = state.align === "center" ? STORY_W / 2 : PAD_X;
      for (let i = 0; i < fit.lines.length; i += 1) {
        if (fit.lines[i]) g.fillText(fit.lines[i], x, firstCenter + i * fit.lineHeight);
      }
    } else {
      fitSize = null;
      g.fillStyle = theme.ink;
      g.globalAlpha = 0.46;
      g.textAlign = "center";
      g.textBaseline = "middle";
      const middle = (areaTop + areaBottom) / 2;
      g.font = fontString(700, 62, FONTS.sans);
      g.fillText("Write an update", STORY_W / 2, middle - 44);
      g.font = fontString(500, 40, FONTS.sans);
      g.fillText("to see it in the 4:5 zone.", STORY_W / 2, middle + 30);
      g.globalAlpha = 1;
    }

    if (hasFooter) drawFooter(g, footer, theme, stack);
    g.restore();
  }

  function syncControls() {
    for (const btn of editorEl.querySelectorAll("button[data-set]")) {
      if (btn.dataset.set === "platform") {
        const value = btn.dataset.value;
        const on = value === "none" ? state.platforms.length === 0 : state.platforms.includes(value);
        btn.setAttribute("aria-pressed", String(on));
      } else {
        btn.setAttribute("aria-pressed", String(String(state[btn.dataset.set]) === btn.dataset.value));
      }
    }
    themeName.textContent = THEMES[state.theme].name;
    platformName.textContent = state.platforms.length === 0 ? PLATFORMS.none
      : state.platforms.length <= 2 ? state.platforms.map((key) => PLATFORMS[key]).join(", ")
      : state.platforms.length + " icons";
    guideToggle.checked = showGuide;
    guideEl.hidden = !showGuide;

    const hasText = state.text.trim().length > 0;
    storyBtn.disabled = !hasText;
    feedBtn.disabled = !hasText;
    const chars = state.text.length;
    countEl.textContent = chars + (chars === 1 ? " character" : " characters");
    smallNote.hidden = !(fitSize !== null && fitSize < READABLE_SIZE);
  }

  function refresh() {
    drawScene(ctx);
    syncControls();
    saveDraft();
    statusEl.textContent = "";
  }

  function fileStamp() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "-" + pad(d.getHours()) + pad(d.getMinutes());
  }

  function download(kind) {
    if (!state.text.trim()) return;
    // The preview canvas is the 9:16 export. The 4:5 export is its crop.
    let source = canvas;
    if (kind === "feed") {
      source = document.createElement("canvas");
      source.width = STORY_W;
      source.height = SAFE_H;
      source.getContext("2d").drawImage(canvas, 0, SAFE_TOP, STORY_W, SAFE_H, 0, 0, STORY_W, SAFE_H);
    }
    const name = "frame-" + (kind === "story" ? "9x16" : "4x5") + "-" + fileStamp() + ".png";
    // A data URL keeps the download inside the click, so browsers do not
    // treat it as a pop-up.
    const link = document.createElement("a");
    link.href = source.toDataURL("image/png");
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    statusEl.textContent = "Downloaded " + name + ".";
  }

  updateText.addEventListener("input", () => {
    state.text = updateText.value;
    refresh();
  });

  footerInput.addEventListener("input", () => {
    state.footer = footerInput.value.slice(0, FOOTER_MAX);
    refresh();
  });

  editorEl.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-set]");
    if (!btn) return;
    const value = btn.dataset.value;
    if (btn.dataset.set === "platform") {
      if (value === "none") state.platforms = [];
      else if (state.platforms.includes(value)) state.platforms = state.platforms.filter((key) => key !== value);
      else state.platforms = PLATFORM_ORDER.filter((key) => key === value || state.platforms.includes(key));
      refresh();
      return;
    }
    state[btn.dataset.set] = value === "true" ? true : value === "false" ? false : value;
    refresh();
  });

  guideToggle.addEventListener("change", () => {
    showGuide = guideToggle.checked;
    syncControls();
  });

  storyBtn.addEventListener("click", () => download("story"));
  feedBtn.addEventListener("click", () => download("feed"));

  updateText.value = state.text;
  footerInput.value = state.footer;
  drawScene(ctx);
  syncControls();

  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }
})();
