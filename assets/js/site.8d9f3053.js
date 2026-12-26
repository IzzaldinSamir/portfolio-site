/* Progressive enhancement for ezzulddin.com. No dependencies; runs under script-src 'self', connect-src 'none'. */
(function () {
  "use strict";

  var root = document.documentElement;
  var masthead = document.getElementById("masthead");

  /* 1. Mark the section being read in the header */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll("[data-section-nav] a"));
  if (navLinks.length && "IntersectionObserver" in window) {
    var watcher = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        navLinks.forEach(function (link) {
          if (link.hash !== "#" + entry.target.id) return;
          if (entry.isIntersecting) link.setAttribute("aria-current", "true");
          else link.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-40% 0px -59% 0px" });
    navLinks.forEach(function (link) {
      var section = document.getElementById(link.hash.slice(1));
      if (section) watcher.observe(section);
    });
  }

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
      metaTheme.setAttribute("content", nextTheme === "light" ? "#f4f2f3" : "#0f0d0e");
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
      btn.setAttribute("aria-label", isLight ? labelDark : labelLight);
    });
  }

  applyTheme(getActiveTheme(), false);

  function otherTheme() {
    return getActiveTheme() === "light" ? "dark" : "light";
  }

  // The browser skips the hidden theme's pictures, so fetch the ones on screen
  // before switching. A slow connection holds the switch for 0.6 s at most.
  function loadPictures(theme) {
    var loading = [];
    document.querySelectorAll(".shot--" + theme).forEach(function (img) {
      var frame = img.closest("figure, div").getBoundingClientRect();
      if (!frame.height || frame.bottom < 0 || frame.top > window.innerHeight) return;
      img.loading = "eager";
      loading.push(img.decode().catch(function () {}));
    });
    return loading;
  }

  var switching = false;
  function switchTheme(next) {
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    switching = false;
    if (document.startViewTransition && !calm) {
      document.startViewTransition(function () { applyTheme(next, true); });
    } else {
      applyTheme(next, true);
    }
  }

  themeButtons.forEach(function (btn) {
    ["pointerenter", "focus"].forEach(function (type) {
      btn.addEventListener(type, function () { loadPictures(otherTheme()); });
    });
    btn.addEventListener("click", function () {
      if (switching) return;
      var next = otherTheme();
      var loading = loadPictures(next);
      if (!loading.length) return switchTheme(next);
      switching = true;
      Promise.race([
        Promise.all(loading),
        new Promise(function (done) { setTimeout(done, 600); })
      ]).then(function () { switchTheme(next); });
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

  /* 4. Tabs for the PrioNudge captures */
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
        if (panel) {
          if (selected) {
            panel.removeAttribute("hidden");
          } else {
            panel.setAttribute("hidden", "");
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
        if (ev.key === "ArrowRight" || ev.key === "ArrowDown") targetIdx = (idx + 1) % tabs.length;
        else if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") targetIdx = (idx - 1 + tabs.length) % tabs.length;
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

  /* 7. Language Switch keeps the reader's place.
     Both editions share section ids, so the position is stored as a section
     plus the fraction scrolled through it, and restored once on arrival. */
  var PLACE_KEY = "is-place";
  var sections = Array.prototype.slice.call(document.querySelectorAll("main > section[id]"));
  var mastheadHeight = masthead ? masthead.offsetHeight : 0;

  document.querySelectorAll("[data-lang-switch] a, a[data-lang-link]").forEach(function (link) {
    link.addEventListener("click", function (ev) {
      if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      var current = null;
      sections.forEach(function (section) {
        if (section.getBoundingClientRect().top <= mastheadHeight + 1) current = section;
      });
      if (!current || !sections.length) return;
      var box = current.getBoundingClientRect();
      var tab = document.querySelector('[role="tab"][aria-selected="true"]');
      try {
        sessionStorage.setItem(PLACE_KEY, JSON.stringify({
          id: current.id,
          at: (mastheadHeight - box.top) / box.height,
          tab: tab ? tab.id : null,
          open: Array.prototype.map.call(document.querySelectorAll("main details[open]"), function (d) { return d.id; })
        }));
      } catch (e) {}
    });
  });

  (function restorePlace() {
    var place = null;
    try {
      place = JSON.parse(sessionStorage.getItem(PLACE_KEY));
      sessionStorage.removeItem(PLACE_KEY);
    } catch (e) {}
    if (!place) return;
    var target = document.getElementById(place.id);
    if (!target || sections.indexOf(target) === -1) return;
    (place.open || []).forEach(function (id) {
      var details = document.getElementById(id);
      if (details && details.tagName === "DETAILS") details.open = true;
    });
    var tab = place.tab && document.getElementById(place.tab);
    if (tab) tab.click();
    var box = target.getBoundingClientRect();
    window.scrollTo({
      top: box.top + window.scrollY + place.at * box.height - mastheadHeight,
      behavior: "instant"
    });
  })();

  /* 8. The light crosses once, when the whole line is in view. */
  var crossing = document.querySelector("[data-cross]");
  if (crossing && "IntersectionObserver" in window) {
    var arrival = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      crossing.classList.replace("is-waiting", "is-lit");
      arrival.disconnect();
    }, { threshold: 1 });
    crossing.classList.add("is-waiting");
    arrival.observe(crossing.querySelector(".cross__line"));
  }
})();
