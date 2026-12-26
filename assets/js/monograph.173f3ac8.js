/* ==========================================================================
   Izz al-Din Samir — Engineering Monograph Progressive Enhancement
   Zero dependencies. Strict CSP (script-src 'self', connect-src 'none').
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;

  /* 1. Sticky Masthead Scroll State */
  var masthead = document.getElementById("masthead");
  function syncScroll() {
    if (!masthead) return;
    if (window.scrollY > 10) {
      masthead.classList.add("is-scrolled");
    } else {
      masthead.classList.remove("is-scrolled");
    }
  }
  syncScroll();
  window.addEventListener("scroll", syncScroll, { passive: true });

  /* 2. Dual-Theme Switcher (Dark / Light) */
  var themeButtons = document.querySelectorAll("[data-theme-toggle]");
  var metaTheme = document.querySelector('meta[name="theme-color"]');

  function getActiveTheme() {
    var attr = root.getAttribute("data-theme");
    if (attr === "light" || attr === "dark") return attr;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches
      ? "light"
      : "dark";
  }

  function applyTheme(nextTheme, persist) {
    root.setAttribute("data-theme", nextTheme);
    if (metaTheme) {
      metaTheme.setAttribute("content", nextTheme === "light" ? "#F6F6F3" : "#090B0E");
    }
    if (persist) {
      try {
        localStorage.setItem("is-theme", nextTheme);
      } catch (e) {}
    }
    themeButtons.forEach(function (btn) {
      var labelLight = btn.getAttribute("data-label-light") || "Switch to light theme";
      var labelDark = btn.getAttribute("data-label-dark") || "Switch to dark theme";
      var isLight = nextTheme === "light";
      btn.setAttribute("aria-pressed", isLight ? "true" : "false");
      btn.setAttribute("aria-label", isLight ? labelDark : labelLight);
      btn.setAttribute("title", isLight ? labelDark : labelLight);
    });
  }

  applyTheme(getActiveTheme(), false);

  themeButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var next = getActiveTheme() === "light" ? "dark" : "light";
      applyTheme(next, true);
    });
  });

  /* 3. Mobile Navigation Disclosure Hygiene (sync aria-expanded, close on link click or Escape) */
  var mobileNav = document.getElementById("mobile-nav");
  if (mobileNav) {
    var mobileSummary = mobileNav.querySelector("summary");
    function syncMobileAria() {
      if (mobileSummary) {
        mobileSummary.setAttribute("aria-expanded", mobileNav.hasAttribute("open") ? "true" : "false");
      }
    }
    syncMobileAria();
    mobileNav.addEventListener("toggle", syncMobileAria);
    mobileNav.addEventListener("click", function (ev) {
      var link = ev.target.closest("a");
      if (link && mobileNav.hasAttribute("open")) {
        mobileNav.removeAttribute("open");
      }
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && mobileNav.hasAttribute("open")) {
        mobileNav.removeAttribute("open");
        if (mobileSummary) mobileSummary.focus();
      }
    });
  }

  /* 4. Accessible Tablist for PrioNudge Real-UI Stage */
  var tablists = document.querySelectorAll('[role="tablist"][data-stage-tabs]');
  tablists.forEach(function (tablist) {
    var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
    if (!tabs.length) return;

    function activateTab(nextTab, moveFocus) {
      tabs.forEach(function (tab) {
        var selected = tab === nextTab;
        var panelId = tab.getAttribute("aria-controls");
        var panel = panelId ? document.getElementById(panelId) : null;
        tab.setAttribute("aria-selected", selected ? "true" : "false");
        tab.setAttribute("tabindex", selected ? "0" : "-1");
        tab.classList.toggle("is-active", selected);
        if (panel) {
          if (selected) {
            panel.removeAttribute("hidden");
            panel.classList.add("is-active");
          } else {
            panel.setAttribute("hidden", "");
            panel.classList.remove("is-active");
          }
        }
      });
      if (moveFocus) nextTab.focus();
    }

    tabs.forEach(function (tab, idx) {
      tab.addEventListener("click", function () {
        activateTab(tab, false);
      });
      tab.addEventListener("keydown", function (ev) {
        var targetIdx = null;
        if (ev.key === "ArrowRight") targetIdx = (idx + 1) % tabs.length;
        else if (ev.key === "ArrowLeft") targetIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (ev.key === "Home") targetIdx = 0;
        else if (ev.key === "End") targetIdx = tabs.length - 1;
        if (targetIdx !== null) {
          ev.preventDefault();
          activateTab(tabs[targetIdx], true);
        }
      });
    });
  });

  /* 5. Upstream Open-Source Ledger Filter */
  var filterBar = document.querySelector("[data-oss-filters]");
  if (filterBar) {
    var filterBtns = Array.prototype.slice.call(filterBar.querySelectorAll("[data-filter]"));
    var rows = Array.prototype.slice.call(document.querySelectorAll("[data-oss-row]"));
    var statusRegion = document.getElementById("oss-filter-count");

    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-filter") || "all";
        filterBtns.forEach(function (b) {
          var active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", active ? "true" : "false");
        });

        var shown = 0;
        rows.forEach(function (row) {
          var tags = (row.getAttribute("data-tags") || "").split(/\s+/);
          var match = key === "all" || tags.indexOf(key) !== -1;
          if (match) {
            row.removeAttribute("hidden");
            shown++;
          } else {
            row.setAttribute("hidden", "");
          }
        });

        if (statusRegion) {
          var tpl = statusRegion.getAttribute("data-count-template") || "{n} entries shown";
          statusRegion.textContent = tpl.replace("{n}", String(shown));
        }
      });
    });
  }

  /* 6. Copy Email Microinteraction */
  var copyButtons = document.querySelectorAll("[data-copy-email]");
  copyButtons.forEach(function (btn) {
    var timer = null;
    btn.addEventListener("click", function () {
      var email = btn.getAttribute("data-copy-email");
      if (!email) return;
      var labelSpan = btn.querySelector("[data-copy-label]");
      var defaultText = btn.getAttribute("data-label-default") || "Copy";
      var copiedText = btn.getAttribute("data-label-copied") || "Copied";
      var live = document.getElementById("copy-live-region");

      function showCopied() {
        btn.classList.add("is-copied");
        if (labelSpan) labelSpan.textContent = copiedText;
        if (live) live.textContent = copiedText + ": " + email;
        if (timer) clearTimeout(timer);
        timer = setTimeout(function () {
          btn.classList.remove("is-copied");
          if (labelSpan) labelSpan.textContent = defaultText;
        }, 2200);
      }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(showCopied).catch(function () {});
      } else {
        var ta = document.createElement("textarea");
        ta.value = email;
        ta.setAttribute("readonly", "");
        ta.className = "sr-only";
        document.body.appendChild(ta);
        ta.select();
        try {
          if (document.execCommand("copy")) showCopied();
        } catch (e) {}
        document.body.removeChild(ta);
      }
    });
  });
})();
