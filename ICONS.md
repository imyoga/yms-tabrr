# Brand icons

This extension bundles [Simple Icons](https://simpleicons.org/) for offline shortcut icons.

## Browse icons

- **SVG files:** `assets/icons/brands/{slug}.svg` (e.g. `github.svg`, `youtube.svg`)
- **Search index:** `assets/icons/icon-index.json` — maps slugs, titles, and domains

## Rebuild after updating simple-icons

```bash
npm install
npm run build:icons
```

Then reload the extension in `chrome://extensions`.

## Icon resolution order

1. Custom uploaded image (per shortcut)
2. Manually picked brand slug
3. Auto-match from URL domain
4. Auto-match from shortcut name
5. Letter fallback
