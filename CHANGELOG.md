# Changelog

Notable changes to frame.jao.life. Dates and times are UTC, newest first.

## 2026-12-19

### 04:14 UTC

- Add a platform icon option to the footer: none, Instagram, TikTok, X, Threads, Facebook, Bluesky, GitHub or Twitch. The icon draws on the canvas before the footer text, or alone, in the theme accent colour, and stays in the draft.
- Use the same icon vectors as the link cards on jao.life, inline in the page, so the tool adds no new request and still works offline.
- Bump the page cache to `frame-v3`.

## 2026-12-18

### 22:01 UTC

- Load the shared stylesheet at `css.jao.life/kernel.css` instead of the local `frame.css`, and move the Frame styles into `kernel.css` under `.page-frame`.
- Allow that stylesheet in the content security policy.
- Keep the shared stylesheet in the browser for offline use, and bump the page cache to `frame-v2`.

### 21:41 UTC

- Publish Frame at frame.jao.life: write a text update that stays inside the 4:5 feed safe zone of a 9:16 story frame, and download both sizes as PNG.
- Add the web manifest, `CNAME`, README and this changelog.
- Load the tab icon and app icons from `media.jao.life/frame/`, and add the share card.
- Add phone and desktop install screenshots to the web manifest.
