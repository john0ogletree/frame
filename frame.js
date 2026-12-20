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
  const HANDLE_MAX = 40;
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

  // These fields are the draft. The guide setting and the update text are not kept.
  const state = {
    text: "",
    footer: "",
    platforms: [],
    useHandles: false,
    handles: {},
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
  const shareBtn = document.getElementById("shareStory");
  const storyBtn = document.getElementById("downloadStory");
  const feedBtn = document.getElementById("downloadFeed");
  const statusEl = document.getElementById("status");
  const platformName = document.getElementById("platformName");
  const platformsEl = document.getElementById("platforms");
  const handleToggle = document.getElementById("handlesToggle");
  const handleFields = document.getElementById("handleFields");
  const handleInputs = {};

  // Each platform button holds the vector path that the canvas draws.
  const ICONS = {};
  for (const btn of platformsEl.querySelectorAll("button[data-value]")) {
    const path = btn.querySelector("path");
    if (path) ICONS[btn.dataset.value] = new Path2D(path.getAttribute("d"));
  }

  // Restore a local draft when it is valid. The update text is left empty;
  // the settings, footer and icons stay as the visitor left them.
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && typeof saved === "object") {
      if (typeof saved.footer === "string") state.footer = saved.footer.slice(0, FOOTER_MAX);
      if (THEMES[saved.theme]) state.theme = saved.theme;
      if (FONTS[saved.font]) state.font = saved.font;
      if (Array.isArray(saved.platforms)) state.platforms = PLATFORM_ORDER.filter((key) => saved.platforms.includes(key));
      else if (typeof saved.platform === "string" && PLATFORM_ORDER.includes(saved.platform)) state.platforms = [saved.platform];
      if (typeof saved.useHandles === "boolean") state.useHandles = saved.useHandles;
      if (saved.handles && typeof saved.handles === "object") {
        for (const key of PLATFORM_ORDER) {
          if (typeof saved.handles[key] === "string") state.handles[key] = saved.handles[key].slice(0, HANDLE_MAX);
        }
      }
      if (typeof saved.bold === "boolean") state.bold = saved.bold;
      if (saved.align === "left" || saved.align === "center") state.align = saved.align;
      // Drop update text saved by an older version.
      if (typeof saved.text === "string" && saved.text) saveDraft();
    }
  } catch (err) {
    // Storage can be off. The tool still works without it.
  }

  // One optional username field for each platform. It shows for the selected
  // icons when the Different username box is on.
  for (const key of PLATFORM_ORDER) {
    const field = document.createElement("div");
    field.className = "field focus-visible-outline-2px-solid-var-accent-4 focus-visible-outline-offset-2px-5 display-grid-6 gap-6px min-w-0-13 hidden-display-none";
    field.hidden = true;
    const label = document.createElement("label");
    label.className = "focus-visible-outline-2px-solid-var-accent-4 focus-visible-outline-offset-2px-5 text-13px-2 weight-650-8 tracking-0-01em-3";
    label.htmlFor = "handle-" + key;
    label.textContent = PLATFORMS[key] + " username";
    const input = document.createElement("input");
    input.id = "handle-" + key;
    input.type = "text";
    input.className = "font-inherit-4 color-inherit focus-visible-outline-2px-solid-var-accent-4 focus-visible-outline-offset-2px-5 type-text-w-100pct type-text-p-12px-13px type-text-border-1px-solid-var-border type-text-rounded-12px type-text-bg-surface-2 type-text-color-text type-text-text-16px type-text-leading-1-45 type-text-min-h-48px type-text-placeholder-color-muted type-text-placeholder-opacity-0-82 type-text-focus-border-color-accent type-text-focus-outline-2px-solid-var-accent type-text-focus-outline-offset-1px";
    input.maxLength = HANDLE_MAX;
    input.placeholder = "Same as footer";
    input.autocomplete = "off";
    input.value = state.handles[key] || "";
    input.setAttribute("aria-describedby", "handlesHint");
    input.addEventListener("input", () => {
      state.handles[key] = input.value.slice(0, HANDLE_MAX);
      refresh();
    });
    field.append(label, input);
    handleFields.append(field);
    handleInputs[key] = { field, input };
  }

  function saveDraft() {
    try {
      // Keep the settings, footer and icons, but never the update text.
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, text: "" }));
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

  // Footer groups. Icons without their own username share the footer text;
  // each icon with its own username becomes its own icon and username pair.
  function footerGroups() {
    const text = state.footer.replace(/\s+/g, " ").trim();
    const shared = [];
    const own = [];
    for (const key of activePlatforms()) {
      const name = state.useHandles ? (state.handles[key] || "").replace(/\s+/g, " ").trim().slice(0, HANDLE_MAX) : "";
      if (name) own.push({ icons: [key], text: name });
      else shared.push(key);
    }
    const groups = [];
    if (shared.length || text) groups.push({ icons: shared, text: text });
    return groups.concat(own);
  }

  function measureFooterGroup(g, group, size, stack) {
    g.font = fontString(700, size, stack);
    const count = group.icons.length;
    const iconSize = count ? Math.round(size * 0.9) : 0;
    const iconGap = count > 1 ? Math.round(size * 0.22) : 0;
    const iconTotal = count ? count * iconSize + (count - 1) * iconGap : 0;
    const textGap = count && group.text ? Math.round(size * 0.3) : 0;
    const textWidth = group.text ? g.measureText(group.text).width : 0;
    const total = iconTotal + textGap + textWidth;
    return { icons: group.icons, text: group.text, iconSize, iconGap, iconTotal, textGap, textWidth, total };
  }

  // Keep the text inside the space left after its icons, so one wide group
  // stays inside the side padding even with many icons and a long footer.
  function packFooterGroups(g, groups, size, stack, maxWidth, gap) {
    const lines = [];
    let line = null;
    let clean = true;
    for (const group of groups) {
      const m = measureFooterGroup(g, group, size, stack);
      m.textLimit = Math.max(0, maxWidth - m.iconTotal - m.textGap);
      m.drawnWidth = m.iconTotal + (m.text ? m.textGap + Math.min(m.textWidth, m.textLimit) : 0);
      if (m.text && m.textWidth > m.textLimit) clean = false;
      if (!line) {
        line = { items: [m], width: m.drawnWidth };
      } else if (line.width + gap + m.drawnWidth <= maxWidth) {
        line.items.push(m);
        line.width += gap + m.drawnWidth;
      } else {
        lines.push(line);
        line = { items: [m], width: m.drawnWidth };
      }
    }
    if (line) lines.push(line);
    return { lines: lines, clean: clean };
  }

  function layoutFooter(g, groups, stack) {
    const maxWidth = STORY_W - PAD_X * 2;
    if (groups.length === 1) {
      let size = 38;
      let m = measureFooterGroup(g, groups[0], size, stack);
      while (size > 22 && m.total > maxWidth) {
        size -= 2;
        m = measureFooterGroup(g, groups[0], size, stack);
      }
      const lines = packFooterGroups(g, groups, size, stack, maxWidth, 0).lines;
      return { size: size, gap: 0, lineStep: 0, lines: lines };
    }
    // Pick the layout with the fewest lines at the largest size that does not
    // squeeze any username. If a group is too wide at every size, as with
    // many icons and a long footer, use 22 px and squeeze its text.
    let best = null;
    let fallback = null;
    for (let size = 38; size >= 22; size -= 2) {
      const gap = Math.round(size * 0.8);
      const packed = packFooterGroups(g, groups, size, stack, maxWidth, gap);
      if (packed.clean && (!best || packed.lines.length < best.lines.length)) {
        best = { size: size, gap: gap, lines: packed.lines };
      }
      if (size === 22) fallback = { size: 22, gap: gap, lines: packed.lines };
    }
    const chosen = best || fallback;
    chosen.lineStep = Math.round(chosen.size * 1.3);
    return chosen;
  }

  function drawFooter(g, layout, theme, stack) {
    const count = layout.lines.length;
    const baseY = SAFE_BOTTOM - PAD_Y - 22;
    g.fillStyle = theme.accent;
    g.textBaseline = "middle";
    g.font = fontString(700, layout.size, stack);
    for (let i = 0; i < count; i += 1) {
      const line = layout.lines[i];
      const y = baseY - (count - 1 - i) * layout.lineStep;
      let x = state.align === "center" ? (STORY_W - line.width) / 2 : PAD_X;
      g.textAlign = "left";
      for (const item of line.items) {
        let ix = x;
        for (let k = 0; k < item.icons.length; k += 1) {
          drawIcon(g, item.icons[k], ix, y, item.iconSize);
          ix += item.iconSize;
          if (k < item.icons.length - 1) ix += item.iconGap;
        }
        if (item.text) {
          if (item.icons.length) ix += item.textGap;
          // maxWidth keeps the text inside the padding on any device font.
          g.fillText(item.text, ix, y, item.textLimit);
        }
        x += item.drawnWidth + layout.gap;
      }
    }
  }

  function drawScene(g) {
    const theme = THEMES[state.theme];
    const stack = FONTS[state.font];
    const text = state.text.replace(/\r\n?/g, "\n");
    const groups = footerGroups();
    const hasFooter = groups.length > 0;
    const hasText = text.trim().length > 0;

    g.save();
    g.fillStyle = theme.bg;
    g.fillRect(0, 0, STORY_W, STORY_H);

    const footerLayout = hasFooter ? layoutFooter(g, groups, stack) : null;
    const footerSpace = hasFooter ? 92 + (footerLayout.lines.length - 1) * footerLayout.lineStep : 0;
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

    if (hasFooter) drawFooter(g, footerLayout, theme, stack);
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

    const selected = activePlatforms();
    handleToggle.checked = state.useHandles;
    const showHandles = state.useHandles && selected.length > 0;
    handleFields.hidden = !showHandles;
    for (const key of PLATFORM_ORDER) {
      handleInputs[key].field.hidden = !(showHandles && selected.includes(key));
    }

    const hasText = state.text.trim().length > 0;
    shareBtn.disabled = !hasText;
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

  function exportName(kind) {
    return "frame-" + (kind === "story" ? "9x16" : "4x5") + "-" + fileStamp() + ".png";
  }

  // File sharing needs the Share API and the canShare check with a File.
  function canShareFiles() {
    if (typeof navigator.share !== "function" || typeof navigator.canShare !== "function" || typeof File !== "function") return false;
    try {
      return navigator.canShare({ files: [new File(["png"], "frame.png", { type: "image/png" })] });
    } catch (err) {
      return false;
    }
  }

  const fileShare = canShareFiles();

  // Build the PNG file with no async step, so the Share menu opens inside the
  // button tap on phones that need a direct tap.
  function pngFile(name) {
    const dataUrl = canvas.toDataURL("image/png");
    const binary = atob(dataUrl.slice(dataUrl.indexOf(",") + 1));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new File([bytes], name, { type: "image/png" });
  }

  function shareStory() {
    if (!state.text.trim()) return;
    const name = exportName("story");
    if (!fileShare) {
      download("story");
      return;
    }
    try {
      const file = pngFile(name);
      if (!navigator.canShare({ files: [file] })) {
        download("story");
        return;
      }
      Promise.resolve(navigator.share({ files: [file] })).then(() => {
        statusEl.textContent = "Shared " + name + ".";
      }).catch((err) => {
        if (err && (err.name === "AbortError" || err.name === "ShareCanceled")) {
          statusEl.textContent = "Share canceled.";
          return;
        }
        download("story");
      });
    } catch (err) {
      download("story");
    }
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
    const name = exportName(kind);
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

  // The update text is not saved, so ask before a close or reload loses it.
  // The browser shows its own short message; this handler only asks it to.
  window.addEventListener("beforeunload", (event) => {
    if (!state.text.trim()) return;
    event.preventDefault();
    event.returnValue = "";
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

  handleToggle.addEventListener("change", () => {
    state.useHandles = handleToggle.checked;
    refresh();
  });

  guideToggle.addEventListener("change", () => {
    showGuide = guideToggle.checked;
    syncControls();
  });

  shareBtn.addEventListener("click", shareStory);
  storyBtn.addEventListener("click", () => download("story"));
  feedBtn.addEventListener("click", () => download("feed"));

  // Show Share where the browser can share files. Elsewhere the Download
  // buttons stay, and the 9:16 Download keeps the main style.
  shareBtn.hidden = !fileShare;
  shareBtn.classList.toggle("primary", fileShare);
  storyBtn.classList.toggle("primary", !fileShare);

  updateText.value = state.text;
  footerInput.value = state.footer;
  drawScene(ctx);
  syncControls();

  // The tip dialog is only needed when someone asks for it, so its script is
  // fetched on the first tap of the card, not on every visit. A failed fetch
  // tries again on the next tap.
  const tipCard = document.querySelector("[data-tip-open]");
  if (tipCard) {
    let asked = false;
    const ask = () => {
      if (asked) return;
      asked = true;
      tipCard.removeEventListener("click", ask);
      const script = document.createElement("script");
      script.src = "https://tip.jao.life/tip.embed.js";
      script.setAttribute("data-tip-auto", "false");
      script.onload = () => {
        if (window.TipEmbed) window.TipEmbed.open();
      };
      script.onerror = () => {
        asked = false;
        tipCard.addEventListener("click", ask);
      };
      document.body.appendChild(script);
    };
    tipCard.addEventListener("click", ask);
  }

  // Keep the page end clear of the fixed dock and banner.
  const dock = document.querySelector(".dock");
  if (dock) {
    const GAP = 24;
    const fit = () => {
      document.documentElement.style
        .setProperty("--end-space", Math.ceil(dock.offsetHeight + GAP) + "px");
    };
    fit();
    window.addEventListener("resize", fit);
    if (window.ResizeObserver) new ResizeObserver(fit).observe(dock);
  }

  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }
})();
