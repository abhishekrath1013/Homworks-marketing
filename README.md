# Homworks marketing landing page

A single static page, built from `Landing-QR.pdf` (it replaced `Landing-HM.pdf`). It is separate from the main website: its own folder, repository and Vercel project. No build step.

## Preview

    python -m http.server 8010

Then open http://localhost:8010/

## Deploy on Vercel

Import the repository, choose **Other** as the framework preset, and leave the build command and output directory empty.

## Settings: `assets/js/config.js`

| Setting | What it does |
|---|---|
| `leadEndpoint` | URL that receives enquiry form submissions as a POST (a form service or a Google Apps Script). It must allow requests from this site. While empty, the form opens WhatsApp with the details filled in, and the visitor presses Send. |
| `whatsapp` | Number used for the WhatsApp hand-off. |
| `social` | Footer icon links. Empty icons are not clickable. |
| `videos` | `factory` plays over the factory photo; while empty, there is no play button, and adding the video brings it back. `story` is the testimonial video (a home walkthrough for now). |

Fields sent to `leadEndpoint`: `name`, `phone`, `email`, `city`, `need`, `page`, plus any `utm_*`, `gclid` and `fbclid` values from the ad link.

After a submission succeeds, the page fires a `lead:sent` event on `document`. Attach ad conversion tags to it.

## To do before running ads

- Set `leadEndpoint` and send one test enquiry.
- Add the factory video (its play button then appears by itself) and the real testimonial video.
- Confirm the "1000+ finishes" figure.
- Add the terms for the "free*" asterisk. The design has none.
- Once the final address is known, make `og:image` in `index.html` a full URL so link previews show the picture.
- Add analytics and ad pixels if needed. None are installed.

## Files

    index.html                 page markup
    assets/css/style.css       styles; desktop sizes are the 1776px design scaled by --u
    assets/js/main.js          form, room cards and showcase, guide cards, testimonials
    assets/js/rooms-data.js    what the showcase shows for each room card
    assets/js/glass.js         liquid glass effect (see below)
    assets/js/guide-data.js    text for the 16 guide cards
    assets/img, assets/video   images and the walkthrough video

Links in the header and footer point to the main website (`https://homworks-website.vercel.app/`). Update them in `index.html` if its address changes.

## Liquid glass

Any element with the `glass` class and a `data-glass` attribute becomes liquid glass: the form panel and the video buttons. `glass.js` draws a displacement map to the element's size and corners and applies it with `backdrop-filter: url(#...)`, following <https://www.ekino.fr/publications/liquid-glass-in-css-and-svg/>.

Only Chromium browsers (Chrome, Edge, Android Chrome) bend the background. Safari (including every iPhone browser) and Firefox show frosted glass instead.

Tune one element with `data-glass="bezel:30;bend:48;blur:2;fringe:.07"`: rim width, how far the rim bends, frosting, and colour fringe.
