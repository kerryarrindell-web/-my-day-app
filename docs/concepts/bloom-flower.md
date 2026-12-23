# Bloom flower (preview only)

A test of the flower redesign inside the real app. Not approved for release, and not merged.

- `bloom-flower.css` replaces the inline styles, `my-day-v11.css`, `bloom-themes.css` and `bloom-christmas.css`.
- `bloom-flower.js` replaces the screens and motion. Saving, parsing, reminders and backups still come from `index.html`.
- Saved data keeps the same key and shape (`myday-v1`).
- Removed from the look: opening film, Christmas garlands, glass effects. The Home check-in now lives under Me.
- Before any release: rewrite the older browser tests that look for the old layout, remove the replaced code and files, and test on a real phone.
