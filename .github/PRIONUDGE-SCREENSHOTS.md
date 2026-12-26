# PrioNudge captures

Real captures of the Windows app (v0.1.33) with sample data, one set per language. They are unmodified copies of the finished images on prionudge.com, so the two sites always show the same app.

Each view has a dark slot and a light slot, and CSS shows the one that matches the page theme. Light slots borrow the dark capture until a real light one exists.

| View on the page | File here | Source in `prionudge-site/assets/img/{en,ro}/` | Dark | Light |
|---|---|---|---|---|
| One next action, wide window | `today` (+ `today-1240`) | `today.webp`, `today-1240.webp` | yes | **missing** |
| One next action, narrow window | `next` | `next-dark.webp`, `next-light.webp` | yes | yes |
| Quick capture | `capture` | `capture.webp` | yes | **missing** |
| Full history, wide | `history` | `history.webp` | yes | **missing** |
| Full history, narrow (phones) | `history-narrow` | `history-phone.webp` | yes | **missing** |

Missing: 4 light views × 2 languages = **8 files**, plus the light `today-1240` pair for the smaller desktop size.

## Capturing the missing ones

- Same app version, sample data, window size, crop and scroll position as the dark file, so nothing moves when a visitor changes theme.
- Set the theme in the app itself. Never invert or recolour a capture.
- Sizes: `today` 2480 × 1550 and 1240 × 776, `capture` 1016 × 500, `history` 1520 × 1360, `history-narrow` 764 × 920.
- The narrow captures are the Windows app in a narrow window, not the web app. Do not put them in a phone frame.

## Adding them

1. Save as `assets/img/prionudge-{view}-light-{en|ro}.00000000.webp`.
2. In `index.html` and `ro/index.html`, point the matching `shot--light` image at the new name. For `today`, also update its `srcset`.
3. Run `python .github/scripts/verify_site.py --rehash`. It fills in the hashes, and fails if a slot shows the wrong theme or language, or if a light file exists but is not used.
