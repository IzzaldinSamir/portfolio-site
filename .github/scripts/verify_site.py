#!/usr/bin/env python3
"""Zero-dependency verification and content-hash maintenance tool for portfolio-site.

Usage:
  python3 .github/scripts/verify_site.py            # Verify hashes, CSP compliance, EN/RO/AR parity & links
  python3 .github/scripts/verify_site.py --rehash   # Recompute SHA-256 filename hashes after editing assets
  python3 .github/scripts/verify_site.py --check-upstream   # Also compare the PR ledger with GitHub (network)
"""

from __future__ import annotations

import argparse
import hashlib
import html.parser
import json
import os
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HTML_PAGES = [
    ROOT / "index.html",
    ROOT / "404.html",
    ROOT / "ro" / "index.html",
    ROOT / "ro" / "404.html",
    ROOT / "ar" / "index.html",
    ROOT / "ar" / "404.html",
]
ORIGIN = "https://ezzulddin.com"
# What each edition must say in its own words. PrioNudge has no Arabic interface, so /ar/ shows the English captures.
EDITIONS = {
    "en": {"home": "index.html", "path": "/", "shots": "en",
           "states": {"merged": "Merged", "open": "Open"}, "merged": "contribu",
           "cohort": r"first among 33 graduates in my specialisation"},
    "ro": {"home": "ro/index.html", "path": "/ro/", "shots": "ro",
           "states": {"merged": "Integrat", "open": "Deschis"}, "merged": "contribu",
           "cohort": r"(?:primul|locul 1) din 33 de absolvenți ai specializării mele"},
    "ar": {"home": "ar/index.html", "path": "/ar/", "shots": "en",
           "states": {"merged": "مدمج", "open": "مفتوح"}, "merged": "مساهمة",
           "cohort": r"الأول بين 33 خريجًا في تخصصي"},
}
HREFLANGS = {**{lang: ORIGIN + e["path"] for lang, e in EDITIONS.items()}, "x-default": ORIGIN + "/"}
# Closed by the project, but its commit reached main through a maintainer's PR.
CARRIED_BY = {"dolthub/go-mysql-server/pull/3850": "dolthub/go-mysql-server/pull/3961"}
# Every PrioNudge view has a dark slot and a light slot, filled with captures in the language set above.
SHOT_PATTERN = re.compile(
    r'class="shot shot--(dark|light)" src="/assets/img/prionudge-([a-z-]+)-(dark|light)-(en|ro)\.[0-9a-f]{8}\.webp"'
)
SHOT_VIEWS = ["today", "next", "capture", "history", "history-narrow"]
HASHED_PATTERN = re.compile(r"^(.+)\.([0-9a-f]{8})\.(css|js|woff2|avif|webp|png)$")


class PageInspector(html.parser.HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.ids: list[str] = []
        self.h1_count = 0
        self.inline_styles = 0
        self.style_tags = 0
        self.inline_exec_scripts = 0
        self.in_script = False
        self.script_type: str | None = None
        self.script_src: str | None = None
        self.script_buf: list[str] = []
        self.jsonld_blocks: list[str] = []
        self.descriptions: dict[str, str] = {}
        self.local_refs: list[str] = []
        self.merged_claims: list[str] = []
        self._claim_tag: str | None = None
        self.hash_anchors: list[str] = []
        self.oss_rows: list[tuple[str, str]] = []
        self._in_oss_row = False
        self._cur_oss_tags = ""
        self._cur_oss_href = ""
        self.canonical: str | None = None
        self.hreflangs: dict[str, str] = {}
        self.html_lang: str | None = None
        self.html_dir: str | None = None
        self.switch: list[tuple[str, str, bool]] = []
        self.footer_langs: list[tuple[str, str]] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        ad = {k: (v or "") for k, v in attrs}
        if tag == "html":
            self.html_lang = ad.get("lang")
            self.html_dir = ad.get("dir")
        if tag == "a" and ad.get("id", "").startswith("lang-"):
            self.switch.append((ad.get("hreflang", ""), ad.get("href", ""), "aria-current" in ad))
        if tag == "a" and "data-lang-link" in ad:
            self.footer_langs.append((ad.get("hreflang", ""), ad.get("href", "")))
        if tag == "meta":
            key = ad.get("name") or ad.get("property")
            if key in ("description", "og:description"):
                self.descriptions[key] = ad.get("content", "")
        if "id" in ad and ad["id"]:
            self.ids.append(ad["id"])
        if "data-merged-count" in ad:
            self._claim_tag = tag
            self.merged_claims.append("")
        if "style" in ad:
            self.inline_styles += 1
        if tag == "h1":
            self.h1_count += 1
        if tag == "style":
            self.style_tags += 1
        if tag == "script":
            self.in_script = True
            self.script_type = ad.get("type", "").strip()
            self.script_src = ad.get("src", "").strip()
            self.script_buf = []
        if tag == "link":
            rel = ad.get("rel", "")
            href = ad.get("href", "")
            if rel == "canonical":
                self.canonical = href
            elif rel == "alternate" and ad.get("hreflang"):
                self.hreflangs[ad["hreflang"]] = href
        if tag == "li" and "data-oss-row" in ad:
            self._in_oss_row = True
            self._cur_oss_tags = ad.get("data-tags", "")
            self._cur_oss_href = ""
        if self._in_oss_row and tag == "a" and not self._cur_oss_href:
            self._cur_oss_href = ad.get("href", "")

        for attr in ("href", "src", "srcset"):
            val = ad.get(attr, "")
            if not val:
                continue
            if attr == "srcset":
                self.local_refs.extend(candidate.split()[0] for candidate in val.split(","))
            elif val.startswith("#"):
                if len(val) > 1:
                    self.hash_anchors.append(val[1:])
            elif val.startswith(("http://", "https://", "mailto:", "data:")):
                continue
            else:
                self.local_refs.append(val)

    def handle_data(self, data: str) -> None:
        if self.in_script:
            self.script_buf.append(data)
        if self._claim_tag:
            self.merged_claims[-1] += data

    def handle_endtag(self, tag: str) -> None:
        if tag == self._claim_tag:
            self._claim_tag = None
        if tag == "script" and self.in_script:
            body = "".join(self.script_buf).strip()
            if self.script_type == "application/ld+json":
                self.jsonld_blocks.append(body)
            elif not self.script_src and body:
                self.inline_exec_scripts += 1
            self.in_script = False
        if tag == "li" and self._in_oss_row:
            self.oss_rows.append((self._cur_oss_href, self._cur_oss_tags))
            self._in_oss_row = False


def write_lf(path: Path, text: str) -> None:
    """Write UTF-8 with LF endings on every platform, so hashes are reproducible."""
    path.write_bytes(text.replace("\r\n", "\n").encode("utf-8"))


def sha8(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()[:8]


def rehash_assets() -> None:
    """Recompute hashes in two passes (leaf assets first, then CSS/JS referencing them)."""
    assets_dir = ROOT / "assets"
    all_files = sorted(p for p in assets_dir.rglob("*") if p.is_file())
    # Pass 1: fonts & images; Pass 2: css & js
    passes = [
        [p for p in all_files if p.suffix in {".woff2", ".avif", ".webp", ".png"}],
        [p for p in all_files if p.suffix in {".css", ".js"}],
    ]
    replacements: dict[str, str] = {}
    for group in passes:
        for f in group:
            if replacements and f.suffix in {".css", ".js"}:
                txt = f.read_text(encoding="utf-8")
                for old_name, new_name in replacements.items():
                    txt = txt.replace(old_name, new_name)
                write_lf(f, txt)
            m = HASHED_PATTERN.match(f.name)
            if not m:
                continue
            prefix, old_h, ext = m.groups()
            actual_h = sha8(f)
            if actual_h != old_h:
                new_name = f"{prefix}.{actual_h}.{ext}"
                new_path = f.with_name(new_name)
                f.rename(new_path)
                replacements[f.name] = new_name
                print(f"Rehashed: {f.name} -> {new_name}")

    if replacements:
        targets = HTML_PAGES + [ROOT / "site.webmanifest"]
        for css_or_js in (ROOT / "assets" / "css").glob("*.css"):
            targets.append(css_or_js)
        for t in targets:
            if not t.exists():
                continue
            txt = t.read_text(encoding="utf-8")
            updated = txt
            for old_name, new_name in replacements.items():
                updated = updated.replace(old_name, new_name)
            if updated != txt:
                write_lf(t, updated)
                print(f"Updated asset references in {t.relative_to(ROOT)}")


def verify() -> int:
    errors: list[str] = []

    # 1. Font license & content-addressed asset hashes
    ofl = ROOT / "assets" / "fonts" / "OFL-1.1.txt"
    if not ofl.is_file() or ofl.stat().st_size < 1000:
        errors.append("Missing or incomplete font license file assets/fonts/OFL-1.1.txt")
    else:
        notice = ofl.read_text(encoding="utf-8").split("SIL OPEN FONT LICENSE", 1)[0].lower()
        for font in (ROOT / "assets" / "fonts").glob("*.woff2"):
            family = re.split(r"[-.]", font.name)[0]
            if family not in notice:
                errors.append(f"assets/fonts/OFL-1.1.txt has no copyright notice for {family}")

    for asset in sorted((ROOT / "assets").rglob("*")):
        if not asset.is_file() or asset.name == "OFL-1.1.txt":
            continue
        m = HASHED_PATTERN.match(asset.name)
        if not m:
            errors.append(f"Asset lacks content-addressed 8-char hash filename: {asset.relative_to(ROOT)}")
            continue
        _, expected_h, _ = m.groups()
        actual_h = sha8(asset)
        if actual_h != expected_h:
            errors.append(f"Hash mismatch on {asset.relative_to(ROOT)}: filename={expected_h}, actual={actual_h}")

    # 2. _headers security & cache policy check
    headers_txt = (ROOT / "_headers").read_text(encoding="utf-8")
    if "'unsafe-inline'" in headers_txt or "'unsafe-eval'" in headers_txt:
        errors.append("_headers CSP must not contain 'unsafe-inline' or 'unsafe-eval'")
    for required in (
        "Strict-Transport-Security:",
        "Content-Security-Policy:",
        "script-src 'self'",
        "style-src 'self'",
        "font-src 'self'",
        "connect-src 'none'",
        "X-Content-Type-Options: nosniff",
        "X-Frame-Options: DENY",
        "Cache-Control: public, max-age=31536000, immutable",
    ):
        if required not in headers_txt:
            errors.append(f"_headers missing required directive: {required}")

    # 3. Inspect every HTML page
    inspected: dict[Path, PageInspector] = {}
    for page in HTML_PAGES:
        if not page.is_file():
            errors.append(f"Missing expected HTML page: {page.relative_to(ROOT)}")
            continue
        rel = page.relative_to(ROOT)
        pi = PageInspector()
        pi.feed(page.read_text(encoding="utf-8"))
        inspected[page] = pi

        if pi.h1_count != 1:
            errors.append(f"{rel}: expected exactly 1 <h1>, found {pi.h1_count}")
        if pi.inline_styles > 0:
            errors.append(f"{rel}: found {pi.inline_styles} inline style='' attribute(s) violating style-src 'self'")
        if pi.style_tags > 0:
            errors.append(f"{rel}: found {pi.style_tags} inline <style> tag(s) violating style-src 'self'")
        if pi.inline_exec_scripts > 0:
            errors.append(f"{rel}: found {pi.inline_exec_scripts} inline <script> block(s) violating script-src 'self'")

        if len(pi.ids) != len(set(pi.ids)):
            dupes = sorted({x for x in pi.ids if pi.ids.count(x) > 1})
            errors.append(f"{rel}: duplicate element IDs: {dupes}")

        id_set = set(pi.ids)
        for anchor in pi.hash_anchors:
            if anchor not in id_set:
                errors.append(f"{rel}: broken internal anchor #{anchor}")

        for ref in pi.local_refs:
            clean = ref.split("#", 1)[0].split("?", 1)[0]
            if not clean:
                continue
            target = (ROOT / clean.lstrip("/")) if clean.startswith("/") else (page.parent / clean)
            if target.is_dir():
                target = target / "index.html"
            if not target.is_file():
                errors.append(f"{rel}: broken local reference '{ref}' -> {target}")

        for block in pi.jsonld_blocks:
            try:
                data = json.loads(block)
                for item in data.get("@graph", []):
                    if item.get("@type") == "Person":
                        pi.descriptions["Person"] = item.get("description", "")
            except json.JSONDecodeError as exc:
                errors.append(f"{rel}: invalid JSON-LD: {exc}")

    # 4. Localization: every edition has the same structure and points to all the others
    homes = {lang: inspected.get(ROOT / e["home"]) for lang, e in EDITIONS.items()}
    en_home = homes["en"]
    for page, pi in inspected.items():
        rel = page.relative_to(ROOT).as_posix()
        lang = rel.partition("/")[0] if "/" in rel else "en"
        if pi.html_lang != lang:
            errors.append(f"{rel}: lang must be {lang!r}, got {pi.html_lang!r}")
        if pi.html_dir != ("rtl" if lang == "ar" else None):
            errors.append(f"{rel}: wrong text direction: dir={pi.html_dir!r}")
        if pi.switch != [(code, e["path"], code == lang) for code, e in EDITIONS.items()]:
            errors.append(f"{rel}: language selector must list every edition and mark this one: {pi.switch}")
        if page.name == "index.html" and en_home:
            if pi.footer_langs != [(code, e["path"]) for code, e in EDITIONS.items() if code != lang]:
                errors.append(f"{rel}: footer must link the other editions: {pi.footer_langs}")
            if pi.canonical != HREFLANGS[lang]:
                errors.append(f"{rel}: canonical mismatch: {pi.canonical}")
            if pi.hreflangs != HREFLANGS:
                errors.append(f"{rel}: hreflang mismatch: {pi.hreflangs}")
            if pi.oss_rows != en_home.oss_rows:
                errors.append(f"{rel}: upstream open-source PR rows or filter tags differ from index.html")
            if pi.ids != en_home.ids:
                errors.append(f"{rel}: element ids differ from index.html, so a language switch would lose the reader's place: "
                              f"{sorted(set(pi.ids) ^ set(en_home.ids))}")

    # 4b. The merged count is derived from the ledger, never typed independently
    if all(homes.values()):
        merged = sum("merged" in tags.split() for _, tags in en_home.oss_rows)
        for lang, edition in EDITIONS.items():
            name, pi = edition["home"], homes[lang]
            if len(pi.merged_claims) < 2:
                errors.append(f"{name}: expected the merged count in the hero and the open-source heading")
            for claim in pi.merged_claims:
                if re.findall(r"\d+", claim) != [str(merged)]:
                    errors.append(f"{name}: '{claim.strip()}' disagrees with {merged} merged ledger rows")
            text = (ROOT / name).read_text(encoding="utf-8")
            description = pi.descriptions.get("description", "")
            if len(pi.descriptions) != 3 or len(set(pi.descriptions.values())) != 1:
                errors.append(f"{name}: meta, Open Graph and Person descriptions must agree")
            if not re.search(rf"\b{merged} {edition['merged']}", description):
                errors.append(f"{name}: description does not state {merged} contributions")
            cohort = edition["cohort"]
            body = text.partition("<body")[2]
            if not re.search(cohort, description, re.I) or len(re.findall(cohort, body, re.I)) != 2:
                errors.append(f"{name}: scope the rank to the specialisation in metadata, hero and education")
            states = re.findall(r'<span class="ledger__state[^"]*">([^<]+)</span>', text)
            if states != [edition["states"].get(tags.partition(" ")[0]) for _, tags in pi.oss_rows]:
                errors.append(f"{name}: displayed PR states disagree with the filter tags")
        llms = (ROOT / "llms.txt").read_text(encoding="utf-8")
        opened = len(en_home.oss_rows) - merged
        if llms.count("first among 33 graduates in his specialisation") != 2:
            errors.append("llms.txt: scope both rank claims to the specialisation")
        if not re.search(rf"\b{merged} merged contributions, {opened} open pull requests?", llms) or \
                not re.search(rf"\b{merged} merged open-source contributions", llms):
            errors.append("llms.txt: contribution totals disagree with the ledger")
        for href, tags in en_home.oss_rows:
            state = "(Open PR)" if "open" in tags.split() else "(Merged"
            if not any(f"({href})" in line and state in line for line in llms.splitlines()):
                errors.append(f"llms.txt: missing or incorrect state for {href}")

    # 4c. PrioNudge captures: every slot present, in the right language, and never under the wrong theme
    for edition in EDITIONS.values():
        lang, page = edition["shots"], ROOT / edition["home"]
        if not page.is_file():
            continue
        shots = SHOT_PATTERN.findall(page.read_text(encoding="utf-8"))
        rel = page.relative_to(ROOT)
        if [(slot, view) for slot, view, *_ in shots] != [(t, v) for v in SHOT_VIEWS for t in ("dark", "light")]:
            errors.append(f"{rel}: expected a dark and a light slot for each PrioNudge view: {SHOT_VIEWS}")
        for slot, view, theme, shot_lang in shots:
            if shot_lang != lang:
                errors.append(f"{rel}: {view} shows the {shot_lang} capture")
            if theme != slot:
                errors.append(f"{rel}: the {slot} {view} slot shows the {theme} capture")

    # 5. CSS font URL integrity
    for css_file in (ROOT / "assets" / "css").glob("*.css"):
        css_txt = css_file.read_text(encoding="utf-8")
        for url_match in re.findall(r"url\([\"']?([^\"')]+)[\"']?\)", css_txt):
            if url_match.startswith("data:"):
                continue
            resolved = (css_file.parent / url_match).resolve()
            if not resolved.is_file():
                errors.append(f"{css_file.relative_to(ROOT)}: broken CSS url({url_match})")

    # 6. Sitemap XML validity & coverage
    try:
        tree = ET.parse(ROOT / "sitemap.xml")
        locs = [el.text for el in tree.findall(".//{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
        if locs != [ORIGIN + e["path"] for e in EDITIONS.values()]:
            errors.append(f"sitemap.xml unexpected <loc> list: {locs}")
    except Exception as exc:
        errors.append(f"sitemap.xml parse failure: {exc}")

    if errors:
        for err in errors:
            print(f"[FAIL] {err}", file=sys.stderr)
        return 1

    print(
        f"[OK] Verified {len(HTML_PAGES)} pages, {len(en_home.oss_rows) if en_home else 0} EN/RO/AR PR entries, "
        "content-addressed SHA-256 asset hashes, font license, JSON-LD, sitemap, and strict zero-unsafe-inline CSP."
    )
    return 0


def fetch_pr(ref: str) -> dict:
    request = urllib.request.Request(
        "https://api.github.com/repos/" + ref.replace("/pull/", "/pulls/"),
        headers={"Accept": "application/vnd.github+json", "User-Agent": "portfolio-ledger-check"},
    )
    if os.environ.get("GITHUB_TOKEN"):
        request.add_header("Authorization", f"Bearer {os.environ['GITHUB_TOKEN']}")
    with urllib.request.urlopen(request, timeout=20) as response:
        return json.load(response)


def check_upstream() -> int:
    """Compare every ledger row with its real state on GitHub."""
    page = PageInspector()
    page.feed((ROOT / "index.html").read_text(encoding="utf-8"))
    stale = 0
    for href, tags in page.oss_rows:
        ref = href.removeprefix("https://github.com/")
        pr = fetch_pr(CARRIED_BY.get(ref, ref))
        actual = "merged" if pr["merged_at"] else pr["state"]
        shown = tags.split()[0]
        if actual != shown:
            stale += 1
            print(f"[STALE] {ref}: site says {shown}, GitHub says {actual}", file=sys.stderr)
    if not stale:
        print(f"[OK] All {len(page.oss_rows)} ledger rows match GitHub.")
    return 1 if stale else 0


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--rehash", action="store_true", help="Update content-addressed asset filenames after edits")
    ap.add_argument("--check-upstream", action="store_true", help="Also compare the PR ledger with GitHub")
    args = ap.parse_args()
    if args.rehash:
        rehash_assets()
    result = verify()
    if args.check_upstream:
        result = check_upstream() or result
    return result


if __name__ == "__main__":
    raise SystemExit(main())
