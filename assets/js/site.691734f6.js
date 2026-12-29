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

  // Keep the decoded image in each visible frame until its replacement is ready.
  // Never block the rest of the page on an image download.
  function preparePictures(theme) {
    document.querySelectorAll(".scene .shot--" + theme + ", .fibre .shot--" + theme).forEach(function (img) {
      var frame = img.closest(".fibre__art") || img.parentElement;
      var box = frame.closest(".scene, .fibre").getBoundingClientRect();
      frame.removeAttribute("data-hold");
      if (!frame.offsetHeight || box.bottom < 0 || box.top > window.innerHeight) return;
      var previous = frame.querySelector(".shot--" + getActiveTheme());
      img.loading = "eager";
      if (!previous || previous === img || !previous.naturalWidth) return;
      frame.setAttribute("data-hold", getActiveTheme());
      img.decode().then(function () {
        if (getActiveTheme() === theme) frame.removeAttribute("data-hold");
      }).catch(function () { /* Keep the last working image. */ });
    });
  }

  // The closing fibre fills the width, so holding the old one would show. Fetch both themes as it approaches.
  var lazyFibre = document.querySelector('.fibre img[loading="lazy"]');
  if (lazyFibre && "IntersectionObserver" in window) {
    var fibre = lazyFibre.closest(".fibre");
    var nearby = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      nearby.disconnect();
      fibre.querySelectorAll("img").forEach(function (img) { img.loading = "eager"; });
    }, { rootMargin: "100% 0px" });
    nearby.observe(fibre);
  }

  var requestedTheme = getActiveTheme();
  themeButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      requestedTheme = requestedTheme === "light" ? "dark" : "light";
      function update() {
        if (requestedTheme === getActiveTheme()) return;
        preparePictures(requestedTheme);
        applyTheme(requestedTheme, true);
      }
      if (document.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        // A second click can skip the animation while the update still runs.
        document.startViewTransition(update).ready.catch(function (error) {
          if (error.name !== "AbortError") throw error;
        });
      } else {
        update();
      }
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
        var forward = document.dir === "rtl" ? "ArrowLeft" : "ArrowRight";
        var back = document.dir === "rtl" ? "ArrowRight" : "ArrowLeft";
        if (ev.key === forward || ev.key === "ArrowDown") targetIdx = (idx + 1) % tabs.length;
        else if (ev.key === back || ev.key === "ArrowUp") targetIdx = (idx - 1 + tabs.length) % tabs.length;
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

  /* 6. Report the result of the latest copy attempt beside its address. */
  document.querySelectorAll("[data-copy-email]").forEach(function (btn) {
    var status = btn.closest(".reach").nextElementSibling;
    var label = btn.querySelector("[data-copy-label]");
    var attempt = 0;
    var timer;

    function reset() {
      btn.classList.remove("is-copied");
      label.textContent = btn.dataset.labelDefault;
      status.classList.add("sr-only");
      status.textContent = "";
    }

    btn.addEventListener("click", async function () {
      var current = ++attempt;
      clearTimeout(timer);
      reset();
      try {
        await navigator.clipboard.writeText(btn.dataset.copyEmail);
      } catch (error) {
        if (current !== attempt) return;
        status.classList.remove("sr-only");
        status.textContent = btn.dataset.labelError;
        window.getSelection().selectAllChildren(btn.parentElement.querySelector("a"));
        return;
      }
      if (current !== attempt) return;
      btn.classList.add("is-copied");
      label.textContent = btn.dataset.labelCopied;
      status.textContent = label.textContent + ": " + btn.dataset.copyEmail;
      timer = setTimeout(reset, 2200);
    });
  });

  // Only expose controls once their handlers are attached.
  root.classList.add("js");

  /* 7. Language Switch keeps the reader's place.
     All editions share section ids, so the position is stored as a section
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
          filter: filterBar.querySelector("[aria-pressed=true]").dataset.filter,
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
    if (tab && tab.matches('[role="tab"]')) tab.click();
    filterBtns.forEach(function (btn) {
      if (btn.dataset.filter === place.filter) btn.click();
    });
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
