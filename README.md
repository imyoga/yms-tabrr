# yms-tabrr

A minimal Chrome extension that replaces the new tab page with a full-viewport shortcut grid.

## Features

- **Full-viewport grid** — shortcut slots cover the entire new tab page (default 12×6)
- Hover any empty cell to reveal **+** and add a shortcut (name + URL); toggle with the button above settings (bottom-right)
- Filled slots show the site favicon (with letter fallback) and label
- Hover a filled slot to remove it with **×**
- **Settings** (bottom-right button):
  - **Appearance** — background color and optional background image
  - **Layout** — columns (3–16) and rows (2–12); cells scale to fill the screen
  - **Shortcuts** — box style (border, radius, padding) and label style (size, color) with live preview
  - **Behavior** — single-click or double-click to open; toggle add-on-hover
- Shortcuts and settings persist via `chrome.storage.local`

## Install (load unpacked)

1. Open `chrome://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked**
4. Select this folder (`yms-tabrr`)
5. Open a new tab — the full grid should appear

## Usage

1. Hover any empty grid cell until **+** appears
2. Click to open the add dialog
3. Enter a name and URL (e.g. `GitHub` and `github.com`)
4. Click **Save**
5. Click (or double-click, per settings) the shortcut to open it in a new tab
6. Use the **settings** button (bottom-right) to customize appearance, layout, shortcut style, and behavior

## Grid resize behavior

Shortcuts are stored by slot index. If you shrink the grid, shortcuts in hidden slots are kept in storage and reappear when you expand the grid again.

## Project structure

```text
yms-tabrr/
  manifest.json
  newtab.html
  css/
    main.css          # entry stylesheet
    tokens.css        # design tokens
    base.css
    grid.css
    fab.css
    controls.css
    modals.css
    settings.css
  js/
    main.js           # entry script
    constants.js
    utils.js
    storage.js
    grid.js
    modals.js
    settings-ui.js
```

## Notes

- Only one extension can override the new tab page at a time
- New tab override does not apply in Incognito unless the extension is allowed there
- Favicons are loaded from Google's favicon service based on each shortcut URL
