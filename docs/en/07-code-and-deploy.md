# 07 · Code, running and deployment

**English** · [العربية](../ar/07-code-and-deploy.md)

## File structure

```
WB-Pixel_Simulator_Web/
├── index.html               The page and all interface elements
├── style.css                Styling (LTR and RTL, mobile responsive)
├── script.js                UI wiring: sections, 3D model, plots, protocol, saving, export
├── WB-Pixel_Converter.js    The paper's colour table: S ↔ RGB, and the 801 levels
├── WB-Pixel_Metrology.js    Physics and colour science: spectrum, absorption, solver, CIE, ΔE
├── WB-Pixel_Charts.js       Plot engine (Canvas and SVG)
├── WB-Pixel_Model.js        Builds the 3D pixel and array model
├── WB-Pixel_Lab.js          Tests, report, CSV, BibTeX, audit log
├── WB-Pixel_I18n.js         Languages: dictionary, translation patterns, language button
├── WB-Pixel_Tour.js         Getting started: tour, full check, glossary, test plan
├── CODE-LICENSE.txt         MIT licence for the code files
├── README.md                English README
├── README.ar.md             Arabic README
├── docs/
│   ├── LICENSE.txt          CC BY 4.0 licence for the documentation
│   ├── en/                  This documentation (English)
│   └── ar/                  The same documentation (Arabic)
└── assets/
    ├── images/logo.ico      The logo (CC BY 4.0)
    ├── fonts/               IBM Plex Sans Arabic and IBM Plex Mono (OFL)
    └── three/               three.js and OrbitControls (MIT)
```

## Dependencies

Nothing from the internet. All libraries and fonts are local inside `assets/`, so the site works offline once loaded. three.js is loaded through an `importmap` in `index.html`.

## Running locally

The code uses ES modules (`import`), which browsers block when a file is opened directly (`file://`). Run a simple server from inside the folder with any of these:

**Python**
```
python -m http.server 8000
```

**Node.js**
```
npx serve .
```

**VS Code**: the Live Server extension, then “Open with Live Server”.

Then open `http://localhost:8000`.

## Deploying to GitHub Pages

1. Upload the folder's contents to a GitHub repository (files at the root, `index.html` at the top level).
2. **Do not upload** the `.claude` folder if present; it is a local development tool only.
3. In the repository: Settings → Pages → Source: Deploy from a branch → main → /(root) → Save.
4. After a minute or two the site runs at `https://<username>.github.io/<repository>/`.

All paths in the code are relative (such as `assets/images/logo.ico`), so it works inside a sub-folder on GitHub Pages without changes.

### Tab icon
The icon is defined in `index.html`:
```html
<link id="favicon" rel="icon" type="image/x-icon" href="assets/images/logo.ico">
```
If another icon appears after deployment, the cause is usually the browser cache: press Ctrl+Shift+R or try a private window. If the icon path is wrong, the browser asks the domain root for `favicon.ico` and shows whatever it finds there.

## The two languages

- Source strings in the code are Arabic. `WB-Pixel_I18n.js` holds an Arabic → English dictionary and patterns for strings that contain numbers.
- In English mode every string on the page is translated at load, and a `MutationObserver` translates any text that appears later. Plot text is translated inside `WB-Pixel_Charts.js` before drawing.
- Long strings containing markup (the methods notes) have two complete versions in `script.js`.
- **To add a new string**: write it in Arabic in the code as usual, then add a line to the `EN` dictionary in `WB-Pixel_I18n.js`. If you forget, it appears in Arabic in the English interface, which is easy to spot.
- The language is stored in `localStorage` under the key `wbp-lang`, and a small script in the page head sets the direction before rendering so the page does not flash.

## Storage and privacy

- The session is saved in `localStorage` inside the visitor's browser only (key `wbp-console-v3`).
- Analysed images never leave the device.
- No analytics, no tracking, no external network requests.

## Compatibility

- Needs a modern browser with ES modules and `importmap`. We tested it in Chromium browsers only (Edge). It should work in current Firefox and Safari, but we have not tried them, nor a real phone.
- The 3D view needs WebGL2; without it every other section still works and a fallback message appears.
- The interface is responsive: a side control panel beside the view on wide screens, and a single column with a horizontal section strip below 1080 px and on phones.

## Licences

| Part | Licence | File |
|---|---|---|
| The ten code files | MIT | `CODE-LICENSE.txt` |
| This documentation | CC BY 4.0 | `docs/LICENSE.txt` |
| Logo | CC BY 4.0 | `assets/images/logo.ico.LICENSE.txt` |
| IBM Plex fonts | SIL OFL 1.1 | `assets/fonts/*/OFL.txt` |
| three.js | MIT | `assets/three/LICENSE` |

All third-party material and notices: `THIRD-PARTY-NOTICES.txt`.

Code copyright: © 2026 Mohammed Haider Abduljabbar.
