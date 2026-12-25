// Storyline — write a text update and keep it inside the 4:5 feed safe zone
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
  const KICKER_MAX = 28;
  const HIGHLIGHT_MAX = 40;
  const STORAGE_KEY = "storyline-draft-v1";
  const LOOK_KEY = "storyline-look-v1";
  const POSTS_KEY = "storyline-posts-v1";
  const POSTS_MAX = 6;
  const LINE_HEIGHT = 1.16;
  const MIN_SIZE = 1;
  const MAX_SIZE = 150;
  const MAX_LEN = 500;
  // Text under this size on the 1080-wide canvas shows under 12 px on a
  // 390 px wide phone, so it is hard to read in the image.
  const READABLE_SIZE = 34;
  // Picture box limits as a share of the space between the top of the words
  // area and the bottom of the word space. With a picture, the words keep at
  // least READABLE_SIZE, so a long caption shrinks the picture first.
  const PICTURE_MAX_RATIO = 0.58;
  const PICTURE_MIN_RATIO = 0.22;
  const PICTURE_GAP = 56;
  const IMAGE_MAX_BYTES = 20 * 1024 * 1024;
  // Watermark limits. The mark sits inside the 4:5 safe zone so it shows in
  // both the story and the feed crop. Sizes are the mark's widest side.
  const WATERMARK_KEY = "storyline-watermark-v1";
  const WATERMARK_MAX_BYTES = 5 * 1024 * 1024;
  const WATERMARK_POSITIONS = ["top-left", "top-right", "bottom-left", "bottom-right"];
  const WATERMARK_WIDTHS = { small: 120, medium: 180, large: 260 };
  const WATERMARK_MAX_HEIGHT_RATIO = 0.2;
  const WM_GAP = 24;
  const WM_INSET = 48;

  const THEMES = {
    night: { name: "Night", bg: "#0b0d0c", ink: "#f0f3ee", accent: "#a4c639", dark: true },
    paper: { name: "Paper", bg: "#f3f6f0", ink: "#141a16", accent: "#2c6b4f", dark: false },
    moss: { name: "Moss", bg: "#2c6b4f", ink: "#f7faf3", accent: "#cfe98a", dark: true },
    sun: { name: "Sun", bg: "#f7d774", ink: "#1f1600", accent: "#7a2a09", dark: false },
    plum: { name: "Plum", bg: "#2a1d3d", ink: "#f6f0ff", accent: "#f2ab6d", dark: true },
    remembrance: { name: "Remembrance", bg: "#1b1d2a", ink: "#f3f1ec", accent: "#e6c07b", dark: true }
  };

  const TEXTURES = {
    clean: "Clean",
    glow: "Soft glow",
    paper: "Paper grain",
    edge: "Soft edge"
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

  // Starter cards. Each one sets words and a full look in one tap.
  const TEMPLATES = {
    new: {
      label: "New post",
      text: "New post is live.\n\nA quiet walk through the old mill at sunrise.",
      kicker: "NEW POST",
      highlight: "live",
      footer: "@yourhandle",
      platforms: ["instagram", "tiktok"],
      useHandles: false,
      handles: {},
      theme: "night",
      font: "sans",
      bold: true,
      align: "left",
      texture: "glow"
    },
    bts: {
      label: "Behind the scenes",
      text: "Behind the scenes today: three takes, one good cup of coffee, and a messy desk.",
      kicker: "BEHIND THE SCENES",
      highlight: "",
      footer: "@yourhandle",
      platforms: ["instagram"],
      useHandles: false,
      handles: {},
      theme: "paper",
      font: "serif",
      bold: true,
      align: "left",
      texture: "paper"
    },
    win: {
      label: "A small win",
      text: "Small steps still count.\n\nToday I shipped the first version of my new project.",
      kicker: "A SMALL WIN",
      highlight: "shipped",
      footer: "@yourhandle",
      platforms: ["instagram", "tiktok"],
      useHandles: false,
      handles: {},
      theme: "moss",
      font: "sans",
      bold: true,
      align: "center",
      texture: "glow"
    },
    question: {
      label: "Question for you",
      text: "What are you making this week?\n\nTell me in the replies.",
      kicker: "YOUR TURN",
      highlight: "",
      footer: "@yourhandle",
      platforms: ["instagram", "threads"],
      useHandles: false,
      handles: {},
      theme: "sun",
      font: "sans",
      bold: true,
      align: "center",
      texture: "edge"
    },
    link: {
      label: "Link in bio",
      text: "New video up now.\n\nLink in bio.",
      kicker: "NEW VIDEO",
      highlight: "New video",
      footer: "@yourhandle",
      platforms: ["youtube", "instagram"],
      useHandles: false,
      handles: {},
      theme: "plum",
      font: "sans",
      bold: true,
      align: "left",
      texture: "glow"
    }
  };

  // These fields are the draft. The guide setting, the update text, the small
  // label and the highlight words are not kept.
  const state = {
    text: "",
    kicker: "",
    highlight: "",
    footer: "",
    platforms: [],
    useHandles: false,
    handles: {},
    theme: "night",
    font: "sans",
    bold: true,
    align: "center",
    texture: "clean",
    watermarkPos: "bottom-right",
    watermarkSize: "medium",
    watermarkOpacity: 0.8
  };
  let showGuide = true;
  let previewMode = "story";
  let savedLook = null;
  let shelf = [];
  // The picture for this post. It stays in this browser only and is not kept
  // in the draft, My look or the shelf.
  let picture = null;
  let pictureName = "";
  // The watermark is a brand mark that stays on this device for next time.
  let watermark = null;
  let watermarkName = "";
  // The fitted text size of the last draw, so the editor can warn when the
  // text is very small in the image.
  let fitSize = null;

  const canvas = document.getElementById("preview");
  const ctx = canvas.getContext("2d");
  const editorEl = document.querySelector(".editor");
  const previewEl = document.querySelector(".preview");
  const stageEl = document.getElementById("stage");
  const updateText = document.getElementById("updateText");
  const kickerInput = document.getElementById("kickerText");
  const highlightInput = document.getElementById("highlightText");
  const footerInput = document.getElementById("footerText");
  const countEl = document.getElementById("count");
  const smallNote = document.getElementById("smallNote");
  const themeName = document.getElementById("themeName");
  const textureName = document.getElementById("textureName");
  const previewNote = document.getElementById("previewNote");
  const guideToggle = document.getElementById("guideToggle");
  const guideField = document.getElementById("guideField");
  const guideEl = document.getElementById("guide");
  const contextHandle = document.getElementById("contextHandle");
  const contextAvatar = document.getElementById("contextAvatar");
  const studioHandle = document.getElementById("studioHandle");
  const shareBtn = document.getElementById("shareStory");
  const storyBtn = document.getElementById("downloadStory");
  const feedBtn = document.getElementById("downloadFeed");
  const keepBtn = document.getElementById("keepPost");
  const saveLookBtn = document.getElementById("saveLook");
  const useLookBtn = document.getElementById("useLook");
  const lookNote = document.getElementById("lookNote");
  const startersEl = document.getElementById("starters");
  const shelfRow = document.getElementById("shelfRow");
  const shelfEmpty = document.getElementById("shelfEmpty");
  const clearShelfBtn = document.getElementById("clearShelf");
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

  // Restore a local draft when it is valid. The update text, small label and
  // highlight words are left empty; the settings, footer and icons stay as the
  // visitor left them.
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    const look = cleanLook(saved);
    if (look) {
      Object.assign(state, look);
      // Drop update text saved by an older version.
      if (typeof saved.text === "string" && saved.text) saveDraft();
    }
  } catch (err) {
    // Storage can be off. The tool still works without it.
  }

  // Accept a saved look from the draft, My look or the shelf. Unknown values
  // fall back to the defaults, and an older single platform string still works.
  function cleanLook(raw) {
    if (!raw || typeof raw !== "object") return null;
    let platforms = [];
    if (Array.isArray(raw.platforms)) platforms = PLATFORM_ORDER.filter((key) => raw.platforms.includes(key));
    else if (typeof raw.platform === "string" && PLATFORM_ORDER.includes(raw.platform)) platforms = [raw.platform];
    const look = {
      footer: typeof raw.footer === "string" ? raw.footer.slice(0, FOOTER_MAX) : "",
      platforms: platforms,
      useHandles: !!raw.useHandles,
      handles: {},
      theme: THEMES[raw.theme] ? raw.theme : "night",
      font: FONTS[raw.font] ? raw.font : "sans",
      bold: typeof raw.bold === "boolean" ? raw.bold : true,
      align: raw.align === "left" ? "left" : "center",
      texture: TEXTURES[raw.texture] ? raw.texture : "clean",
      watermarkPos: WATERMARK_POSITIONS.includes(raw.watermarkPos) ? raw.watermarkPos : "bottom-right",
      watermarkSize: WATERMARK_WIDTHS[raw.watermarkSize] ? raw.watermarkSize : "medium",
      watermarkOpacity: typeof raw.watermarkOpacity === "number" && raw.watermarkOpacity >= 0.1 && raw.watermarkOpacity <= 1 ? raw.watermarkOpacity : 0.8
    };
    if (raw.handles && typeof raw.handles === "object") {
      for (const key of PLATFORM_ORDER) {
        if (typeof raw.handles[key] === "string") look.handles[key] = raw.handles[key].slice(0, HANDLE_MAX);
      }
    }
    return look;
  }

  function grabLook() {
    return {
      footer: state.footer,
      platforms: state.platforms.slice(),
      useHandles: state.useHandles,
      handles: { ...state.handles },
      theme: state.theme,
      font: state.font,
      bold: state.bold,
      align: state.align,
      texture: state.texture,
      watermarkPos: state.watermarkPos,
      watermarkSize: state.watermarkSize,
      watermarkOpacity: state.watermarkOpacity
    };
  }

  function cleanPost(raw) {
    if (!raw || typeof raw !== "object" || typeof raw.text !== "string" || !raw.text.trim()) return null;
    return {
      ...cleanLook(raw),
      id: typeof raw.id === "string" ? raw.id : "post-" + Date.now(),
      text: raw.text,
      kicker: typeof raw.kicker === "string" ? raw.kicker.slice(0, KICKER_MAX) : "",
      highlight: typeof raw.highlight === "string" ? raw.highlight.slice(0, HIGHLIGHT_MAX) : "",
      thumb: typeof raw.thumb === "string" && raw.thumb.indexOf("data:image/") === 0 ? raw.thumb : ""
    };
  }

  try {
    savedLook = cleanLook(JSON.parse(localStorage.getItem(LOOK_KEY) || "null"));
  } catch (err) {
    savedLook = null;
  }

  try {
    const savedPosts = JSON.parse(localStorage.getItem(POSTS_KEY) || "[]");
    if (Array.isArray(savedPosts)) {
      shelf = savedPosts.map(cleanPost).filter(Boolean).slice(0, POSTS_MAX);
    }
  } catch (err) {
    shelf = [];
  }

  // Restore the saved watermark image, when there is one.
  try {
    const savedMark = JSON.parse(localStorage.getItem(WATERMARK_KEY) || "null");
    if (savedMark && typeof savedMark.data === "string" && savedMark.data.indexOf("data:image/") === 0) {
      const img = new Image();
      img.onload = () => {
        if (!img.naturalWidth || !img.naturalHeight) return;
        watermark = img;
        watermarkName = typeof savedMark.name === "string" && savedMark.name ? savedMark.name : "Watermark";
        refresh();
      };
      img.src = savedMark.data;
    }
  } catch (err) {
    // Storage can be off. The tool still works without it.
  }

  // Picture control. It shows in the editor below the footer field. The
  // picture fills the frame behind the words and never leaves this browser.
  const pictureControl = document.createElement("div");
  pictureControl.className = "control focus-visible-outline-3 focus-visible-outline-offset-1 grid gap-6px min-w-0";
  const pictureHead = document.createElement("div");
  pictureHead.className = "control-head focus-visible-outline-3 focus-visible-outline-offset-1 flex items-baseline gap-8px";
  const pictureLabel = document.createElement("span");
  pictureLabel.className = "control-label focus-visible-outline-3 focus-visible-outline-offset-1 text-13px weight-650-9 tracking-0-01em-2";
  pictureLabel.id = "pictureLabel";
  pictureLabel.textContent = "Picture";
  const pictureNameEl = document.createElement("span");
  pictureNameEl.className = "control-note focus-visible-outline-3 focus-visible-outline-offset-1 color-muted-12 text-12px";
  pictureNameEl.id = "pictureName";
  pictureNameEl.textContent = "None";
  pictureHead.append(pictureLabel, pictureNameEl);
  const pictureRow = document.createElement("div");
  pictureRow.className = "look-row";
  const choosePictureBtn = document.createElement("button");
  choosePictureBtn.type = "button";
  choosePictureBtn.className = "ghost-btn";
  choosePictureBtn.id = "choosePicture";
  choosePictureBtn.textContent = "Add a picture";
  choosePictureBtn.setAttribute("aria-describedby", "pictureHint");
  const removePictureBtn = document.createElement("button");
  removePictureBtn.type = "button";
  removePictureBtn.className = "ghost-btn";
  removePictureBtn.id = "removePicture";
  removePictureBtn.textContent = "Remove picture";
  removePictureBtn.disabled = true;
  pictureRow.append(choosePictureBtn, removePictureBtn);
  const pictureInput = document.createElement("input");
  pictureInput.type = "file";
  pictureInput.id = "pictureInput";
  pictureInput.accept = "image/*";
  pictureInput.hidden = true;
  const pictureHint = document.createElement("p");
  pictureHint.className = "hint focus-visible-outline-3 focus-visible-outline-offset-1 m-0 color-muted-12 text-12px leading-1-4";
  pictureHint.id = "pictureHint";
  pictureHint.textContent = "The picture shows whole in a box above the words, inside the safe zone. It gets smaller when the words are long, so the words stay readable. It stays on this device and is not saved in the draft or shelf.";
  pictureControl.append(pictureHead, pictureRow, pictureInput, pictureHint);
  const keepRow = keepBtn.closest(".look-row");
  if (keepRow) keepRow.before(pictureControl);

  // Watermark control. A small mark that draws on top of the post in the
  // corner you pick, inside the 4:5 safe zone, so it shows in the story and the
  // feed post. It stays on this device and is saved for next time.
  const watermarkControl = document.createElement("div");
  watermarkControl.className = "control focus-visible-outline-3 focus-visible-outline-offset-1 grid gap-6px min-w-0";
  const watermarkHead = document.createElement("div");
  watermarkHead.className = "control-head focus-visible-outline-3 focus-visible-outline-offset-1 flex items-baseline gap-8px";
  const watermarkLabel = document.createElement("span");
  watermarkLabel.className = "control-label focus-visible-outline-3 focus-visible-outline-offset-1 text-13px weight-650-9 tracking-0-01em-2";
  watermarkLabel.id = "watermarkLabel";
  watermarkLabel.textContent = "Watermark";
  const watermarkNameEl = document.createElement("span");
  watermarkNameEl.className = "control-note focus-visible-outline-3 focus-visible-outline-offset-1 color-muted-12 text-12px";
  watermarkNameEl.id = "watermarkName";
  watermarkNameEl.textContent = "None";
  watermarkHead.append(watermarkLabel, watermarkNameEl);
  const watermarkRow = document.createElement("div");
  watermarkRow.className = "look-row";
  const chooseWatermarkBtn = document.createElement("button");
  chooseWatermarkBtn.type = "button";
  chooseWatermarkBtn.className = "ghost-btn";
  chooseWatermarkBtn.id = "chooseWatermark";
  chooseWatermarkBtn.textContent = "Add watermark";
  chooseWatermarkBtn.setAttribute("aria-describedby", "watermarkHint");
  const removeWatermarkBtn = document.createElement("button");
  removeWatermarkBtn.type = "button";
  removeWatermarkBtn.className = "ghost-btn";
  removeWatermarkBtn.id = "removeWatermark";
  removeWatermarkBtn.textContent = "Remove watermark";
  removeWatermarkBtn.disabled = true;
  watermarkRow.append(chooseWatermarkBtn, removeWatermarkBtn);
  const watermarkInput = document.createElement("input");
  watermarkInput.type = "file";
  watermarkInput.id = "watermarkInput";
  watermarkInput.accept = "image/*";
  watermarkInput.hidden = true;

  const WATERMARK_SEG_GROUP = "segmented focus-visible-outline-3 focus-visible-outline-offset-1 inline-flex flex-wrap gap-3 w-fit-content p-3px border-1 rounded-11px bg-surface-2-2";
  const WATERMARK_SEG_BTN = "seg font-inherit color-inherit tap-transparent focus-visible-outline-3 focus-visible-outline-offset-1 min-h-44px p-0-12px border-0 rounded-8px bg-clear color-muted-12 text-13px weight-650-9 leading-close whitespace-nowrap cursor-pointer transition-background-color-0-15s-ease-color-dd6b aria-pressed-true-bg-accent aria-pressed-true-color-accent-ink";
  function watermarkGroup(labelText, setName, options) {
    const field = document.createElement("div");
    field.className = "control focus-visible-outline-3 focus-visible-outline-offset-1 grid gap-6px min-w-0";
    const label = document.createElement("span");
    label.className = "control-label focus-visible-outline-3 focus-visible-outline-offset-1 text-13px weight-650-9 tracking-0-01em-2";
    label.textContent = labelText;
    const group = document.createElement("div");
    group.className = WATERMARK_SEG_GROUP;
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", labelText);
    for (const option of options) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = WATERMARK_SEG_BTN;
      btn.dataset.set = setName;
      btn.dataset.value = option[0];
      btn.textContent = option[1];
      btn.setAttribute("aria-pressed", "false");
      group.append(btn);
    }
    field.append(label, group);
    return field;
  }
  const watermarkOptions = document.createElement("div");
  watermarkOptions.className = "field-pair";
  watermarkOptions.append(
    watermarkGroup("Corner", "watermarkPos", [["top-left", "Top left"], ["top-right", "Top right"], ["bottom-left", "Bottom left"], ["bottom-right", "Bottom right"]]),
    watermarkGroup("Size", "watermarkSize", [["small", "Small"], ["medium", "Medium"], ["large", "Large"]])
  );
  const watermarkOpacityField = document.createElement("div");
  watermarkOpacityField.className = "control focus-visible-outline-3 focus-visible-outline-offset-1 grid gap-6px min-w-0";
  const watermarkOpacityHead = document.createElement("div");
  watermarkOpacityHead.className = "control-head focus-visible-outline-3 focus-visible-outline-offset-1 flex items-baseline gap-8px";
  const watermarkOpacityLabel = document.createElement("label");
  watermarkOpacityLabel.className = "control-label focus-visible-outline-3 focus-visible-outline-offset-1 text-13px weight-650-9 tracking-0-01em-2";
  watermarkOpacityLabel.htmlFor = "watermarkOpacity";
  watermarkOpacityLabel.textContent = "Opacity";
  const watermarkOpacityValue = document.createElement("span");
  watermarkOpacityValue.className = "control-note focus-visible-outline-3 focus-visible-outline-offset-1 color-muted-12 text-12px";
  watermarkOpacityValue.id = "watermarkOpacityValue";
  watermarkOpacityValue.textContent = "80%";
  watermarkOpacityHead.append(watermarkOpacityLabel, watermarkOpacityValue);
  const watermarkOpacityInput = document.createElement("input");
  watermarkOpacityInput.type = "range";
  watermarkOpacityInput.id = "watermarkOpacity";
  watermarkOpacityInput.min = "10";
  watermarkOpacityInput.max = "100";
  watermarkOpacityInput.step = "5";
  watermarkOpacityInput.value = "80";
  watermarkOpacityInput.className = "font-inherit color-inherit focus-visible-outline-3 focus-visible-outline-offset-1 w-full m-0 min-h-44px accent-color-accent";
  watermarkOpacityField.append(watermarkOpacityHead, watermarkOpacityInput);
  const watermarkHint = document.createElement("p");
  watermarkHint.className = "hint focus-visible-outline-3 focus-visible-outline-offset-1 m-0 color-muted-12 text-12px leading-1-4";
  watermarkHint.id = "watermarkHint";
  watermarkHint.textContent = "The mark draws on top of the post in the corner you pick, inside the 4:5 safe zone, so it shows in the story and the feed post. It stays on this device and is saved for next time.";
  watermarkControl.append(watermarkHead, watermarkRow, watermarkOptions, watermarkOpacityField, watermarkInput, watermarkHint);
  if (keepRow) keepRow.before(watermarkControl);

  // One optional username field for each platform. It shows for the selected
  // icons when the Different username box is on.
  for (const key of PLATFORM_ORDER) {
    const field = document.createElement("div");
    field.className = "field focus-visible-outline-3 focus-visible-outline-offset-1 grid gap-6px min-w-0 hidden-display-none";
    field.hidden = true;
    const label = document.createElement("label");
    label.className = "focus-visible-outline-3 focus-visible-outline-offset-1 text-13px weight-650-9 tracking-0-01em-2";
    label.htmlFor = "handle-" + key;
    label.textContent = PLATFORMS[key] + " handle";
    const input = document.createElement("input");
    input.id = "handle-" + key;
    input.type = "text";
    input.className = "font-inherit color-inherit focus-visible-outline-3 focus-visible-outline-offset-1 w-full p-12px-13px border-1 rounded-5 bg-surface-2-2 text-text text-16px-2 leading-1-45-3 min-h-48px placeholder-color-muted placeholder-opacity-0-82 focus-border-color-accent focus-outline-3 focus-outline-offset-2";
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
      // Keep the settings, footer and icons, but never the post words.
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, text: "", kicker: "", highlight: "" }));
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

  // Pick the largest font size where all the text fits the box. The update has
  // a limit of MAX_LEN characters, and the size still shrinks from MAX_SIZE
  // down to 1 px to fit every line. Very many line breaks can need less than
  // 1 px; the line height then scales down below 1 px and every line is still
  // kept inside the box.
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

  // True when the text fits the box at the given size. Used to pick the
  // largest picture box that leaves the words at READABLE_SIZE or larger.
  function textFitsAt(g, text, stack, weight, maxWidth, maxHeight, size) {
    if (maxHeight <= 0) return false;
    g.font = fontString(weight, size, stack);
    const lines = wrapText(g, text, maxWidth);
    return lines.length * size * LINE_HEIGHT <= maxHeight;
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

  function drawFooter(g, layout, theme, stack, lift) {
    const count = layout.lines.length;
    const baseY = SAFE_BOTTOM - PAD_Y - 22 - (lift || 0);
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

  function hexToRgba(hex, alpha) {
    const value = hex.replace("#", "");
    const r = parseInt(value.slice(0, 2), 16);
    const gValue = parseInt(value.slice(2, 4), 16);
    const b = parseInt(value.slice(4, 6), 16);
    return "rgba(" + r + ", " + gValue + ", " + b + ", " + alpha + ")";
  }

  // A chosen picture shows whole in a rounded box above the words inside the
  // safe zone. The box takes up to 58% of the height and shrinks to 22% when
  // the words need the room, so the words stay at READABLE_SIZE or larger when
  // they can. If the words still do not fit at the smallest box, they shrink
  // more and the editor shows its small-text note. The guide is still only on
  // screen, never in the saved PNG.
  function drawPicture(g, img, top, maxW, maxH) {
    const scale = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    const x = (STORY_W - w) / 2;
    const radius = Math.min(28, w / 2, h / 2);
    g.save();
    g.beginPath();
    g.moveTo(x + radius, top);
    g.arcTo(x + w, top, x + w, top + h, radius);
    g.arcTo(x + w, top + h, x, top + h, radius);
    g.arcTo(x, top + h, x, top, radius);
    g.arcTo(x, top, x + w, top, radius);
    g.closePath();
    g.clip();
    g.drawImage(img, x, top, w, h);
    g.restore();
    return h;
  }

  // The size of the watermark box for the picked size, keeping its shape.
  function watermarkBox(img) {
    const target = WATERMARK_WIDTHS[state.watermarkSize] || WATERMARK_WIDTHS.medium;
    const maxH = Math.round(SAFE_H * WATERMARK_MAX_HEIGHT_RATIO);
    const scale = Math.min(target / img.naturalWidth, maxH / img.naturalHeight);
    return { w: img.naturalWidth * scale, h: img.naturalHeight * scale };
  }

  // A watermark draws on top of the post in the corner you pick, inside the
  // 4:5 safe zone, so it shows in the story and in the feed crop. The guide is
  // still only on screen, never in the saved PNG.
  function drawWatermark(g, box) {
    const left = state.watermarkPos === "top-left" || state.watermarkPos === "bottom-left";
    const top = state.watermarkPos === "top-left" || state.watermarkPos === "top-right";
    const x = left ? WM_INSET : STORY_W - WM_INSET - box.w;
    const y = top ? SAFE_TOP + WM_INSET : SAFE_BOTTOM - WM_INSET - box.h;
    g.save();
    g.globalAlpha = state.watermarkOpacity;
    g.drawImage(watermark, x, y, box.w, box.h);
    g.restore();
  }

  // A backdrop sits behind the words on the exported picture. The guide is
  // still only on screen, never in the saved PNG.
  function drawBackdrop(g, theme) {
    const texture = state.texture;
    if (texture === "glow") {
      const topGlow = g.createRadialGradient(STORY_W * 0.82, STORY_H * 0.2, 0, STORY_W * 0.82, STORY_H * 0.2, STORY_W * 0.95);
      topGlow.addColorStop(0, hexToRgba(theme.accent, 0.26));
      topGlow.addColorStop(1, hexToRgba(theme.accent, 0));
      g.fillStyle = topGlow;
      g.fillRect(0, 0, STORY_W, STORY_H);
      const lowGlow = g.createRadialGradient(STORY_W * 0.14, STORY_H * 0.8, 0, STORY_W * 0.14, STORY_H * 0.8, STORY_W * 0.8);
      lowGlow.addColorStop(0, hexToRgba(theme.accent, 0.16));
      lowGlow.addColorStop(1, hexToRgba(theme.accent, 0));
      g.fillStyle = lowGlow;
      g.fillRect(0, 0, STORY_W, STORY_H);
    } else if (texture === "paper") {
      let seed = 20261220;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      g.save();
      for (let i = 0; i < 1300; i += 1) {
        const x = rand() * STORY_W;
        const y = rand() * STORY_H;
        const size = 1 + rand() * 2.2;
        g.fillStyle = hexToRgba(theme.ink, 0.025 + rand() * 0.03);
        g.fillRect(x, y, size, size);
      }
      g.strokeStyle = hexToRgba(theme.ink, 0.03);
      g.lineWidth = 1;
      for (let i = 0; i < 36; i += 1) {
        const x = rand() * STORY_W;
        const y = rand() * STORY_H;
        const len = 80 + rand() * 240;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + len, y + (rand() - 0.5) * 8);
        g.stroke();
      }
      g.restore();
    } else if (texture === "edge") {
      const shade = g.createRadialGradient(STORY_W / 2, STORY_H / 2, STORY_W * 0.24, STORY_W / 2, STORY_H / 2, STORY_H * 0.68);
      shade.addColorStop(0, "rgba(0, 0, 0, 0)");
      shade.addColorStop(1, theme.dark ? "rgba(0, 0, 0, 0.42)" : "rgba(20, 26, 22, 0.17)");
      g.fillStyle = shade;
      g.fillRect(0, 0, STORY_W, STORY_H);
    }
  }

  // Draw one line with the matching words in the accent colour. Lines without
  // a match keep the normal centred or left-aligned drawing.
  function drawHighlightedLine(g, line, y, theme, highlight) {
    const full = g.measureText(line).width;
    let x = state.align === "center" ? STORY_W / 2 - full / 2 : PAD_X;
    g.textAlign = "left";
    const lower = line.toLowerCase();
    const needle = highlight.toLowerCase();
    let pos = 0;
    while (pos < line.length) {
      const found = lower.indexOf(needle, pos);
      if (found === -1) {
        const rest = line.slice(pos);
        g.fillStyle = theme.ink;
        g.fillText(rest, x, y);
        x += g.measureText(rest).width;
        break;
      }
      if (found > pos) {
        const plain = line.slice(pos, found);
        g.fillStyle = theme.ink;
        g.fillText(plain, x, y);
        x += g.measureText(plain).width;
      }
      const hit = line.slice(found, found + needle.length);
      g.fillStyle = theme.accent;
      g.fillText(hit, x, y);
      x += g.measureText(hit).width;
      pos = found + needle.length;
    }
  }

  function drawScene(g) {
    const theme = THEMES[state.theme];
    const stack = FONTS[state.font];
    const text = state.text.replace(/\r\n?/g, "\n");
    const kicker = state.kicker.replace(/\s+/g, " ").trim().toUpperCase();
    const highlight = state.highlight.replace(/\s+/g, " ").trim();
    const groups = footerGroups();
    const hasFooter = groups.length > 0;
    const hasText = text.trim().length > 0;
    const hasKicker = kicker.length > 0;

    g.save();
    g.fillStyle = theme.bg;
    g.fillRect(0, 0, STORY_W, STORY_H);
    drawBackdrop(g, theme);

    const footerLayout = hasFooter ? layoutFooter(g, groups, stack) : null;
    const footerSpace = hasFooter ? 92 + (footerLayout.lines.length - 1) * footerLayout.lineStep : 0;
    const wm = watermark ? watermarkBox(watermark) : null;
    const wmTop = !!wm && (state.watermarkPos === "top-left" || state.watermarkPos === "top-right");
    const wmBottom = !!wm && !wmTop;
    // Keep the words and the footer clear of the watermark band.
    const wmLift = wm ? wm.h + WM_GAP : 0;
    const areaTopBase = SAFE_TOP + PAD_Y + (wmTop ? wmLift : 0);
    let areaTop = areaTopBase + (hasKicker ? 74 : 0);
    const areaBottom = SAFE_BOTTOM - PAD_Y - footerSpace - (wmBottom ? wmLift : 0);

    if (hasKicker) {
      let kSize = 34;
      g.font = fontString(800, kSize, stack);
      while (kSize > 18 && g.measureText(kicker).width > STORY_W - PAD_X * 2) {
        kSize -= 2;
        g.font = fontString(800, kSize, stack);
      }
      g.fillStyle = theme.accent;
      g.textAlign = state.align === "center" ? "center" : "left";
      g.textBaseline = "middle";
      g.fillText(kicker, state.align === "center" ? STORY_W / 2 : PAD_X, areaTopBase + 16, STORY_W - PAD_X * 2);
    }

    if (picture) {
      const areaH = Math.max(0, areaBottom - areaTop);
      const picW = STORY_W - PAD_X * 2;
      const maxH = Math.round(areaH * PICTURE_MAX_RATIO);
      const minH = Math.min(maxH, Math.round(areaH * PICTURE_MIN_RATIO));
      let picH = maxH;
      if (hasText && areaH > 0) {
        const weight = state.bold ? 800 : 400;
        // The drawn height follows the box limit until the picture's own shape
        // is the cap, so check the height the picture will really take.
        const textFits = (limit) => {
          const scale = Math.min(picW / picture.naturalWidth, limit / picture.naturalHeight);
          const h = picture.naturalHeight * scale;
          return textFitsAt(g, text, stack, weight, picW, areaBottom - (areaTop + h + PICTURE_GAP), READABLE_SIZE);
        };
        let low = minH;
        let high = maxH;
        let best = minH;
        while (low <= high) {
          const mid = Math.floor((low + high) / 2);
          if (textFits(mid)) {
            best = mid;
            low = mid + 1;
          } else {
            high = mid - 1;
          }
        }
        picH = best;
      }
      const h = drawPicture(g, picture, areaTop, picW, picH);
      areaTop += Math.round(h) + PICTURE_GAP;
    }

    if (hasText) {
      const weight = state.bold ? 800 : 400;
      const fit = fitText(g, text, stack, weight, STORY_W - PAD_X * 2, areaBottom - areaTop);
      fitSize = fit.size;
      g.textBaseline = "middle";
      g.font = fontString(weight, fit.size, stack);
      const blockHeight = fit.lines.length * fit.lineHeight;
      const firstCenter = (areaTop + areaBottom) / 2 - blockHeight / 2 + fit.lineHeight / 2;
      const x = state.align === "center" ? STORY_W / 2 : PAD_X;
      for (let i = 0; i < fit.lines.length; i += 1) {
        const line = fit.lines[i];
        if (!line) continue;
        const y = firstCenter + i * fit.lineHeight;
        if (highlight && line.toLowerCase().indexOf(highlight.toLowerCase()) !== -1) {
          drawHighlightedLine(g, line, y, theme, highlight);
        } else {
          g.fillStyle = theme.ink;
          g.textAlign = state.align === "center" ? "center" : "left";
          g.fillText(line, x, y);
        }
      }
    } else {
      fitSize = null;
      g.fillStyle = theme.ink;
      g.globalAlpha = 0.46;
      g.textAlign = "center";
      g.textBaseline = "middle";
      const middle = (areaTop + areaBottom) / 2;
      g.font = fontString(700, 62, FONTS.sans);
      g.fillText("What do you want to share?", STORY_W / 2, middle - 44);
      g.font = fontString(500, 40, FONTS.sans);
      g.fillText("Write a post to see it here.", STORY_W / 2, middle + 30);
      g.globalAlpha = 1;
    }

    if (hasFooter) drawFooter(g, footerLayout, theme, stack, wmBottom ? wmLift : 0);
    if (wm) drawWatermark(g, wm);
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
    textureName.textContent = TEXTURES[state.texture];
    platformName.textContent = state.platforms.length === 0 ? PLATFORMS.none
      : state.platforms.length <= 2 ? state.platforms.map((key) => PLATFORMS[key]).join(", ")
      : state.platforms.length + " icons";
    guideToggle.checked = showGuide;
    const feedPreview = previewMode === "feed";
    guideEl.hidden = !showGuide || feedPreview;
    guideField.hidden = feedPreview;
    stageEl.classList.toggle("stage-feed", feedPreview);
    canvas.setAttribute("aria-label", feedPreview
      ? "Preview of the 4:5 feed post. The text stays inside the safe zone."
      : "Preview of the update in a 9:16 story frame. The text stays inside the central 4:5 safe zone.");
    for (const btn of previewEl.querySelectorAll("button[data-preview]")) {
      btn.setAttribute("aria-pressed", String(btn.dataset.preview === previewMode));
    }
    previewNote.textContent = feedPreview
      ? "This is how the 4:5 post looks in the feed. The words stay inside the safe zone."
      : "Words stay inside the bright 4:5 box. The dimmed top and bottom show only in the 9:16 story.";

    const handle = displayHandle();
    contextHandle.textContent = handle;
    studioHandle.textContent = handle;
    contextAvatar.textContent = avatarText(handle);

    pictureNameEl.textContent = picture ? pictureName : "None";
    removePictureBtn.disabled = !picture;
    choosePictureBtn.textContent = picture ? "Change picture" : "Add a picture";

    watermarkNameEl.textContent = watermark ? watermarkName : "None";
    removeWatermarkBtn.disabled = !watermark;
    chooseWatermarkBtn.textContent = watermark ? "Change watermark" : "Add watermark";
    watermarkOpacityValue.textContent = Math.round(state.watermarkOpacity * 100) + "%";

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
    keepBtn.disabled = !hasText;
    updateText.maxLength = MAX_LEN;
    countEl.textContent = state.text.length + " / " + MAX_LEN;
    smallNote.hidden = !(fitSize !== null && fitSize < READABLE_SIZE);
  }

  function displayHandle() {
    let value = state.footer.replace(/\s+/g, " ").trim();
    if (!value && state.useHandles) {
      for (const key of activePlatforms()) {
        const own = (state.handles[key] || "").replace(/\s+/g, " ").trim();
        if (own) {
          value = own;
          break;
        }
      }
    }
    if (!value) return "@yourhandle";
    return value.charAt(0) === "@" ? value : "@" + value.replace(/\s+/g, "");
  }

  function avatarText(handle) {
    const clean = handle.replace(/^@/, "").replace(/[^a-z0-9]/gi, "");
    return (clean.slice(0, 2) || "yo").toUpperCase();
  }

  function updateLookUI() {
    useLookBtn.disabled = !savedLook;
    saveLookBtn.textContent = savedLook ? "Update my look" : "Save my look";
    lookNote.textContent = savedLook
      ? "My look is saved on this device: theme, type, backdrop, footer and handles."
      : "Save your theme, type, backdrop, footer and handles for next time.";
  }

  function syncInputs() {
    updateText.value = state.text;
    kickerInput.value = state.kicker;
    highlightInput.value = state.highlight;
    footerInput.value = state.footer;
    watermarkOpacityInput.value = String(Math.round(state.watermarkOpacity * 100));
    for (const key of PLATFORM_ORDER) handleInputs[key].input.value = state.handles[key] || "";
  }

  function applyLook(look) {
    if (!look) return;
    state.footer = look.footer;
    state.platforms = look.platforms.slice();
    state.useHandles = look.useHandles;
    state.handles = { ...look.handles };
    state.theme = look.theme;
    state.font = look.font;
    state.bold = look.bold;
    state.align = look.align;
    state.texture = look.texture;
    if (WATERMARK_POSITIONS.includes(look.watermarkPos)) state.watermarkPos = look.watermarkPos;
    if (WATERMARK_WIDTHS[look.watermarkSize]) state.watermarkSize = look.watermarkSize;
    if (typeof look.watermarkOpacity === "number" && look.watermarkOpacity >= 0.1 && look.watermarkOpacity <= 1) state.watermarkOpacity = look.watermarkOpacity;
    syncInputs();
  }

  function saveLook() {
    savedLook = grabLook();
    try {
      localStorage.setItem(LOOK_KEY, JSON.stringify(savedLook));
      statusEl.textContent = "My look saved on this device.";
    } catch (err) {
      statusEl.textContent = "Could not save my look on this device.";
    }
    updateLookUI();
  }

  function useSavedLook() {
    if (!savedLook) return;
    applyLook(savedLook);
    refresh();
    statusEl.textContent = "My look applied.";
  }

  function persistShelf() {
    try {
      localStorage.setItem(POSTS_KEY, JSON.stringify(shelf));
      return true;
    } catch (err) {
      return false;
    }
  }

  function shelfTitle(post) {
    const line = post.text.replace(/\r\n?/g, "\n").split("\n").map((part) => part.trim()).find(Boolean) || "Untitled post";
    return line.length > 34 ? line.slice(0, 33).trimEnd() + "…" : line;
  }

  function renderShelf() {
    shelfRow.textContent = "";
    const empty = shelf.length === 0;
    shelfEmpty.hidden = !empty;
    shelfRow.hidden = empty;
    clearShelfBtn.hidden = empty;
    if (empty) return;
    for (const post of shelf) {
      const item = document.createElement("div");
      item.className = "shelf-item";
      const card = document.createElement("button");
      card.type = "button";
      card.className = "shelf-card";
      card.dataset.id = post.id;
      card.setAttribute("aria-label", "Open saved post: " + shelfTitle(post) + " in the " + THEMES[post.theme].name + " theme");
      if (post.thumb) {
        const img = document.createElement("img");
        img.className = "shelf-thumb";
        img.alt = "";
        img.width = 270;
        img.height = 480;
        img.src = post.thumb;
        card.append(img);
      }
      const label = document.createElement("span");
      label.className = "shelf-label";
      label.textContent = shelfTitle(post);
      card.append(label);
      card.addEventListener("click", () => openPost(post));
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "shelf-remove";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", "Remove " + shelfTitle(post) + " from the shelf");
      remove.addEventListener("click", () => removePost(post.id));
      item.append(card, remove);
      shelfRow.append(item);
    }
  }

  // Keep a recent post with a small picture of it. The shelf lives in this
  // browser only, like the draft and My look.
  function rememberPost() {
    if (!state.text.trim()) return false;
    let thumb = "";
    try {
      const small = document.createElement("canvas");
      small.width = 270;
      small.height = 480;
      small.getContext("2d").drawImage(canvas, 0, 0, 270, 480);
      thumb = small.toDataURL("image/jpeg", 0.72);
    } catch (err) {
      thumb = "";
    }
    const post = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      text: state.text,
      kicker: state.kicker,
      highlight: state.highlight,
      thumb: thumb,
      ...grabLook()
    };
    shelf = shelf.filter((item) => !(item.text === post.text && item.kicker === post.kicker && item.theme === post.theme));
    shelf.unshift(post);
    if (shelf.length > POSTS_MAX) shelf.length = POSTS_MAX;
    let kept = persistShelf();
    if (!kept) {
      // If the shelf is full, keep the posts but drop the oldest picture.
      for (let i = shelf.length - 1; i >= 1 && !kept; i -= 1) {
        shelf[i].thumb = "";
        kept = persistShelf();
      }
    }
    if (!kept) {
      statusEl.textContent = "Could not add this post to the shelf on this device.";
      return false;
    }
    renderShelf();
    return true;
  }

  function openPost(post) {
    clearPicture();
    state.text = String(post.text || "").slice(0, MAX_LEN);
    state.kicker = post.kicker;
    state.highlight = post.highlight;
    applyLook(post);
    refresh();
    statusEl.textContent = "Opened a post from your shelf.";
  }

  function removePost(id) {
    shelf = shelf.filter((post) => post.id !== id);
    persistShelf();
    renderShelf();
    statusEl.textContent = "Removed from your shelf.";
  }

  function clearShelf() {
    shelf = [];
    try {
      localStorage.removeItem(POSTS_KEY);
    } catch (err) {
      // Storage can be off. The shelf is empty anyway.
    }
    renderShelf();
    statusEl.textContent = "Shelf cleared.";
  }

  function clearPicture() {
    picture = null;
    pictureName = "";
  }

  function clearWatermark() {
    watermark = null;
    watermarkName = "";
    try {
      localStorage.removeItem(WATERMARK_KEY);
    } catch (err) {
      // Storage can be off. The watermark is cleared for this visit.
    }
  }

  function applyTemplate(key) {
    const template = TEMPLATES[key];
    if (!template) return;
    clearPicture();
    state.text = template.text.slice(0, MAX_LEN);
    state.kicker = template.kicker;
    state.highlight = template.highlight;
    applyLook(template);
    refresh();
    statusEl.textContent = "Started from \"" + template.label + "\". Make it yours.";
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
    return "storyline-" + (kind === "story" ? "9x16" : "4x5") + "-" + fileStamp() + ".png";
  }

  // File sharing needs the Share API and the canShare check with a File.
  function canShareFiles() {
    if (typeof navigator.share !== "function" || typeof navigator.canShare !== "function" || typeof File !== "function") return false;
    try {
      return navigator.canShare({ files: [new File(["png"], "storyline.png", { type: "image/png" })] });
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
        rememberPost();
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
    rememberPost();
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
    state.text = updateText.value.slice(0, MAX_LEN);
    if (updateText.value !== state.text) updateText.value = state.text;
    refresh();
  });

  kickerInput.addEventListener("input", () => {
    state.kicker = kickerInput.value.slice(0, KICKER_MAX);
    refresh();
  });

  highlightInput.addEventListener("input", () => {
    state.highlight = highlightInput.value.slice(0, HIGHLIGHT_MAX);
    refresh();
  });

  // The update text is not saved, so ask before a close or reload loses it.
  // The browser shows its own short message; this handler only asks it to.
  window.addEventListener("beforeunload", (event) => {
    if (!state.text.trim() && !picture) return;
    event.preventDefault();
    event.returnValue = "";
  });

  choosePictureBtn.addEventListener("click", () => pictureInput.click());

  removePictureBtn.addEventListener("click", () => {
    if (!picture) return;
    clearPicture();
    refresh();
    statusEl.textContent = "Picture removed.";
  });

  pictureInput.addEventListener("change", () => {
    const file = pictureInput.files && pictureInput.files[0];
    pictureInput.value = "";
    if (!file) return;
    if (!/^image\//.test(file.type)) {
      statusEl.textContent = "Pick an image file, such as a JPEG or PNG.";
      return;
    }
    if (file.size > IMAGE_MAX_BYTES) {
      statusEl.textContent = "That picture is over 20 MB. Pick a smaller one.";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        if (!img.naturalWidth || !img.naturalHeight) {
          statusEl.textContent = "Could not read that picture. Pick another image file.";
          return;
        }
        picture = img;
        pictureName = file.name || "Picture";
        refresh();
        statusEl.textContent = "Picture added. It stays on this device.";
      };
      img.onerror = () => {
        statusEl.textContent = "Could not read that picture. Pick another image file.";
      };
      img.src = String(reader.result);
    };
    reader.onerror = () => {
      statusEl.textContent = "Could not read that picture file.";
    };
    reader.readAsDataURL(file);
  });

  chooseWatermarkBtn.addEventListener("click", () => watermarkInput.click());

  removeWatermarkBtn.addEventListener("click", () => {
    if (!watermark) return;
    clearWatermark();
    refresh();
    statusEl.textContent = "Watermark removed.";
  });

  watermarkOpacityInput.addEventListener("input", () => {
    const value = Number(watermarkOpacityInput.value);
    state.watermarkOpacity = Math.min(1, Math.max(0.1, (isFinite(value) ? value : 80) / 100));
    refresh();
  });

  watermarkInput.addEventListener("change", () => {
    const file = watermarkInput.files && watermarkInput.files[0];
    watermarkInput.value = "";
    if (!file) return;
    if (!/^image\//.test(file.type)) {
      statusEl.textContent = "Pick an image file, such as a PNG with a clear background.";
      return;
    }
    if (file.size > WATERMARK_MAX_BYTES) {
      statusEl.textContent = "That watermark is over 5 MB. Pick a smaller one.";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const data = String(reader.result);
      const img = new Image();
      img.onload = () => {
        if (!img.naturalWidth || !img.naturalHeight) {
          statusEl.textContent = "Could not read that watermark. Pick another image file.";
          return;
        }
        watermark = img;
        watermarkName = file.name || "Watermark";
        let kept = true;
        try {
          localStorage.setItem(WATERMARK_KEY, JSON.stringify({ name: watermarkName, data: data }));
        } catch (err) {
          kept = false;
        }
        refresh();
        statusEl.textContent = kept
          ? "Watermark added. It shows on your post and stays on this device."
          : "Watermark added for this visit. It is too large to keep for next time.";
      };
      img.onerror = () => {
        statusEl.textContent = "Could not read that watermark. Pick another image file.";
      };
      img.src = data;
    };
    reader.onerror = () => {
      statusEl.textContent = "Could not read that watermark file.";
    };
    reader.readAsDataURL(file);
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

  previewEl.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-preview]");
    if (!btn) return;
    previewMode = btn.dataset.preview === "feed" ? "feed" : "story";
    syncControls();
  });

  startersEl.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-template]");
    if (!btn) return;
    applyTemplate(btn.dataset.template);
  });

  saveLookBtn.addEventListener("click", saveLook);
  useLookBtn.addEventListener("click", useSavedLook);
  keepBtn.addEventListener("click", () => {
    if (rememberPost()) statusEl.textContent = "Kept on your shelf.";
  });
  clearShelfBtn.addEventListener("click", clearShelf);

  shareBtn.addEventListener("click", shareStory);
  storyBtn.addEventListener("click", () => download("story"));
  feedBtn.addEventListener("click", () => download("feed"));

  // Show Share where the browser can share files. Elsewhere the Download
  // buttons stay, and the 9:16 Download keeps the main style.
  shareBtn.hidden = !fileShare;
  shareBtn.classList.toggle("primary", fileShare);
  storyBtn.classList.toggle("primary", !fileShare);

  syncInputs();
  drawScene(ctx);
  syncControls();
  updateLookUI();
  renderShelf();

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
