# yms-tabrr

A minimal Chrome extension that replaces the new tab page with a full-viewport shortcut grid.

## Features

- **Full-viewport grid** — shortcut slots cover the entire new tab page (default 12×6)
- Hover any empty cell to reveal **+** and add a shortcut (name + URL); toggle with the button above settings (bottom-right)
- Filled slots show **bundled brand icons** from [Simple Icons](https://simpleicons.org/) (offline, no network), with letter fallback
- Auto-match icons from URL domain or shortcut name; search 3,000+ brands or upload a custom image
- Hover a filled slot to **edit** (pencil), **remove** (×), or **drag** to reorder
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
3. Enter a name and URL (e.g. `GitHub` and `github.com`) — icon auto-matches when possible
4. Optionally search brand icons or upload a custom image
5. Click **Save**
6. Click (or double-click, per settings) the shortcut to open it in a new tab
7. Hover a shortcut and click the pencil to edit name, URL, or icon
8. Use the **settings** button (bottom-right) to customize appearance, layout, shortcut style, and behavior

## Brand icons

Icons are bundled locally under `assets/icons/brands/`. See [ICONS.md](ICONS.md) for how to browse slugs and rebuild the icon pack.

```bash
npm install
npm run build:icons
```

## Grid resize behavior

Shortcuts are stored by slot index. If you shrink the grid, shortcuts in hidden slots are kept in storage and reappear when you expand the grid again.

## Project structure

```text
yms-tabrr/
  manifest.json
  newtab.html
  assets/icons/       # bundled brand SVGs + icon-index.json
  scripts/
    build-icons.js    # copies simple-icons into assets/
  css/
    main.css          # entry stylesheet
    ...
  js/
    main.js           # entry script
    icons.js          # offline icon resolution
    icon-picker.js    # icon search / upload UI
    ...
```

## Notes

- Only one extension can override the new tab page at a time
- New tab override does not apply in Incognito unless the extension is allowed there
- Unknown sites fall back to a letter initial; use the icon picker or upload a custom image
