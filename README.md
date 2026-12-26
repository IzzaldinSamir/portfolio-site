# Izz al-Din Samir — Engineering Portfolio (`ezzulddin.com`)

> Zero-framework, dual-theme, bilingual (`EN` / `RO`) engineering portfolio for **Izz al-Din Samir**, deployed globally on Cloudflare Pages.

🌐 **Live Production:** [ezzulddin.com](https://ezzulddin.com/) · [ezzulddin.com/ro/](https://ezzulddin.com/ro/)

---

## Architecture & Engineering Highlights

- **Zero-Build Static Architecture:** Semantic HTML5, modular vanilla CSS custom-property tokens, and lightweight progressive-enhancement JavaScript—no bundler, no runtime API calls, and zero third-party scripts.
- **Hardened Content-Security-Policy:** Eliminates `'unsafe-inline'` across both `script-src` and `style-src` (`default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; connect-src 'none'`), paired with HSTS, `Cross-Origin-Opener-Policy: same-origin`, `X-Frame-Options: DENY`, and `X-Content-Type-Options: nosniff`.
- **Self-Hosted Licensed Variable Typography:** Bundles `Geist` and `Geist Mono` WOFF2 variable fonts under the SIL Open Font License 1.1 (`assets/fonts/OFL-1.1.txt`) with metric-matched fallbacks to prevent layout shifts and third-party font requests.
- **Content-Addressed Immutable Assets:** Every CSS, JS, WOFF2, WebP, and PNG file under `/assets/` carries an 8-character SHA-256 content hash for safe 1-year `immutable` edge caching.
- **Dual-Theme Design System:** *Carbon & Mineral Jade* dark theme and *Archival Stone & Deep Emerald* light theme, respecting `prefers-color-scheme` with zero-FOUC persistence and full no-JavaScript fallback.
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
│   ├── css/monograph.<hash>.css  # Dual-theme design system & responsive layout
│   ├── js/theme-init.<hash>.js   # Zero-FOUC external theme initializer
│   ├── js/monograph.<hash>.js    # Progressive enhancement (tabs, PR filter, theme, copy)
│   ├── fonts/                    # Self-hosted Geist & Geist Mono WOFF2 + OFL-1.1.txt
│   └── img/                      # Optimized WebP product captures, icon, and OG card
├── .github/
│   └── scripts/verify_site.py    # Zero-dependency verification & asset rehash tool
├── .well-known/security.txt      # RFC 9116 vulnerability disclosure endpoint
├── _headers                      # Cloudflare Pages security & immutable cache headers
├── favicon.svg                   # Architectural monogram SVG icon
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

### 3. Adding a Future CV Link

Both `index.html` and `ro/index.html` include a ready `<!-- Future CV slot ready -->` marker inside `.hero__actions`. To publish a CV PDF later, place the versioned file under `assets/` and uncomment that `<a class="btn btn--surface">` link in both locales, then run `python3 .github/scripts/verify_site.py`.
