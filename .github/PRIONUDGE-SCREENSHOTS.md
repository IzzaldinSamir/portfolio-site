# PrioNudge captures

Real captures of the Windows app (v0.1.33) with sample data, one set per language. Each view has a dark and a light image, and CSS shows the one that matches the page theme. The set is complete.

The app has no Arabic interface, so the Arabic page shows the English captures and says so above them. Do not translate or mirror a capture.

| View on the page | File | Size |
|---|---|---|
| One next action, wide window | `today` and `today-1240` | 2480 × 1550 and 1240 × 776 |
| One next action, narrow window | `next` | 844 × 1134 (EN), 844 × 1170 (RO) |
| Quick capture | `capture` | 1016 × 500 |
| Full history | `history` | 1520 × 1360 |
| Full history on phones, cut from the wide image | `history-narrow` | 764 × 920 |

File names are `prionudge-{view}-{dark|light}-{en|ro}.{hash}.webp`.

- The dark images and both `next` pairs are unmodified copies of the images on prionudge.com.
- The other light images were captured on 26 December 2026 from the isolated v0.1.33 test package, with the same sample data, window sizes and crops. Dark images taken in the same run came out byte for byte the same as the published ones.

## Replacing them

- Use a demo database, never a personal one. The app opens the file named in `PRIONUDGE_DB_PATH` instead of the real one.
- Capture dark and light together, with the same data, window size, crop and scroll position, so nothing moves when a visitor changes theme.
- Set the theme in the app itself. Never invert or recolour a capture.
- `next` is the Windows app in a narrow window, not the web app. Do not put it in a phone frame.

Save new files with `00000000` as the hash, point the English and Romanian pages at them, and the Arabic page at the English files (`today` also has a `srcset`), then run `python .github/scripts/verify_site.py --rehash`. It fills in the hashes, and fails if a slot shows the wrong theme or language.
