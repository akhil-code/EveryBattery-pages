# EveryBattery Pages

The product site and app privacy policy for EveryBattery on iPhone, iPad and Mac.

GitHub Pages publishes the root of `main` directly. The custom domain and `/privacy/` route are used by installed copies of EveryBattery and its App Store privacy metadata.

- [Home](https://everybatteryapp.url2.at/)
- [Privacy policy](https://everybatteryapp.url2.at/privacy/)
- Support: [solocoderdev@gmail.com](mailto:solocoderdev@gmail.com) or [GitHub issues](https://github.com/akhil-code/EveryBattery-pages/issues)

## Home page

The home page is plain HTML, CSS and JavaScript with no build step.

| File | What it holds |
|---|---|
| `index.html` | Page content |
| `assets/home.css` | Styles for the home page (the privacy page keeps using `assets/site.css`) |
| `assets/home.js` | Scroll reveals, the light/Pastel Night switch, the How it works diagram, the alert and fresh-reading demos, and the sideways screen tour |
| `assets/screens/` | App screens as WebP, rendered from the app design boards at 2x |
| `assets/fonts/` | Plus Jakarta Sans, Inter and Instrument Serif (Latin subsets, SIL Open Font License, see `OFL.txt`) |
| `assets/icon-light.svg` | The outlet icon, used everywhere on the page. On Cue Yellow, add an ink ring in CSS |
| `assets/icon-dark.svg` | Dark version of the outlet icon. Not used on the page |
| `assets/og-card.png` | 1200 × 630 image for link previews |

Readings and names on the page (Sam, Alex) are examples. The page respects Reduce Motion and works without JavaScript; the interactive demos then stay in their starting state.

GitHub Pages lets browsers cache files for 10 minutes. When you change `assets/home.css` or `assets/home.js`, bump the `?v=` date on their tags in `index.html` so visitors don't get new HTML with an old stylesheet or script.

To preview locally, run `python3 -m http.server` in this folder and open http://localhost:8000.

## Launch day

1. In `index.html`, put the App Store link in `data-app-store-url` on the `<body>` tag. Every "Coming soon" badge then becomes a "Download on the App Store" link, and text marked `data-launch-text` (the closing line and the first FAQ answer) switches to its launch wording.
2. Apple's guidelines ask for the official badge artwork. Download the black "Download on the App Store" badge from Apple's marketing resources and swap it into the two `.store-badge` elements if you want the official badge instead of the text pill.
3. Add the Smart App Banner to `<head>`: `<meta name="apple-itunes-app" content="app-id=YOUR_APP_ID">`.
4. Update the "Coming soon" wording in the `<meta name="description">` and `og:description` tags, and re-export `assets/og-card.png` if the preview should drop "Coming soon".
