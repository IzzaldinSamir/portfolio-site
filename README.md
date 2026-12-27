# Izz al-Din Samir — Engineering Portfolio (`ezzulddin.com`)

> Zero-framework, dual-theme, bilingual (`EN` / `RO`) engineering portfolio for **Izz al-Din Samir**, deployed globally on Cloudflare Pages.

🌐 **Live Production:** [ezzulddin.com](https://ezzulddin.com/) · [ezzulddin.com/ro/](https://ezzulddin.com/ro/)

---

## Architecture & Engineering Highlights

- **Zero-Build Static Architecture:** Semantic HTML5, modular vanilla CSS custom-property tokens, and lightweight progressive-enhancement JavaScript—no bundler, no runtime API calls, and zero third-party scripts.
- **Hardened Content-Security-Policy:** Eliminates `'unsafe-inline'` across both `script-src` and `style-src` (`default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; connect-src 'none'`), paired with HSTS, `Cross-Origin-Opener-Policy: same-origin`, `X-Frame-Options: DENY`, and `X-Content-Type-Options: nosniff`.
- **Self-Hosted Licensed Variable Typography:** `Newsreader` for display and `Schibsted Grotesk` for everything else, each one WOFF2 variable subset that covers English and Romanian, under the SIL Open Font License 1.1 (`assets/fonts/OFL-1.1.txt`), with metric-matched fallbacks to prevent layout shifts and third-party font requests.
- **Content-Addressed Immutable Assets:** Every CSS, JS, WOFF2, AVIF, WebP, and PNG file under `/assets/` carries an 8-character SHA-256 content hash for safe 1-year `immutable` edge caching.
- **One Idea, Two Themes:** whatever is broken slips out of line. The page opens on two optical fibre ends that sit slightly apart and closes on the same fibre, spliced. The drill diagrams, the 404 pages, the icon and the social cards follow the same rule, in warm greys and one heather violet. Light and dark respect `prefers-color-scheme` with zero-FOUC persistence and full no-JavaScript fallback.
- **Bilingual EN / RO Parity:** Complete English (`/`) and Romanian (`/ro/`) editions with reciprocal `hreflang` annotations, localized `Schema.org` structured data, and localized `/404.html` / `/ro/404.html` routes.

---

## Repository Layout

```text
├── index.html                    # English engineering portfolio
├── 404.html                      # English fallback error page
├── ro/
│   ├── index.html                # Romanian engineering portfolio (/ro/)
│   └── 404.html                  # Romanian fallback error page
├── assets/
│   ├── css/site.<hash>.css       # The whole design, light and dark
│   ├── js/theme-init.<hash>.js   # Zero-FOUC external theme initializer
│   ├── js/site.<hash>.js         # Progressive enhancement (tabs, PR filter, theme, copy)
│   ├── fonts/                    # Newsreader and Schibsted Grotesk WOFF2 + OFL-1.1.txt
│   └── img/                      # Fibre renders, EN/RO product captures, icon, social cards
├── .github/
│   ├── fibre/                    # Path tracer and encoder behind the fibre images
│   ├── PRIONUDGE-SCREENSHOTS.md  # Which product captures are needed, and how to add them
│   ├── scripts/verify_site.py    # Zero-dependency verification & asset rehash tool
│   └── workflows/verify.yml      # Runs the check on Linux and Windows
├── .well-known/security.txt      # RFC 9116 vulnerability disclosure endpoint
├── .gitattributes               # LF everywhere, so asset hashes match on Windows
├── _headers                      # Cloudflare Pages security & immutable cache headers
├── favicon.svg                   # The mark: a serif I, cut and out of line
├── llms.txt                      # Machine-readable engineering summary
├── robots.txt                    # Search & AI crawler policy
├── site.webmanifest              # Web app manifest metadata
├── sitemap.xml                   # Canonical EN & RO sitemap with xhtml:link hreflang
└── SECURITY.md                   # Security reporting policy
```

---

## Local Preview & Maintenance

### 1. Serve Locally

From the repository root, start a local HTTP server:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000/` (English) and `http://127.0.0.1:8000/ro/` (Romanian).

### 2. Automated Verification & Updating Content-Hashed Assets

After editing any HTML, CSS, JavaScript, or asset file, run the zero-dependency verification tool:

```sh
# Recompute SHA-256 filename hashes after modifying any file under assets/
python3 .github/scripts/verify_site.py --rehash

# Run full integrity check (hashes, strict CSP compliance, EN/RO parity, links, JSON-LD, sitemap)
python3 .github/scripts/verify_site.py
```

For the browser checks, use installed Microsoft Edge and the fibre renderer's verified Playwright Core version. Run these commands from the repository root in an isolated checkout. No browser download or production connection is required.

```sh
npm install --no-save --ignore-scripts playwright-core@1.66.1
node .github/scripts/browser.cjs
```

The Windows CI job runs the same tests through the shared protected launcher. The suite serves the local pages with their CSP, simulates clipboard denial and delays image responses. A guard mismatch must stop the run.

### 3. Keeping the merged count true

The PR rows inside `#full-oss-ledger` are the only source for the merged count. When a contribution is merged:

1. Change the row's `data-tags` from `open` to `merged` (or add a row) in `index.html` and `ro/index.html`, and update its visible status.
2. Update the hero, open-source introduction, meta, Open Graph and Person descriptions, plus the totals and status in `llms.txt`.
3. Run `python3 .github/scripts/verify_site.py --check-upstream`, then update the "checked against GitHub" date.

The normal check fails when any displayed number disagrees with the ledger. The `Verify site` workflow also compares the ledger with GitHub every Monday and fails if a row is out of date. A PR counts as merged when GitHub marks it merged, or when a maintainer's merged PR carried its commit (listed in `CARRIED_BY`).

### 4. PrioNudge captures follow the theme and the language

Every view has a dark and a light image in the page's own language. When the theme changes, visible frames keep their previous capture until the next one has decoded. [`.github/PRIONUDGE-SCREENSHOTS.md`](.github/PRIONUDGE-SCREENSHOTS.md) lists the files and how to replace them. The check fails if a page shows the wrong theme or language.

### 5. The fibre

The hero shows the fibre broken and the contact section shows it spliced, each with a light and a dark image. Wide screens get 1920 or 3840 px AVIF, phones get their own closer framing, and older browsers get WebP. The images are renders made by the path tracer in [`.github/fibre`](.github/fibre/README.md), which also explains how to change them.

The About section draws a third, straight fibre in CSS. A straight cylinder looks the same along its whole length, so its shading is one vertical gradient with stops taken from the masters. It runs from Baghdad to Bucharest: the great-circle distance is 1,999 km, and light in glass (group index about 1.468) needs 9.8 ms for that. The caption rounds both numbers and says that a real cable route would be longer. The light crosses once, 200 times slower. With reduced motion or without JavaScript the fibre is simply lit.

### 6. Cloudflare settings

`_headers` marks the two pages `no-transform` and the email links are wrapped in `<!--email_off-->`, so Cloudflare should not inject scripts that the CSP would block. Do not loosen the CSP to accommodate injected scripts.
