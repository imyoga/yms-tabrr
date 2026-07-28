# yms-tabrr

A minimal Chrome extension that replaces the new tab page with a shortcut grid.

## Features

- Invisible 5×2 grid of shortcut slots
- Hover an empty slot to reveal **+** and add a shortcut (name + URL)
- Filled slots show the site favicon and label
- Single click opens the shortcut in a new tab
- Hover a filled slot to remove it with **×**
- Shortcuts persist via `chrome.storage.local`

## Install (load unpacked)

1. Open `chrome://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked**
4. Select this folder (`yms-tabrr`)
5. Open a new tab — the custom grid should appear

## Usage

1. Hover an empty grid cell until **+** appears
2. Click to open the add dialog
3. Enter a name and URL (e.g. `GitHub` and `github.com`)
4. Click **Save**
5. Click the shortcut to open it in a new tab

## Files

| File | Purpose |
|------|---------|
| `manifest.json` | Extension manifest (MV3, new tab override) |
| `newtab.html` | New tab page markup |
| `newtab.css` | Grid and modal styles |
| `newtab.js` | Storage, rendering, and interactions |

## Notes

- Only one extension can override the new tab page at a time
- New tab override does not apply in Incognito unless the extension is allowed there
- Favicons are loaded from Google's favicon service based on each shortcut URL
