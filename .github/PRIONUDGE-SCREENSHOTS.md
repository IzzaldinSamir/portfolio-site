# PrioNudge captures

Twelve real captures: 3 screens × 2 devices × 2 app themes. Six exist, all of the dark app and all due for a refresh. No light captures exist yet, so the light slots borrow the dark files.

| Screen | Windows, dark | Windows, light | Phone, dark | Phone, light |
|---|---|---|---|---|
| Today | replace | **missing** | replace | **missing** |
| Quick capture | replace | **missing** | replace | **missing** |
| Tracker | replace | **missing** | replace | **missing** |

## Capturing

- **Windows app:** one window size for all six, 16:10, at least 1920 × 1200 pixels. (Current files are 1600 × 1000; Quick capture is 1440 × 990 and is cropped to fit.)
- **Phone web app:** a 390 × 620 viewport at 3×, giving 1170 × 1860 pixels. (Current files are 780 × 1240.)
- **Theme:** switch the app's own theme. The web app starts dark even when the system prefers light, so set it by hand. Never invert or recolour a capture.
- **Pairs must match:** the same tasks, dates, selected row and scroll position in light and dark, so nothing jumps when a visitor changes theme.
- **Sample data only**, and one data set throughout.
- Keep the lossless PNG originals; the site uses WebP.

## Adding them

1. Convert to WebP and save as `assets/img/prionudge-{today|capture|tracker}[-mobile]-{light|dark}.00000000.webp`. Delete any file being replaced.
2. In `index.html` and `ro/index.html`, point the matching `<picture class="shot shot--light">` or `shot--dark` at the new names, and update `width` and `height`.
3. Run `python .github/scripts/verify_site.py --rehash`. It fills in the hashes, and fails if a slot shows the wrong theme or the two editions differ.
