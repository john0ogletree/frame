# frame.jao.life

A place to write a text update for Instagram at [frame.jao.life](https://frame.jao.life). The update sits in the 4:5 safe zone of a 9:16 story frame.

## What this is

Four files: `index.html`, `frame.js`, `sw.js` and `manifest.webmanifest`. Its styles come from the shared stylesheet at [css.jao.life/kernel.css](https://css.jao.life/kernel.css), like the other sites; the Frame styles live in the `css` repo under `.page-frame`. The script draws the update on a canvas in the browser and makes the PNG files there; nothing is uploaded and there is no server. It has no build step, no npm, no cookies, no tracking and no API keys. The only requests to another site are for that stylesheet, the tab icon and the app icons, the banner script from `banner.jao.life`, and the tip dialog from `tip.jao.life` when someone taps the tip card. A strict content security policy allows those scripts, the page's own script, worker and manifest, inline styles for the tip dialog, images from `media.jao.life` and data URLs, and one small inline banner reset from the service worker. Footer links go to `jao.life` and the privacy policy at `privacy.jao.life`. The tab icon, app icons and share card are in the `media` repo, served at `media.jao.life`, at `frame/favicon.svg`, `frame/icon-192.png`, `frame/icon-512.png`, `frame/apple-touch-icon.png` and `frame/og.png`. The SVG tab icon follows the light or dark setting of the device; the app icons stay black on white. A web manifest lets a visitor add the tool to a phone home screen and open it full screen, with a preview of the page in the install prompt. A service worker keeps the page, its script and that stylesheet in the browser, so the tool opens and works with no network.

## How it works

The story canvas is 1080 × 1920 (9:16). The 4:5 feed safe zone is 1080 × 1350, centered, so the top and bottom 285 px show only in a story. Text stays inside the safe zone, with 88 px side padding and 92 px top and bottom padding. The text size starts at 150 px and shrinks to fit the zone, down to 1 px, and below 1 px for very many line breaks, so every line shows. The guide on screen dims the top and bottom areas; the exported files have no guide. There are six themes — Night, Paper, Moss, Sun, Plum and Remembrance — three system fonts, bold or regular weight, left or center align and an optional footer of up to 60 characters. The footer can have one or more platform icons: Instagram, TikTok, X, Threads, Facebook, Bluesky, GitHub, Twitch, YouTube, Snapchat, LinkedIn and Website. Tap the buttons to pick several, or None to clear them. The icons draw in the theme accent colour before the footer text, or alone, and the vectors sit in the page like the link card icons on jao.life, so the tool still makes no new request. Each selected icon can have its own username: tick Different username for an icon to show a field for each selected icon. An empty field uses the footer text, and a username can be up to 40 characters. An icon with its own username draws as its own icon and username pair after the icons that share the footer, and the footer wraps to more lines when it does not fit on one line. The update has no character limit, and no line is cut: the text shrinks until all of it fits the zone. When the fitted text is under 34 px on the 1080-wide canvas, about 12 px on a 390 px wide phone, a short note under the update field says it is very small in the image. The counter shows the number of characters, and the text stays in the draft. An older draft keeps its text, including text over 500 characters. At the bottom of the page is a fixed dock: the tip card sits above the deadline banner, and the banner script from `banner.jao.life` adds the strip under the card. The tip dialog script from `tip.jao.life` loads only on the first tap of the card. The page keeps clear space at the end for the dock, and the service worker clears the banner's saved hide choice at the start of each visit, so the strip shows again. On a phone browser that can share files, a Share 9:16 PNG button opens the phone's Share menu with the story image, so it is easy to save to Photos. Browsers that cannot share files hide that button, and the Download buttons stay as the fallback. If the browser stops the Share menu from opening, the story image downloads instead; closing the Share menu does nothing. The 9:16 PNG is the full canvas; the 4:5 PNG is the crop from y=285 to y=1635. The draft stays in this browser only, in `localStorage`.

## Share card

<img src="https://media.jao.life/frame/og.png" width="520" alt="The share card for the page">

This is `frame/og.png` in the `media` repo, 1200 × 630. It is the image that other sites show when a link to frame.jao.life is shared.

## Files

- `index.html` — the page.
- `frame.js` — draws the update on the canvas, fits the text, saves the draft and makes the PNG files.
- `sw.js` — keeps the page, its script and the shared stylesheet for offline use, and clears the banner's saved hide choice. The cache is named `frame-v13`; change that name when the page changes in a way the old copy must not keep.
- `manifest.webmanifest` — the name, colours, app icons and screenshots used when the page is added to a home screen.
- `CNAME` — the subdomain name for GitHub Pages.

The sites have no build step and no npm.
