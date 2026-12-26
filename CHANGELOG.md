# Changelog

Notable changes to frame.jao.life. Dates and times are Eastern Time (Augusta, Georgia), newest first.

## 2026-12-25

### 20:58 ET

- Make Storyline a single-file page: `index.html` now holds the shared stylesheet (`kernel.css?v=9`), the shared page helpers (`site.js?v=1`) and the Storyline script inline. The CSP allows the three inline scripts by hash, and the banner reset script that the service worker added is now inline too. Remove `storyline.js`, `sw.js`, `manifest.webmanifest`, `404.html`, `README.md` and the GitHub workflow; keep `CNAME` and `CHANGELOG.md`.
- No service worker means no offline opening, no saved cache and no installable app; no manifest means no home screen app. No `404.html` means the default GitHub 404 page. The changelog check in the workflow and the push signal to the updates repo stop; the scheduled updates sync still reads `CHANGELOG.md`.

### 20:48 ET

- Draw the watermark as a background overlay: it draws after the backdrop and behind the picture, the words, the small label and the footer, so the words stay on top and no longer move clear of the mark. Update the Watermark hint and the README. Bump the cache to `storyline-v13`.

## 2026-12-24

### 23:55 ET

- Add a Watermark control to the editor: Add watermark opens the file picker, and Change watermark or Remove watermark replaces or clears it. An image file up to 5 MB draws on top of the post in the corner you pick (Top left, Top right, Bottom left or Bottom right), inside the 4:5 safe zone, so it shows in the story and the feed post. The size is Small, Medium or Large, and Opacity runs from 10% to 100%. The words, the small label and the footer move clear of the watermark.
- The mark is never uploaded. It stays in this browser in `localStorage` under `storyline-watermark-v1`, and the corner, size and opacity stay in the draft and My look. Bump the cache to `storyline-v12` and update the README.

### 20:56 ET

- Restore the feed post to 4:5 portrait. Instagram's new post screen uses a 4:5 crop frame; a 3:4 or 4:3 image shows bars and the crop control. The feed safe zone is 1080 × 1350 again, centered in the 9:16 story, so the top and bottom 285 px show only in a story. The Feed 4:5 preview crops the stage to the same band, the feed PNG is 1080 × 1350 and its file name uses `4x5`. Update the guide, preview notes, labels, manifest and README. Load the shared stylesheet as `kernel.css?v=9` and bump the cache to `storyline-v11`.

### 20:43 ET

- Change the feed post from 4:3 to 3:4 portrait, the tallest shape Instagram takes in the feed without a manual crop. A 4:3 landscape post showed black bars and a crop control in Instagram. The feed safe zone is now 1080 × 1440, centered in the 9:16 story, so the top and bottom 240 px show only in a story. The Feed 3:4 preview crops the stage to the same band, the feed PNG is 1080 × 1440 and its file name uses `3x4`. Update the guide, preview notes, labels, manifest and README. Load the shared stylesheet as `kernel.css?v=8` and bump the cache to `storyline-v10`.

### 20:24 ET

- Change the feed post from 4:5 to 4:3 so a post needs no manual crop on Instagram. The feed safe zone is now 1080 × 810, centered in the 9:16 story, so the top and bottom 555 px show only in a story. The Feed 4:3 preview crops the stage to the same band, the feed PNG is 1080 × 810 and its file name uses `4x3`. Update the guide, preview notes, labels, manifest and README. Load the shared stylesheet as `kernel.css?v=7` and bump the cache to `storyline-v9`.

### 18:20 ET

- Load the shared helper script from `js.jao.life` as `https://js.jao.life/site.js?v=1`, allow `https://js.jao.life` in the content security policy, bump the cache to `storyline-v8` and update the README.

### 18:05 ET

- Make the preview panel on wide screens only as wide as the stage and its padding, centered in its column, so the dark panel no longer leaves empty space around the stage. On phones and tablets the panel still spans the column. Load the shared stylesheet as `kernel.css?v=6`, bump the cache to `storyline-v7` and update the README.

### 16:45 ET

- Make the page more compact: smaller masthead, title, studio bar, starter cards, editor, preview, downloads and shelf, with tighter gaps and padding and slightly narrower panels. Load the shared stylesheet as `kernel.css?v=5`, bump the cache to `storyline-v6` and update the README.

### 11:03 ET

- Make the big serif masthead title show at full size; a more specific `.brand` rule kept it at 24 px on phones. Load the shared stylesheet as `kernel.css?v=4` and bump the cache to `storyline-v5`.

### 10:58 ET

- Give the page a clearly new look: an ink masthead with a large serif title, studio bar and intro, a warm paper backdrop, an ink preview panel, cream editor and shelf cards, serif headings, field labels and textarea, round platform buttons, pill controls and a lime main download button. Wrap the header, studio bar and intro in one `.masthead` section.
- Change the light and dark colours and the `theme-color` meta tags. Update the manifest colours. Load the shared stylesheet as `kernel.css?v=3`, bump the cache to `storyline-v4` and update the README.

### 10:03 ET

- Load the shared stylesheet as `kernel.css?v=2` and bump the cache to `storyline-v3`, so the new studio look shows at once and browsers do not keep the old stylesheet. Update the README.

### 09:29 ET

- Give the page a new studio look: soft gradient backdrop, rounded card panels, pill segmented controls and buttons, restyled fields, platform icons, theme swatches and download buttons, and a gradient main action button. On wide screens the preview stays in view beside the editor.
- Update the light and dark colours and the `theme-color` meta tags. Bump the cache to `storyline-v2` and update the README.

### 09:05 ET

- Rename the site from Frame to Storyline at `storyline.jao.life`. Change the title, heading, manifest, meta tags, share links and README.
- Rename `frame.js` to `storyline.js`. Change the page hooks to `.page-storyline`, `.motion-off-storyline` and `.storyline-app`, the local storage keys to `storyline-draft-v1`, `storyline-look-v1` and `storyline-posts-v1`, and the PNG names to `storyline-`.
- Move the icons, share card and screenshots from `media.jao.life/frame/` to `media.jao.life/storyline/`. Set the cache to `storyline-v1`. The old `frame.jao.life` links stop working.

### 05:52 ET

- Set a limit of 500 characters on the update text. The field stops at 500 characters, pasted text is cut at 500, an opened shelf post is cut at 500, the counter reads `x / 500`, and the starter cards stay under the limit. Update the README and bump the page cache to `frame-v29`.

### 05:47 ET

- Make the picture box shrink first when the words are long, so the words keep a minimum size of 34 px on the canvas. The box still takes up to 58% of the safe zone height for short words and shrinks as far as 22% for long words. If the words still do not fit at the smallest box, they shrink more and the editor shows its small-text note. Update the hint text, README and the page cache to `frame-v28`.

### 05:32 ET

- Update the Updated date to December 24, 2026 and bump the page cache to `frame-v27`.

### 05:25 ET

- Show the picture whole in a rounded box above the words inside the 4:5 safe zone, in place of a cropped background behind the words. The box takes up to 58% of the safe zone height, keeps the picture's shape and is centred. The words shrink to fit the space below it.
- Bump the page cache to `frame-v26` and update the README.

### 05:11 ET

- Add a Picture control to the editor: Add a picture opens the file picker, and Change picture or Remove picture replaces or clears it. A JPEG, PNG, WebP or other image file up to 20 MB shows whole in a rounded box above the words, inside the 4:5 safe zone. The box takes up to 58% of the safe zone height, keeps the picture's shape and is centred, and the words shrink to fit the space below it. The picture shows in the preview, the saved shelf picture, the Share story image and both PNG downloads.
- The picture stays on this device and is never uploaded. It is not saved in the draft, My look or the shelf, and a starter card or an opened shelf post clears it. The page asks before it closes or reloads when a picture is added and the update field is empty.
- Bump the page cache to `frame-v25` and update the README.

## 2026-12-22

### 01:12 ET

- Point the Updates link in the footer and `404.html` at `updates.jao.life`, and update the Updated date to December 22, 2026.
- Bump the page cache to `frame-v24`.

## 2026-12-20

### 22:05 ET

- Load the shared helper script `https://css.jao.life/site.js` in the page head and allow `https://css.jao.life` in the content security policy. It adds the Auto, Light and Dark theme switch to the footer and handles the new Share this page button (the phone Share menu when there is one, otherwise it copies the page link).
- Replace the footer with the shared `.site-foot` block: an About this site note, the Updated date, the Share this page button and links to jao.life, Updates and the privacy policy.
- Add `404.html`, the shared not-found page.
- Keep `https://css.jao.life/site.js` in the service worker cache beside the shared stylesheet, and bump the page cache to `frame-v23`.
- Update the README.

### 18:55 ET

- Simplify the script: one look clean-up helper now serves the draft, My look and the shelf, and starter cards and shelf posts apply their look through the same helper. Remove the extra redraw before a shelf thumbnail and reuse the shelf save helper.
- Raise the phone context text in the preview to the 12 px text floor, so it matches the other small text on the page.
- Note the backdrop in the My look note.
- Refresh the install screenshots in the `media` repo to match, and bump the page cache to `frame-v22`.

### 18:48 ET

- Update the phone install screenshot label in `manifest.webmanifest` to match the new page: the starter cards and the Story 9:16 preview with the 4:5 safe zone. The install screenshots in the `media` repo now show the current page.

### 17:25 ET

- Add eight creator space features to Frame: a branded header mark, "your post studio" wording, five starter cards, saved My look, backdrop styles, a small label and highlight words, a Story/Feed preview switch with phone context, and a local Your shelf of recent posts with thumbnails.
- Rename the username label to handle. Keep the look, backdrop, saved look and shelf in this browser only, in `localStorage`. The draft still leaves out the update text, small label and highlight words.
- Draw the small label, the accent-colour highlight words and the Soft glow, Paper grain and Soft edge backdrops on the canvas, so they show in the exported PNG files. The label and highlight fields are not saved in the draft.
- Hide the phone context in the Feed 4:5 preview, and raise the segmented buttons to the 44 px touch target.
- Add `.page-frame` component rules to `css.jao.life/kernel.css` for the studio bar, starter cards, preview switch, context layer, ghost buttons and shelf. Bump the page cache to `frame-v21`.

### 10:20 ET

- New icons and share card for Frame. The tab icon and app icons now show the J ring around a laurel wreath with a sunny hill landscape, in place of the phone frame. Redraw `frame/favicon.svg`, `frame/favicon.ico`, `frame/icon-192.png`, `frame/icon-512.png`, `frame/apple-touch-icon.png` and `frame/og.png` in the `media` repo. The share card now shows the mark in a white tile next to the title. Update the icon notes in both READMEs.

## 2026-12-19

### 23:48 ET

- Use colon responsive class names on the Frame page, such as `min-w-900:order-1`, `min-w-600-max-w-899:max-w-min-100pct-340px`, `max-w-240:var-card-gap`, `light:shadow-2` and `motion-reduce:text`. The page looks the same. Bump the cache to `frame-v20`.

### 23:05 ET

- Share more duplicate utility classes in `css.jao.life/kernel.css`, so the Frame page and the username fields that the script adds use fewer class names and the shared stylesheet is smaller. The page looks the same. Bump the cache to `frame-v19`.

### 22:08 ET

- Share duplicate utility classes in `css.jao.life/kernel.css`, so the Frame page and the username fields that the script adds use fewer class names and the shared stylesheet is smaller. The page looks the same. Bump the cache to `frame-v18`.

### 21:49 ET

- Go back to one global utility-first stylesheet. Remove the local `page.css` file, put the Frame page styles in `css.jao.life/kernel.css` as utility classes, and load only the shared stylesheet. Give the username fields that the script adds the same utility classes as the static fields. Remove the page's own stylesheet from the content security policy and the service worker cache. Bump the cache to `frame-v17`.

### 20:47 ET

- Move the Frame page styles (`.page-frame`) into a local `page.css` file loaded after `kernel.css`. Allow the page's own stylesheet in the content security policy and keep it in the service worker cache. Bump the cache to `frame-v16`. The page looks the same.

### 19:10 ET

- Ask before the page closes or reloads when the update field has text, so an update is not lost by accident. The browser shows its own short message. With an empty update field, the page closes or reloads as before.
- Bump the page cache to `frame-v15`.

### 18:55 ET

- Stop saving the update text in the local draft, so the update field is empty when you come back. The theme, font, weight, align, footer, platform icons, usernames and Different username box still stay as you left them.
- Remove the update text from an older saved draft when it loads.
- Bump the page cache to `frame-v14`.

### 17:59 ET

- Add the tip card and the deadline banner to the bottom of the page. The banner strip sits under the tip card, and the tip dialog script loads only when you tap the card.
- Allow the banner and tip scripts, the tip dialog's inline styles, and the service worker's banner reset in the content security policy.
- Keep clear space at the end of the page for the dock and banner. Clear the banner's saved hide choice on each visit in the service worker, so the strip shows again.
- Bump the page cache to `frame-v13`.

### 12:51 ET

- Add a Share 9:16 PNG button that opens the phone's Share menu with the story image, so it is easy to save to Photos. The button shows when the browser can share files.
- Keep the Download buttons as the fallback. When the browser cannot share files, the Share button stays hidden and Download 9:16 PNG stays the main button. If the Share menu does not open, the story image downloads instead; closing the Share menu shows Share canceled.
- Bump the page cache to `frame-v12`.

### 12:07 ET

- Add per-icon usernames: tick Different username for an icon to show a username field for each selected icon. An empty field uses the footer text, and a username can be up to 40 characters.
- Draw each icon that has its own username as an icon and username pair after the icons that share the footer. The footer wraps to more lines when it does not fit on one line, and the update text gets less room.
- Keep the usernames and the box in the draft. Older drafts keep working.
- Bump the page cache to `frame-v11`.

### 11:44 ET

- Add YouTube, Snapchat, LinkedIn and Website icons to the footer. The footer now has 12 platform icons to pick from, and it can show all of them at once.
- Keep the footer inside the 88 px side padding when many icons share the row with a long footer text.
- Bump the page cache to `frame-v10`.

### 01:46 ET

- Show a short note under the update field when the fitted text is under 34 px on the 1080-wide canvas, which shows at about 12 px on a 390 px wide phone and is hard to read in the image. The note hides again when the text fits larger.
- Bump the page cache to `frame-v9`.

### 01:14 ET

- Remove the character limits and the Allow more than 500 characters box. The update now has no character limit, and a paste of any length stays whole.
- Shrink the text until every line fits the 4:5 safe zone, from 150 px down to 1 px, and below 1 px for very many line breaks. No line is cut and there is no ellipsis or cut note.
- Show the character count under Your update, such as `600 characters`.
- Keep the text of older drafts, including drafts over 500 characters.
- Bump the page cache to `frame-v8`.

### 01:04 ET

- Keep updates with many line breaks inside the 4:5 safe zone: the text can shrink below 20 px to 12 px, and lines that still do not fit are cut and end with an ellipsis. With the box off, the text can shrink below 34 px in the same way.
- Show a note under the update field when lines are cut, with the number of lines that fit.
- Turn on the Allow more than 500 characters box by itself when a paste takes the update past 500 characters.
- Bump the page cache to `frame-v7`.

## 2026-12-18

### 23:45 ET

- Add an Allow more than 500 characters box under the update field. It raises the limit to 2,000 characters, and the text can then shrink to 20 px to stay inside the 4:5 safe zone.
- Keep the box and the long text in the draft. Turning the box off cuts the text back to 500 characters.
- Show the active limit in the counter, such as `0 / 2000`.
- Bump the page cache to `frame-v6`.

### 23:37 ET

- Add the Remembrance theme: deep slate `#1b1d2a` with soft ivory text `#f3f1ec` and a candle-gold accent `#e6c07b`.
- Add its swatch to the Theme row and note the six themes in the README.
- Bump the page cache to `frame-v5`.

### 23:25 ET

- Let the platform icons be multi-select: tap several to put more than one icon in the footer, and tap one again to remove it. None clears them all.
- Keep a single icon from an earlier draft when it is restored.
- Draw the selected icons in a row before the footer text, with the text and icons scaled to fit together.
- Bump the page cache to `frame-v4`.

### 23:14 ET

- Add a platform icon option to the footer: none, Instagram, TikTok, X, Threads, Facebook, Bluesky, GitHub or Twitch. The icon draws on the canvas before the footer text, or alone, in the theme accent colour, and stays in the draft.
- Use the same icon vectors as the link cards on jao.life, inline in the page, so the tool adds no new request and still works offline.
- Bump the page cache to `frame-v3`.

### 17:01 ET

- Load the shared stylesheet at `css.jao.life/kernel.css` instead of the local `frame.css`, and move the Frame styles into `kernel.css` under `.page-frame`.
- Allow that stylesheet in the content security policy.
- Keep the shared stylesheet in the browser for offline use, and bump the page cache to `frame-v2`.

### 16:41 ET

- Publish Frame at frame.jao.life: write a text update that stays inside the 4:5 feed safe zone of a 9:16 story frame, and download both sizes as PNG.
- Add the web manifest, `CNAME`, README and this changelog.
- Load the tab icon and app icons from `media.jao.life/frame/`, and add the share card.
- Add phone and desktop install screenshots to the web manifest.
