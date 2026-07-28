# yms-tabrr

A minimal Chrome extension that replaces the new tab page with a full-viewport shortcut grid.

## Features

- **Full-viewport grid** — shortcut slots cover the entire new tab page (default 12×6)
- Hover any empty cell to reveal **+** and add a shortcut (name + URL); toggle with the button above settings (bottom-right)
- Filled slots show the site favicon and label
- Hover a filled slot to remove it with **×**
- **Settings** (bottom-right button):
  - **Background** — viewport background color and optional background image
  - **Grid** — columns (3–16) and rows (2–12); cells scale to fill the screen
  - **Shortcuts** — border color, border radius, padding, font size, and font color for filled shortcuts
  - **Click behavior** — single-click or double-click to open shortcuts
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
6. Use the **settings** button (bottom-right) to customize background, grid size, shortcut style, and click behavior

## Grid resize behavior

Shortcuts are stored by slot index. If you shrink the grid, shortcuts in hidden slots are kept in storage and reappear when you expand the grid again.

## Files

| File | Purpose |
|------|---------|
| `manifest.json` | Extension manifest (MV3, new tab override) |
| `newtab.html` | New tab page, add-shortcut modal, settings modal |
| `newtab.css` | Full-viewport grid and UI styles |
| `newtab.js` | Storage, settings, rendering, interactions |

## Notes

- Only one extension can override the new tab page at a time
- New tab override does not apply in Incognito unless the extension is allowed there
- Favicons are loaded from Google's favicon service based on each shortcut URL
