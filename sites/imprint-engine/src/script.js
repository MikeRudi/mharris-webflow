function isWebflowEditor() {
  return Boolean(window.Webflow && window.Webflow.env && window.Webflow.env("editor"));
}

function initLenis() {
  if (!window.Lenis || isWebflowEditor()) return null;

  // SCROLL CONTROLS — one clock shared with GSAP, cleaned up on reinitialization.
  const scrollControls = {
    lerp: 0.1,
    wheelMultiplier: 0.7,
    gestureOrientation: "vertical",
    normalizeWheel: false,
    smoothTouch: false,
    // The HTML box stays viewport-height; late content can grow without its resize observer firing.
    naiveDimensions: true,
  };
  const lenis = new Lenis(scrollControls);
  window.lenis = lenis;
  const $prevent = $("[data-lenis-prevent]");
  $prevent.on("wheel.siteLenis touchmove.siteLenis", (event) => event.stopPropagation());
  if (window.gsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  if (window.ScrollTrigger) lenis.on("scroll", ScrollTrigger.update);

  let frame = null;
  const tick = (seconds) => lenis.raf(seconds * 1000);
  function fallbackTick(time) { lenis.raf(time); frame = requestAnimationFrame(fallbackTick); }
  if (window.gsap) {
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
  } else frame = requestAnimationFrame(fallbackTick);

  return () => {
    if (window.gsap) gsap.ticker.remove(tick);
    if (frame !== null) cancelAnimationFrame(frame);
    if (window.ScrollTrigger) lenis.off("scroll", ScrollTrigger.update);
    $prevent.off(".siteLenis");
    lenis.destroy();
    if (window.lenis === lenis) window.lenis = null;
  };
}

// Match Webflow native tablet and desktop breakpoints.
const onDesktop = (fn) => gsap.matchMedia().add("(min-width: 992px)", fn);
const onMobile = (fn) => gsap.matchMedia().add("(max-width: 991px)", fn);

function initSite() {
  if (isWebflowEditor()) return null;
  if (initSite.cleanup) initSite.cleanup();
  seoHeadings();
  const cleanups = [initLenis(), articleListing(), customProducts(), careerOpenings(), productUpdates(), featureComparison(), featureDetails(), navTheme(), navigationDropdowns(), navigationSearch(), accordionLabels(), accordionSplitCards(), accordionImageCards(), accordionOne(), filterOne(),
    catalogueAnimation(), homeFaqAnimation(), homeBackgroundMotion(), gradientBreathOne(), gradientAnimations(),
    compareDropAnimation(), compareGradientAnimation(), dropTextAnimation(), homeOutroAnimation(), testimonialEnvelopeAnimation(), flexGrowAnimation(), shopSlider(), videoPopupAnimation()];

  if (window.gsap) {
    // Navigation changes layout earlier than the rest of the site.
    const navigation = gsap.matchMedia().add("(max-width: 1150px)", mobileNavigation);
    cleanups.push(() => navigation.revert());
    const desktop = onDesktop(() => {
      const benefitsCleanup = careerBenefits();
      const lineCleanup = lineHover();
      const homeCleanup = homeAnimation();
      const footerCleanup = footerEnginePixels();
      const teamCleanup = teamProfilesAnimation();
      const videoMagnetCleanup = videoPlayMagnet();
      const wallCleanup = wallCmsLayout();
      return () => [wallCleanup, videoMagnetCleanup, teamCleanup, footerCleanup, homeCleanup, lineCleanup, benefitsCleanup].forEach((cleanup) => cleanup && cleanup());
    });
    cleanups.push(() => desktop.revert());
    const mobile = onMobile(() => {
      const blogFilterCleanup = blogFilterPanel();
      const homeCleanup = homeAnimation();
      const detailsCleanup = mobileHomepageDetails();
      const headerCleanup = mobileSolutionHeaderArt();
      const teamCleanup = teamProfilesAnimation();
      return () => [blogFilterCleanup, teamCleanup, headerCleanup, detailsCleanup, homeCleanup].forEach((cleanup) => cleanup && cleanup());
    });
    cleanups.push(() => mobile.revert());
  }
  let destroyed = false;
  initSite.cleanup = () => {
    if (destroyed) return;
    destroyed = true;
    cleanups.slice().reverse().forEach((cleanup) => cleanup && cleanup());
    initSite.cleanup = null;
  };
  return initSite.cleanup;
}

$(initSite);

function seoHeadings() {
  // Shared components use this on every page; convert before animations capture targets.
  $("[seo-heading]").each(function () {
    const tag = this.getAttribute("seo-heading").trim().toLowerCase();
    if (!/^h[1-6]$/.test(tag) || this.localName === tag) return;
    if (!this.textContent.trim()) return;
    if (!/^(div|p|span|h[1-6])$/.test(this.localName)) return;
    if (this.querySelector("h1, h2, h3, h4, h5, h6") || this.parentElement?.closest("h1, h2, h3, h4, h5, h6")) return;

    const heading = document.createElement(tag);
    Array.from(this.attributes).forEach(({ name, value }) => heading.setAttribute(name, value));
    if (heading.getAttribute("role") === "heading") {
      heading.removeAttribute("role");
      heading.removeAttribute("aria-level");
    }
    while (this.firstChild) heading.appendChild(this.firstChild);
    this.replaceWith(heading);
  });
}

function blogFilterPanel() {
  const panel = document.querySelector(".blog-filter .filter-collapse-list");
  if (!panel) return null;
  const filter = panel.closest(".blog-filter");
  const viewport = window.visualViewport;
  let frame = null;

  function measure() {
    frame = null;
    const bounds = filter.getBoundingClientRect();
    filter.style.setProperty("--blog-filter-left-inset", `${Math.max(0, bounds.left)}px`);
    filter.style.setProperty("--blog-filter-right-inset", `${Math.max(0, window.innerWidth - bounds.right)}px`);
    if (window.innerWidth > 767 || !panel.classList.contains("w--open")) {
      panel.style.removeProperty("--blog-filter-panel-height");
      return;
    }
    const bottom = viewport ? viewport.height + viewport.offsetTop : window.innerHeight;
    const available = Math.max(0, bottom - panel.getBoundingClientRect().top);
    panel.style.setProperty("--blog-filter-panel-height", `${available}px`);
  }

  function schedule() {
    if (frame === null) frame = requestAnimationFrame(measure);
  }

  function alignOpenPanel() {
    if (panel.classList.contains("w--open")) {
      const stickyTop = parseFloat(getComputedStyle(filter).top) || 0;
      const distance = filter.getBoundingClientRect().top - stickyTop;
      if (distance > 1) {
        const target = window.scrollY + distance;
        if (window.lenis) window.lenis.scrollTo(target, { immediate: true, force: true });
        else window.scrollTo({ top: target, behavior: "instant" });
      }
    }
    schedule();
  }

  // Webflow updates the open class before the next paint, including keyboard opens.
  const observer = new MutationObserver(alignOpenPanel);
  observer.observe(panel, { attributes: true, attributeFilter: ["class"] });
  $(window).on("resize.blogFilterPanel scroll.blogFilterPanel", schedule);
  viewport?.addEventListener("resize", schedule);
  schedule();
  return () => {
    observer.disconnect();
    $(window).off(".blogFilterPanel");
    viewport?.removeEventListener("resize", schedule);
    if (frame !== null) cancelAnimationFrame(frame);
    panel.style.removeProperty("--blog-filter-panel-height");
    filter.style.removeProperty("--blog-filter-left-inset");
    filter.style.removeProperty("--blog-filter-right-inset");
  };
}

function articleListing() {
  // Shared CMS listing controls for Success Stories and Blogs.
  const paging = { initial: 12, more: 3 };
  const cleanups = [];
  $("[article-list]").each(function (index) {
    const root = this, $root = $(root), namespace = `.articleListing${index}`;
    const $items = $root.find("[article-item]");
    const $filters = $root.find("[article-filter]");
    const $search = $root.find("[article-search]");
    const $more = $root.find("[article-more]");
    const $empty = $root.find("[article-empty]");
    const $clear = $root.find("[article-clear]");
    const $pagination = $root.find("[article-pagination]");
    const list = $root.find("[article-items]")[0] || $items[0]?.parentElement;
    const normalize = value => String(value || "").trim().toLowerCase();
    const entries = $items.toArray().map(element => ({
      element,
      topics: Array.from(element.querySelectorAll("[article-topic]"), topic => normalize(topic.textContent)),
      text: normalize(element.textContent),
    }));
    const filters = $filters.toArray().map(element => ({
      element,
      input: element.querySelector('input[type="checkbox"]'),
      topic: normalize(element.textContent),
    }));
    const restore = rememberAttributes($items.add($filters).add($more).add($empty).add($pagination).add($root), ["hidden", "aria-hidden", "aria-live", "aria-busy"]);
    const controller = new AbortController();
    const appended = [];
    const appendedHover = [];
    let nextUrl = $pagination.find(".w-pagination-next").attr("href");
    let loading = Boolean(nextUrl && list), destroyed = false;
    let visibleLimit = paging.initial, refreshFrame = null;
    $pagination.prop("hidden", true);
    $empty.attr("aria-live", "polite");

    function render() {
      const available = new Set(entries.flatMap(entry => entry.topics));
      filters.forEach(filter => { filter.element.hidden = !loading && !available.has(filter.topic); });
      const selected = filters.filter(filter => !filter.element.hidden && filter.input?.checked).map(filter => filter.topic);
      const query = normalize($search.val());
      let matched = 0;
      entries.forEach(entry => {
        const matches = (!selected.length || entry.topics.some(topic => selected.includes(topic))) && (!query || entry.text.includes(query));
        entry.element.hidden = !matches || matched >= visibleLimit;
        if (matches) matched += 1;
      });
      $more.prop("hidden", matched <= visibleLimit && !loading);
      $empty.prop("hidden", matched !== 0 || loading);
      $root.attr("aria-busy", String(loading));
      if (refreshFrame !== null) cancelAnimationFrame(refreshFrame);
      refreshFrame = requestAnimationFrame(() => {
        refreshFrame = null;
        window.lenis?.resize();
        window.ScrollTrigger?.refresh();
      });
    }
    // Read native CMS pagination so filters include posts beyond Webflow's first 100.
    async function loadRemainingPages() {
      const visited = new Set([window.location.href]);
      try {
        while (nextUrl && !destroyed) {
          const url = new URL(nextUrl, window.location.href);
          if (url.origin !== window.location.origin || url.pathname !== window.location.pathname || visited.has(url.href)) {
            throw new Error("Unexpected article pagination URL");
          }
          visited.add(url.href);
          const response = await fetch(url.href, { signal: controller.signal });
          if (!response.ok) throw new Error(`Article page returned ${response.status}`);
          const page = new DOMParser().parseFromString(await response.text(), "text/html");
          if (destroyed) return;
          const source = page.querySelectorAll("[article-list]")[index];
          if (!source) throw new Error("Article list missing from next page");
          const pageItems = [];
          source.querySelectorAll("[article-item]").forEach(item => {
            const element = document.importNode(item, true);
            element.querySelectorAll("img").forEach(image => { image.loading = "lazy"; });
            element.hidden = true;
            list.appendChild(element);
            appended.push(element);
            pageItems.push(element);
            entries.push({
              element,
              topics: Array.from(element.querySelectorAll("[article-topic]"), topic => normalize(topic.textContent)),
              text: normalize(element.textContent),
            });
          });
          if (window.gsap) appendedHover.push(onDesktop(() => lineHover($(pageItems))));
          nextUrl = source.querySelector("[article-pagination] .w-pagination-next")?.getAttribute("href");
          render();
        }
      } catch (error) {
        if (destroyed) return;
        // Keep Webflow's native links available if a page could not be loaded.
        $pagination.prop("hidden", false);
        console.warn("Article pagination could not finish loading.", error);
      } finally {
        if (!destroyed) { loading = false; render(); }
      }
    }
    function resetPage() { visibleLimit = paging.initial; render(); }
    $filters.on(`change${namespace}`, 'input[type="checkbox"]', resetPage);
    $search.on(`input${namespace}`, resetPage);
    $more.on(`click${namespace}`, event => { event.preventDefault(); visibleLimit += paging.more; render(); });
    $clear.on(`click${namespace}`, event => {
      event.preventDefault();
      filters.forEach(filter => { if (filter.input) filter.input.checked = false; });
      $filters.find(".w-checkbox-input").removeClass("w--redirected-checked");
      $search.val("");
      resetPage();
    });
    $root.find("form").on(`submit${namespace}`, event => event.preventDefault());
    render();
    if (loading) loadRemainingPages();
    cleanups.push(() => {
      destroyed = true;
      controller.abort();
      appendedHover.forEach(media => media.revert());
      $filters.add($search).add($more).add($clear).add($root.find("form")).off(namespace);
      if (refreshFrame !== null) cancelAnimationFrame(refreshFrame);
      appended.forEach(element => element.remove());
      restore();
    });
  });
  return () => cleanups.forEach(cleanup => cleanup());
}

function wallCmsLayout() {
  // CMS WALL — repeat the composition, keeping each row inside its native width.
  const spacing = {
    leftRem: [2, 8, 0, 12, 4, 0, 10, 18],
    topRem: [[0, 4, 1.5], [3, 0], [0, 2], [4, 0]],
  };
  const cleanups = [];
  $("[wall-cms-grid]").each(function () {
    const grid = this;
    const cards = Array.from(grid.querySelectorAll("[wall-cms-card]"));
    if (!cards.length) return;
    const originals = cards.map(card => ({
      left: card.style.marginLeft,
      top: card.style.marginTop,
    }));
    let frame = null, refreshTimer = null, lastWidth = 0;

    function layout() {
      frame = null;
      cards.forEach(card => { card.style.marginLeft = "0rem"; card.style.marginTop = "0rem"; });
      const bounds = grid.getBoundingClientRect();
      if (!bounds.width) return;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const rows = [];
      cards.forEach(card => {
        const rect = card.getBoundingClientRect();
        if (!rect.width) return;
        let row = rows[rows.length - 1];
        if (!row || Math.abs(rect.top - row.top) > 2) {
          row = { top: rect.top, cards: [], right: rect.right };
          rows.push(row);
        }
        row.cards.push(card);
        row.right = Math.max(row.right, rect.right);
      });
      rows.forEach((row, index) => {
        const room = Math.max(0, bounds.right - row.right - 2);
        const inset = Math.min(spacing.leftRem[index % spacing.leftRem.length], room / rem);
        row.cards[0].style.marginLeft = `${inset}rem`;
        if (row.cards.length < 2) return;
        const offsets = spacing.topRem[index % spacing.topRem.length];
        row.cards.forEach((card, position) => {
          card.style.marginTop = `${offsets[position % offsets.length]}rem`;
        });
      });
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        window.lenis?.resize();
        window.ScrollTrigger?.refresh();
      }, 150);
    }

    function schedule() {
      if (frame === null) frame = requestAnimationFrame(layout);
    }
    const observer = new ResizeObserver(entries => {
      const width = entries[0].contentRect.width;
      if (Math.abs(width - lastWidth) < 0.5) return;
      lastWidth = width;
      schedule();
    });
    observer.observe(grid);
    grid.addEventListener("load", schedule, true);
    window.addEventListener("resize", schedule);
    schedule();
    cleanups.push(() => {
      observer.disconnect();
      grid.removeEventListener("load", schedule, true);
      window.removeEventListener("resize", schedule);
      if (frame !== null) cancelAnimationFrame(frame);
      clearTimeout(refreshTimer);
      cards.forEach((card, index) => {
        card.style.marginLeft = originals[index].left;
        card.style.marginTop = originals[index].top;
      });
    });
  });
  return () => cleanups.forEach(cleanup => cleanup());
}

function videoPlayMagnet() {
  // PLAY BUTTON FOLLOW — one continuous tween per axis, including the return home.
  const motion = {
    follow: { duration: 0.35 },
    reset: { duration: 0.55 },
    ease: "power2.out",
  };
  if (!window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return null;
  const cleanups = [];
  $("[video-wrap], .video-wrap").each(function (index) {
    const wrap = this, $wrap = $(wrap);
    const $buttons = $wrap.find("[initial-play], .initial-play, .video-initial-play").filter(function () {
      return $(this).closest("[video-wrap], .video-wrap")[0] === wrap && !this.closest("[video-popup]");
    });
    const button = $buttons.filter("[initial-play], .initial-play")[0] || $buttons[0];
    if (!button) return;
    const namespace = `videoPlayMagnet${index}`;
    const restore = rememberAttributes($(button), ["style"]);
    const baseX = Number(gsap.getProperty(button, "x")) || 0;
    const baseY = Number(gsap.getProperty(button, "y")) || 0;
    const xTo = gsap.quickTo(button, "x", { duration: motion.follow.duration, ease: motion.ease });
    const yTo = gsap.quickTo(button, "y", { duration: motion.follow.duration, ease: motion.ease });
    let bounds = null;

    function moveTo(x, y, duration) {
      const currentX = Number(gsap.getProperty(button, "x"));
      const currentY = Number(gsap.getProperty(button, "y"));
      xTo.tween.duration(duration); yTo.tween.duration(duration);
      // Explicit live starts keep rapid leave/re-entry continuous, even mid-return.
      xTo(x, currentX); yTo(y, currentY);
    }

    function measure() {
      const rect = wrap.getBoundingClientRect(), buttonRect = button.getBoundingClientRect();
      const scaleX = rect.width / (wrap.offsetWidth || rect.width || 1);
      const scaleY = rect.height / (wrap.offsetHeight || rect.height || 1);
      bounds = {
        x: buttonRect.left + buttonRect.width / 2 - (Number(gsap.getProperty(button, "x")) - baseX) * scaleX,
        y: buttonRect.top + buttonRect.height / 2 - (Number(gsap.getProperty(button, "y")) - baseY) * scaleY,
        scaleX, scaleY,
      };
    }

    function move(event) {
      if (event.originalEvent?.pointerType === "touch") return;
      if (!bounds) measure();
      const x = (event.clientX - bounds.x) / bounds.scaleX;
      const y = (event.clientY - bounds.y) / bounds.scaleY;
      moveTo(baseX + x, baseY + y, motion.follow.duration);
    }

    function reset() {
      bounds = null;
      moveTo(baseX, baseY, motion.reset.duration);
    }

    $wrap.on(`pointerenter.${namespace} pointermove.${namespace}`, move)
      .on(`pointerleave.${namespace} pointercancel.${namespace}`, reset);
    $(button).on(`click.${namespace}`, reset);
    $(window).on(`resize.${namespace} scroll.${namespace}`, () => { bounds = null; })
      .on(`blur.${namespace}`, reset);
    cleanups.push(() => {
      $wrap.off(`.${namespace}`); $(button).off(`.${namespace}`); $(window).off(`.${namespace}`);
      xTo.tween.kill(); yTo.tween.kill(); restore();
    });
  });
  return () => cleanups.forEach(cleanup => cleanup());
}

function videoPopupAnimation() {
  // FULLSCREEN PLAYER — Webflow owns layout; Flowplay owns playback and controls.
  const motion = {
    open: { start: 0, opacity: 1, duration: 0.3, ease: "power1.in" },
    close: { start: 0, opacity: 0, duration: 0.2, ease: "power1.in" },
  };
  if (!window.gsap) return null;
  const cleanups = [];
  let closeActive = null;
  $("[video-popup]").each(function (index) {
    const popup = this, $popup = $(popup), key = $popup.attr("video-popup");
    const $open = $("[video-popup-open]").filter(function () { return this.getAttribute("video-popup-open") === key; });
    const $close = $popup.find("[video-popup-close]");
    const video = $popup.find('video[f-data-video="video-element"]')[0];
    if (!key || !$open.length || !$close.length || !video) return;
    const namespace = `videoPopup${index}`;
    const restorePopup = rememberAttributes($popup, ["style", "id", "role", "aria-modal", "aria-label", "aria-hidden", "inert", "tabindex", "data-lenis-prevent"]);
    const restoreOpen = rememberAttributes($open, ["aria-haspopup", "aria-controls", "aria-expanded"]);
    if (!popup.id) popup.id = uniqueElementId("video-popup");
    $popup.attr({ role: "dialog", "aria-modal": "true", "aria-hidden": "true", tabindex: "-1", "data-lenis-prevent": "" }).prop("inert", true);
    if (!$popup.attr("aria-label")) $popup.attr("aria-label", "Video player");
    $open.attr({ "aria-haspopup": "dialog", "aria-controls": popup.id, "aria-expanded": "false" });
    gsap.set(popup, { display: "none", autoAlpha: 0 });
    let opened = false, closing = false, tween = null, trigger = null, marker = null, scrollLock = null;
    let restoreBackground = null, fullscreenEntered = false;

    function ownsFullscreen() {
      const element = document.fullscreenElement || document.webkitFullscreenElement;
      return Boolean(element && (element === popup || popup.contains(element)));
    }

    function exitFullscreen() {
      if (!ownsFullscreen()) return;
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (!exit) return;
      try { Promise.resolve(exit.call(document)).catch(() => {}); } catch (_) {}
    }

    function enterFullscreen() {
      const request = popup.requestFullscreen || popup.webkitRequestFullscreen;
      if (!request) return;
      // Request inside the Play gesture; rejection leaves the existing popup usable.
      try {
        const result = popup.requestFullscreen
          ? request.call(popup, { navigationUI: "hide" }) : request.call(popup);
        Promise.resolve(result).then(() => {
          if (!opened || closing) exitFullscreen();
          else fullscreenEntered = ownsFullscreen();
        }).catch(() => {});
      } catch (_) {}
    }

    function fullscreenChanged() {
      if (ownsFullscreen()) {
        fullscreenEntered = true;
        if (!opened || closing) exitFullscreen();
      } else if (fullscreenEntered) {
        fullscreenEntered = false;
        if (opened && !closing) close();
      }
    }

    function finishClose() {
      exitFullscreen();
      fullscreenEntered = false;
      gsap.set(popup, { display: "none", autoAlpha: 0 });
      $popup.attr("aria-hidden", "true").prop("inert", true);
      $open.attr("aria-expanded", "false");
      $(document).off(`.${namespace}`);
      if (restoreBackground) { restoreBackground(); restoreBackground = null; }
      if (marker) { marker.replaceWith(popup); marker = null; }
      if (scrollLock) {
        document.documentElement.style.overflow = scrollLock.overflow;
        document.documentElement.style.scrollbarGutter = scrollLock.gutter;
        if (!scrollLock.stopped) window.lenis?.start();
        scrollLock = null;
      }
      opened = false; closing = false;
      if (closeActive === close) closeActive = null;
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    }

    function close(immediate = false) {
      if (!opened || (closing && !immediate)) return;
      closing = true;
      if (tween) tween.kill();
      $popup.find('[f-data-video="pause-button"]').first().trigger("click");
      video.pause();
      if (immediate) { finishClose(); return; }
      tween = gsap.to(popup, { autoAlpha: motion.close.opacity, delay: motion.close.start,
        duration: motion.close.duration, ease: motion.close.ease, onComplete: finishClose });
    }

    function focusables() {
      return $popup.find('button, a[href], input, select, textarea, [tabindex]').filter(":visible")
        .filter(function () { return !this.disabled && this.tabIndex >= 0 && !this.closest("[inert]"); });
    }

    function open($trigger) {
      if (opened) return;
      if (closeActive) closeActive(true);
      opened = true; trigger = $trigger[0]; closeActive = close;
      // Keep fixed positioning independent of animated/transformed section ancestors.
      marker = document.createComment("video-popup-position");
      popup.before(marker);
      document.body.appendChild(popup);
      const $background = $(document.body).children().not(popup).not("script, style, link");
      restoreBackground = rememberAttributes($background, ["inert"]);
      $background.prop("inert", true);
      const html = document.documentElement;
      scrollLock = { overflow: html.style.overflow, gutter: html.style.scrollbarGutter, stopped: Boolean(window.lenis?.isStopped) };
      window.lenis?.stop();
      html.style.scrollbarGutter = "auto"; html.style.overflow = "hidden";
      $popup.attr("aria-hidden", "false").prop("inert", false);
      $open.attr("aria-expanded", "true");
      gsap.set(popup, { display: "flex", visibility: "visible", opacity: 0 });
      tween = gsap.to(popup, { autoAlpha: motion.open.opacity, delay: motion.open.start,
        duration: motion.open.duration, ease: motion.open.ease });
      $close[0].focus({ preventScroll: true });
      $(document).on(`fullscreenchange.${namespace} webkitfullscreenchange.${namespace}`, fullscreenChanged)
        .on(`keydown.${namespace}`, function (event) {
        if (event.key === "Escape") { event.preventDefault(); close(); }
        if (event.key !== "Tab") return;
        const items = focusables().toArray(), first = items[0], last = items[items.length - 1];
        if (!first) { event.preventDefault(); popup.focus({ preventScroll: true }); return; }
        if (event.shiftKey && (document.activeElement === first || !items.includes(document.activeElement))) {
          event.preventDefault(); last.focus({ preventScroll: true });
        } else if (!event.shiftKey && (document.activeElement === last || !items.includes(document.activeElement))) {
          event.preventDefault(); first.focus({ preventScroll: true });
        }
      });
      // Use Flowplay's control so its Play/Pause icons stay in sync.
      const play = $popup.find('[f-data-video="play-button"]')[0];
      if (play) play.click();
      else video.play().catch(() => {});
      enterFullscreen();
    }

    const unbindOpen = bindControlActivation($open, namespace, open);
    const unbindClose = bindControlActivation($close, namespace, () => close());
    $popup.on(`wheel.${namespace} touchmove.${namespace}`, event => event.stopPropagation());
    cleanups.push(() => {
      close(true);
      if (tween) tween.kill();
      unbindOpen(); unbindClose(); $popup.off(`.${namespace}`);
      restorePopup(); restoreOpen();
    });
  });
  return () => cleanups.forEach(cleanup => cleanup());
}

function featureComparison() {
  const motion = { underline: { duration: 0.3, ease: "power1.in" } };
  const categories = {
    support: "Service & Support",
    infrastructure: "Infrastructure",
    technology: "Technology",
    stores: ["Eco System", "Ecosystem", "IEX Stores (Add-On)"],
  };
  const cleanups = [];
  $("[final-feature-table]").each(function () {
    const $table = $(this), $filters = $table.find("[final-feature-filter-item]");
    const addedHooks = [];
    ["final-feature-header-wrap", "final-feature-body"].forEach(name => {
      $table.find(`.${name}`).each(function () {
        if (!this.hasAttribute(name)) { this.setAttribute(name, ""); addedHooks.push([this, name]); }
      });
    });
    const $marker = $table.find("[final-feature-marker]").first(), marker = $marker[0];
    const header = $table.find("[final-feature-header-wrap]")[0];
    const body = $table.find("[final-feature-body]")[0];
    if (!$filters.length || !marker || !header || !body) return;
    const markerParent = marker.parentNode, markerNext = marker.nextSibling;
    const restoreFilters = rememberAttributes($filters, ["class", "aria-pressed"]);
    const restoreMarker = rememberAttributes($marker, ["style"]);
    const $rows = $table.find(".final-feature-row");
    const $cells = $rows.children(".final-feature-cell");
    const $items = $table.find("[final-feature-category]");
    const $heads = $(header).find("[final-feature-head]");
    const restoreRows = rememberAttributes($rows, ["class", "hidden"]);
    const restoreItems = rememberAttributes($items, ["hidden"]);
    const restoreHeads = rememberAttributes($heads, ["class", "hidden"]);
    const $ticks = $cells.find("[final-feature-value], .text, .text-x")
      .filter((_, element) => element.textContent.trim() === "✓");
    const restoreCells = rememberAttributes($cells, ["class", "final-feature-column", "hidden"]);
    const restoreTicks = rememberAttributes($ticks, ["class"]);
    $rows.each(function () {
      $(this).children(".final-feature-cell").each((index, cell) => cell.setAttribute("final-feature-column", index));
    });
    // Every category uses the same four-plan grid, including the former Stores tab.
    $items.find(".final-feature-row").removeClass("final-feature-stores-row");
    $items.find("[final-feature-column]").prop("hidden", false);
    const originalClip = body.style.getPropertyValue("clip-path");
    const originalClipPriority = body.style.getPropertyPriority("clip-path");
    let activeColumn = -1, resizeFrame = null, clipFrame = null, lastClip = -1;

    function activate($filter, immediate = false) {
      let state;
      const animate = !immediate && window.Flip && window.gsap &&
        window.matchMedia("(min-width: 992px) and (prefers-reduced-motion: no-preference)").matches;
      if (window.Flip) Flip.killFlipsOf(marker);
      if (animate) state = Flip.getState(marker);
      $filters.removeClass("is-active").attr("aria-pressed", "false");
      $filter.addClass("is-active").attr("aria-pressed", "true").append(marker);
      if (state) Flip.from(state, { ...motion.underline, absolute: true });
      if ($items.length) {
        const key = $filter.attr("final-feature-filter-item");
        const category = categories[key];
        const labels = Array.isArray(category) ? category : [category];
        $items.each(function () { this.hidden = !labels.includes(this.getAttribute("final-feature-category")); });
        $heads.each(function () {
          this.hidden = Boolean(this.getAttribute("final-feature-head"));
          $(this).removeClass("final-feature-inactive");
        });
        highlight(-1);
        syncHeader();
        clipRows();
        cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(() => {
          if (window.lenis) window.lenis.resize();
          if (window.ScrollTrigger) ScrollTrigger.refresh();
        });
      }
    }

    function highlight(column) {
      if (column === activeColumn) return;
      activeColumn = column;
      $cells.removeClass("final-feature-column-active final-feature-heading-active");
      $ticks.removeClass("final-feature-tick-active");
      if (column < 0) return;
      const $column = $cells.filter(`[final-feature-column="${column}"]`);
      $column.filter((_, cell) => !header.contains(cell)).addClass("final-feature-column-active");
      $column.filter((_, cell) => header.contains(cell)).addClass("final-feature-heading-active");
      $ticks.filter((_, tick) => Number(tick.closest("[final-feature-column]").getAttribute("final-feature-column")) === column)
        .addClass("final-feature-tick-active");
    }

    function syncHeader() { header.scrollLeft = body.scrollLeft; }
    // Keep scrolled rows behind the sticky black header, including above the nav.
    function clipRows() {
      cancelAnimationFrame(clipFrame);
      clipFrame = null;
      const bodyRect = body.getBoundingClientRect();
      const inset = Math.max(0, Math.min(bodyRect.height, header.getBoundingClientRect().bottom - bodyRect.top));
      if (inset === lastClip) return;
      lastClip = inset;
      body.style.setProperty("clip-path", `inset(${inset}px 0 0 0)`);
    }
    function scheduleClip() {
      if (clipFrame === null) clipFrame = requestAnimationFrame(clipRows);
    }
    const unbind = bindControlActivation($filters, "featureComparison", $filter => activate($filter));
    $table.on("pointerover.featureComparison", event => {
      if (event.originalEvent.pointerType === "touch") return;
      const cell = $(event.target).closest("[final-feature-column]")[0];
      highlight(cell ? Number(cell.getAttribute("final-feature-column")) : -1);
    }).on("pointerleave.featureComparison", () => highlight(-1));
    body.addEventListener("scroll", syncHeader, { passive: true });
    window.addEventListener("scroll", scheduleClip, { passive: true });
    window.addEventListener("resize", scheduleClip, { passive: true });
    const observer = new ResizeObserver(() => { syncHeader(); scheduleClip(); });
    observer.observe(body);
    observer.observe(header);
    activate($filters.first(), true);
    syncHeader();

    cleanups.push(() => {
      unbind(); $table.off(".featureComparison"); observer.disconnect();
      body.removeEventListener("scroll", syncHeader);
      window.removeEventListener("scroll", scheduleClip);
      window.removeEventListener("resize", scheduleClip);
      cancelAnimationFrame(clipFrame);
      cancelAnimationFrame(resizeFrame);
      if (originalClip) body.style.setProperty("clip-path", originalClip, originalClipPriority);
      else body.style.removeProperty("clip-path");
      if (window.Flip) Flip.killFlipsOf(marker);
      markerParent.insertBefore(marker, markerNext && markerNext.parentNode === markerParent ? markerNext : null);
      restoreFilters(); restoreMarker(); restoreRows(); restoreItems(); restoreHeads(); restoreCells(); restoreTicks();
      addedHooks.forEach(([element, name]) => element.removeAttribute(name));
    });
  });
  return () => cleanups.forEach(cleanup => cleanup());
}

function featureDetails() {
  const cleanups = [];
  $("[final-feature-modal]").each(function () {
    const dialog = this, $dialog = $(dialog);
    const $component = $dialog.closest(".pricing-table-wrap");
    const $title = $dialog.find("[final-feature-modal-title]");
    const $copy = $dialog.find("[final-feature-modal-copy]");
    const $close = $dialog.find("[final-feature-modal-close]");
    if (!dialog.showModal || !$component.length || !$title.length || !$copy.length) return;
    const $names = $component.find("[final-feature-name]").filter(function () {
      return $(this).closest("[final-feature-category]").find("[final-feature-details]").text().trim().length > 0;
    });
    const $triggers = $names.closest(".final-feature-row");
    const restoreDialog = rememberAttributes($dialog, ["id", "aria-labelledby", "aria-describedby"]);
    const restoreTitle = rememberAttributes($title, ["id"]);
    const restoreCopy = rememberAttributes($copy, ["id"]);
    const restoreNames = rememberAttributes($names, ["class", "line-hover-item"]);
    const restoreTriggers = rememberAttributes($triggers, ["class", "role", "tabindex", "aria-label", "aria-haspopup", "aria-controls"]);
    const originalTitle = $title.text(), originalCopy = $copy.html();
    if (!dialog.id) dialog.id = uniqueElementId("feature-details-dialog");
    if (!$title.attr("id")) $title.attr("id", uniqueElementId("feature-details-title"));
    if (!$copy.attr("id")) $copy.attr("id", uniqueElementId("feature-details-copy"));
    $dialog.attr({ "aria-labelledby": $title.attr("id"), "aria-describedby": $copy.attr("id") });
    $names.addClass("final-feature-trigger").attr("line-hover-item", "");
    $triggers.addClass("final-feature-row-trigger").attr({ role: "button", tabindex: "0", "aria-haspopup": "dialog", "aria-controls": dialog.id })
      .each(function () { $(this).attr("aria-label", $(this).find("[final-feature-name]").text().trim()); });
    let scrollLock = null, trigger = null, backdropDown = false;

    function restoreScroll() {
      if (!scrollLock) return;
      document.documentElement.style.overflow = scrollLock.html;
      document.documentElement.style.scrollbarGutter = scrollLock.gutter;
      if (!scrollLock.stopped) window.lenis?.start();
      scrollLock = null;
    }
    function open($trigger) {
      const details = $trigger.closest("[final-feature-category]").find("[final-feature-details]")[0];
      if (!details || dialog.open) return;
      trigger = $trigger[0];
      $title.text($trigger.find("[final-feature-name]").text().trim());
      $copy.empty().append($(details).contents().clone());
      const html = document.documentElement;
      scrollLock = { html: html.style.overflow,
        gutter: html.style.scrollbarGutter, stopped: Boolean(window.lenis?.isStopped) };
      window.lenis?.stop();
      html.style.scrollbarGutter = "stable";
      html.style.overflow = "hidden";
      dialog.showModal();
      $close[0]?.focus({ preventScroll: true });
    }
    function close() { if (dialog.open) dialog.close(); }
    $triggers.on("click.featureDetails", function (event) {
      event.preventDefault(); open($(this));
    }).on("keydown.featureDetails", function (event) {
      if (event.target !== this || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault(); open($(this));
    });
    const unbindClose = bindControlActivation($close, "featureDetails", close);
    $dialog.on("pointerdown.featureDetails", event => { backdropDown = event.target === dialog; })
      .on("click.featureDetails", event => { if (backdropDown && event.target === dialog) close(); })
      .on("close.featureDetails", () => { restoreScroll(); trigger?.focus({ preventScroll: true }); });
    cleanups.push(() => {
      close(); restoreScroll();
      $triggers.off(".featureDetails"); unbindClose(); $dialog.off(".featureDetails");
      restoreDialog(); restoreTitle(); restoreCopy(); restoreNames(); restoreTriggers();
      $title.text(originalTitle); $copy.html(originalCopy);
    });
  });
  return () => cleanups.forEach(cleanup => cleanup());
}

function productUpdates() {
  const cleanups = [];
  $("[product-updates]").each(function () {
    const $items = $(this).find("[updates-item]"), $more = $(this).find("[updates-more]");
    const restoreItems = rememberAttributes($items, ["hidden"]);
    const restoreMore = rememberAttributes($more, ["aria-disabled"]);
    let shown = 7;
    function render() {
      $items.each((i, item) => { item.hidden = i >= shown; });
      $more.attr("aria-disabled", String(shown >= $items.length));
    }
    const unbind = bindControlActivation($more, "productUpdates", () => {
      shown += 7; render();
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    });
    render();
    cleanups.push(() => { unbind(); restoreItems(); restoreMore(); });
  });
  return () => cleanups.forEach(cleanup => cleanup());
}

function careerBenefits() {
  const dragThreshold = 6;
  const cleanups = [];

  $(".career-benefits").each(function () {
    const root = this, $track = $(root).find(".career-benefits-track").first();
    const track = $track[0];
    if (!track || track.dataset.benefitsReady) return;

    const restoreTrack = rememberAttributes($track, ["id", "data-benefits-ready"]);
    track.dataset.benefitsReady = "true";
    // Keep this drag-only track in the page's normal vertical Lenis flow.
    $track.removeAttr("data-lenis-prevent").off("wheel.siteLenis touchmove.siteLenis");
    if (!track.id) track.id = uniqueElementId("career-benefits-track");

    const $controls = $('<div class="career-benefits-slider-controls"></div>');
    const $bar = $('<input class="career-benefits-scrollbar" type="range" min="0" max="100" step="0.1" value="0">')
      .attr({ "aria-label": "Scroll employee benefits", "aria-controls": track.id });
    $controls.append($bar).insertAfter($track);
    const controls = $controls[0], bar = $bar[0];
    let frame = null, destroyed = false, drag = null, suppressClick = false;

    function update() {
      frame = null;
      const max = track.scrollWidth - track.clientWidth;
      controls.hidden = max <= 1;
      if (controls.hidden) return;
      bar.value = String(100 * track.scrollLeft / max);
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const width = Math.min(bar.clientWidth, Math.max(
        1.5 * rem, bar.clientWidth * track.clientWidth / track.scrollWidth
      ));
      bar.style.setProperty("--thumb-width", width + "px");
    }

    function schedule() {
      if (destroyed || frame !== null) return;
      frame = requestAnimationFrame(update);
    }

    $bar.on("input.careerBenefits", () => {
      track.scrollLeft = (track.scrollWidth - track.clientWidth) * Number(bar.value) / 100;
    });

    $track.on("pointerdown.careerBenefits", event => {
      const pointer = event.originalEvent;
      if (!pointer.isPrimary || pointer.button !== 0) return;
      if ($(event.target).closest("a, button, input, textarea, select, [contenteditable]").length) return;
      suppressClick = false;
      drag = { id: pointer.pointerId, x: pointer.clientX, y: pointer.clientY,
        scroll: track.scrollLeft, active: false };
    });

    $track.on("pointermove.careerBenefits", event => {
      const pointer = event.originalEvent;
      if (!drag || drag.id !== pointer.pointerId) return;
      const dx = pointer.clientX - drag.x, dy = pointer.clientY - drag.y;
      if (!drag.active) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < dragThreshold) return;
        // Vertical gestures stay with the page; only a horizontal drag moves cards.
        if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
        drag.active = true;
        suppressClick = true;
        track.setPointerCapture(pointer.pointerId);
        $track.addClass("is-benefits-dragging");
      }
      if (pointer.cancelable) event.preventDefault();
      track.scrollLeft = drag.scroll - dx;
    });

    function endDrag(event) {
      const pointer = event.originalEvent;
      if (!drag || drag.id !== pointer.pointerId) return;
      drag = null;
      $track.removeClass("is-benefits-dragging");
      if (track.hasPointerCapture(pointer.pointerId)) track.releasePointerCapture(pointer.pointerId);
      if (event.type === "pointercancel") suppressClick = false;
    }

    function preventDragClick(event) {
      if (!suppressClick) return;
      event.preventDefault();
      event.stopPropagation();
      suppressClick = false;
    }

    $track.on("pointerup.careerBenefits pointercancel.careerBenefits lostpointercapture.careerBenefits", endDrag)
      .on("dragstart.careerBenefits", event => event.preventDefault())
      .on("scroll.careerBenefits", schedule);
    track.addEventListener("click", preventDragClick, true);
    root.addEventListener("load", schedule, true);
    const observer = new ResizeObserver(schedule);
    observer.observe(track);
    observer.observe(controls);
    $track.children(".career-benefit-card").each((_, card) => observer.observe(card));
    document.fonts.ready.then(schedule);
    update();

    cleanups.push(() => {
      destroyed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      $track.off(".careerBenefits").removeClass("is-benefits-dragging");
      if (drag && track.hasPointerCapture(drag.id)) track.releasePointerCapture(drag.id);
      drag = null;
      track.removeEventListener("click", preventDragClick, true);
      root.removeEventListener("load", schedule, true);
      $controls.remove();
      track.scrollLeft = 0;
      restoreTrack();
    });
  });

  return () => cleanups.forEach(cleanup => cleanup());
}

function careerOpenings() {
  const cleanups = [];
  $("[career-openings]").each(function () {
    const $root = $(this), $jobs = $root.find("[career-job]");
    const $search = $root.find("[career-job-search]"), $filters = $root.find("[career-job-filter]");
    const $empty = $root.find("[career-empty]"), $form = $root.find("[career-search-form]");
    if (!$jobs.length || !$search.length) return;
    const restoreJobs = rememberAttributes($jobs, ["hidden"]);
    const restoreFilters = rememberAttributes($filters, ["class", "aria-pressed"]);
    const restoreEmpty = rememberAttributes($empty, ["hidden", "class", "role", "aria-live"]);
    let department = "";
    $empty.removeClass("is-hidden").attr({ role: "status", "aria-live": "polite", hidden: true });
    function filter() {
      const query = String($search.val() || "").trim().toLowerCase();
      let visible = 0;
      $jobs.each(function () {
        const $job = $(this), category = $job.find("[career-job-department]").text().trim().toLowerCase();
        const matches = $job.text().toLowerCase().includes(query) && (!department || !category || category === department);
        this.hidden = !matches;
        if (matches) visible++;
      });
      $empty.prop("hidden", visible !== 0);
      $filters.each(function () {
        const active = $(this).text().trim().toLowerCase() === department;
        $(this).toggleClass("is-active", active).attr("aria-pressed", String(active));
      });
      if (window.lenis) window.lenis.resize();
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    }
    const unbind = bindControlActivation($filters, "careerOpenings", ($filter) => {
      const value = $filter.text().trim().toLowerCase();
      department = department === value ? "" : value;
      filter();
    });
    $search.on("input.careerOpenings", filter);
    $form.on("submit.careerOpenings", (event) => { event.preventDefault(); event.stopImmediatePropagation(); });
    filter();
    cleanups.push(() => { unbind(); $search.off(".careerOpenings"); $form.off(".careerOpenings"); restoreJobs(); restoreFilters(); restoreEmpty(); });
  });
  return () => cleanups.forEach((cleanup) => cleanup());
}

function mobileSolutionHeaderArt() {
  const pageId = document.documentElement.getAttribute("data-wf-page");
  const pages = new Set([
    "6abbde0cb7e6f39d52509b87", "6abbde0cb7e6f39d52509b99", "6abbde0cb7e6f39d52509b9a",
    "6abbde0cb7e6f39d52509b9b", "6abbde0cb7e6f39d52509b9c", "6abbde0cb7e6f39d52509b9d",
    "6abbde0cb7e6f39d52509b9e", "6abbde0cb7e6f39d52509ba2", "6abbde0cb7e6f39d52509ba3",
    "6abbde0cb7e6f39d52509ba4", "6abbde0cb7e6f39d52509ba5", "6abbde0cb7e6f39d52509ba6",
    "6abbde0cb7e6f39d52509ba7", "6abbde0cb7e6f39d52509ba9", "6abbde0cb7e6f39d52509baa",
    "6abbde0cb7e6f39d52509bab", "6abbde0cb7e6f39d52509bac", "6abbde0cb7e6f39d52509bad",
  ]);
  if (!pages.has(pageId)) return null;
  const $images = $("[header-desktop-image]").filter(function () {
    return !$(this).siblings("[header-mobile-image]:not(.w-condition-invisible)").length;
  });
  if (!$images.length) return null;
  const restore = rememberAttributes($images, ["solution-header-art", "sizes"]);
  // The desktop exports include empty space for copy. Request enough pixels for the mobile crop.
  $images.attr({ "solution-header-art": "", sizes: "1000px" });
  return restore;
}

function mobileHomepageDetails() {
  if (!$("[lander-wrap]").length) return null;
  const mobileDetails = { submitLabel: "Submit" };
  const $submit = $("[mobile-footer-submit]");
  const restore = rememberAttributes($submit, ["value"]);
  $submit.val(mobileDetails.submitLabel);

  return restore;
}

function customProducts() {
  const cleanups = [];
  $("[custom-products]").each(function () {
    const $root = $(this), $tabs = $root.find("[custom-category-trigger]");
    const $panels = $root.find("[custom-category-panel]");
    if (!$tabs.length || !$panels.length) return;
    const $filters = $root.find("[custom-decoration-filter]");
    const $cards = $root.find("[custom-decoration-card]");
    const restoreTabs = rememberAttributes($tabs, ["id", "class", "aria-selected", "tabindex"]);
    const $tabList = $tabs.first().parent();
    const restoreTabList = rememberAttributes($tabList, ["role", "aria-label"]);
    const restorePanels = rememberAttributes($panels, ["class", "role", "aria-labelledby", "aria-hidden", "inert"]);
    const restoreFilters = rememberAttributes($filters, ["class", "aria-pressed"]);
    const restoreCards = rememberAttributes($cards, ["style"]);
    let resizeFrame = null;
    $tabList.attr({ role: "tablist", "aria-label": "Custom product categories" });
    $tabs.each(function () {
      if (!this.id) this.id = `custom-category-${this.getAttribute("custom-category-trigger")}`;
    });

    function refreshHeight() {
      if (resizeFrame !== null) cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = null;
        if (window.lenis) window.lenis.resize();
        if (window.ScrollTrigger) ScrollTrigger.refresh();
      });
    }
    function selectCategory(value, refresh = true) {
      if (!$panels.filter((_, panel) => panel.getAttribute("custom-category-panel") === value).length) return;
      $tabs.each(function () {
        const active = this.getAttribute("custom-category-trigger") === value;
        $(this).toggleClass("active", active).attr({ "aria-selected": String(active), tabindex: active ? "0" : "-1" });
      });
      $panels.each(function () {
        const key = this.getAttribute("custom-category-panel"), active = key === value;
        const tab = $tabs.toArray().find(item => item.getAttribute("custom-category-trigger") === key);
        $(this).toggleClass("active", active).attr({ role: "tabpanel", "aria-labelledby": tab ? tab.id : "", "aria-hidden": String(!active) });
        if (active) this.removeAttribute("inert");
        else this.setAttribute("inert", "");
      });
      if (refresh) refreshHeight();
    }
    $tabs.on("click.customProducts", function (event) {
      event.preventDefault(); selectCategory(this.getAttribute("custom-category-trigger"));
    }).on("keydown.customProducts", function (event) {
      const keys = ["ArrowLeft", "ArrowRight", "Home", "End", " "];
      if (!keys.includes(event.key)) return;
      event.preventDefault();
      let index = $tabs.index(this);
      if (event.key === "Home") index = 0;
      else if (event.key === "End") index = $tabs.length - 1;
      else if (event.key !== " ") index = (index + (event.key === "ArrowRight" ? 1 : -1) + $tabs.length) % $tabs.length;
      $tabs[index].focus({ preventScroll: true });
      $tabs[index].scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
      selectCategory($tabs[index].getAttribute("custom-category-trigger"));
    });
    function selectDecoration(value, refresh = true) {
      $filters.each(function () {
        const active = this.getAttribute("custom-decoration-filter") === value;
        $(this).toggleClass("active", active).attr("aria-pressed", String(active));
      });
      $cards.each(function () {
        const show = value === "all" || this.getAttribute("custom-decoration-card").split(" ").includes(value);
        this.style.display = show ? "" : "none";
      });
      if (refresh) refreshHeight();
    }
    $filters.on("click.customProducts keydown.customProducts", function (event) {
      if (event.type === "keydown" && event.key !== " ") return;
      event.preventDefault(); selectDecoration(this.getAttribute("custom-decoration-filter"));
    });
    const initial = $panels.filter(".active").first().attr("custom-category-panel") || $tabs.first().attr("custom-category-trigger");
    selectCategory(initial, false); selectDecoration("all", false);
    cleanups.push(() => {
      if (resizeFrame !== null) cancelAnimationFrame(resizeFrame);
      $tabs.add($filters).off(".customProducts");
      restoreTabs(); restoreTabList(); restorePanels(); restoreFilters(); restoreCards();
    });
  });
  return () => cleanups.forEach(cleanup => cleanup());
}

function shopSlider() {
  if (!window.gsap || !$("[shop-slider]").length) return null;

  // SHOP SLIDER CONTROLS — timings in seconds; arrow travel in em.
  const sliderMotion = {
    arrows: { cardsPerStep: 1, duration: 0.3, ease: "power1.out", mergeLastStepBelow: 0.5 },
    arrowHover: { scale: 1.2, duration: 0.3, ease: "power1.in" },
    cardHover: { arrowX: "0.3em", duration: 0.3, ease: "power1.in" },
    cardBackground: { resting: "rgba(255,255,255,1)", hover: "rgba(255,255,255,0)", duration: 0.3, ease: "power1.in" },
    imageHover: { scale: 1.1, duration: 0.3, ease: "power1.in" },
  };
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const cleanups = [];

  $("[shop-slider]").each(function () {
    const $slider = $(this), $viewport = $slider.find("[shop-slider-viewport]").first();
    const $track = $viewport.find("[shop-slider-track]").first();
    const $cards = $track.children("[shop-slider-card]");
    // Opaque artwork keeps its image and backing still; only the link animates.
    const $mediaCards = $cards.filter(function () {
      return $(this).closest("[shop-slider-hover]").attr("shop-slider-hover") !== "link-only";
    });
    const $prev = $slider.find("[shop-slider-prev]"), $next = $slider.find("[shop-slider-next]");
    const $buttons = $prev.add($next);
    const $hoverArrows = $slider.find("[shop-slider-control-arrow], [shop-slider-link-arrow]");
    const $backgrounds = $cards.find("[shop-slider-image]");
    const $images = $cards.find("[shop-slider-product]");
    if (!$viewport.length || !$track.length || !$cards.length) return;
    const viewport = $viewport[0], track = $track[0];
    const restoreStyles = rememberAttributes($viewport.add($track).add($hoverArrows).add($backgrounds).add($images), ["style"]);
    const authoredPaddingLeft = viewport.style.getPropertyValue("padding-left");
    const restoreButtons = rememberAttributes($buttons, ["aria-disabled"]);
    let stops = [0], max = 0, target = 0;
    const clamp = value => Math.max(0, Math.min(max, value));

    function updateButtons() {
      $prev.attr("aria-disabled", String(target <= 1));
      $next.attr("aria-disabled", String(target >= max - 1));
    }
    function moveTo(value) {
      target = clamp(value);
      gsap.to(track, { x: -target, duration: reducedMotion.matches ? 0 : sliderMotion.arrows.duration,
        ease: sliderMotion.arrows.ease, overwrite: true });
      updateButtons();
    }
    function measure() {
      // Reveal both screen edges while keeping the first card's authored alignment.
      viewport.style.alignSelf = "flex-start";
      if (authoredPaddingLeft) viewport.style.paddingLeft = authoredPaddingLeft;
      else viewport.style.removeProperty("padding-left");
      const nativeStyle = getComputedStyle(viewport);
      const left = viewport.getBoundingClientRect().left - (parseFloat(nativeStyle.marginLeft) || 0);
      const padding = parseFloat(nativeStyle.paddingLeft) || 0;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      viewport.style.width = `${document.documentElement.clientWidth}px`;
      viewport.style.marginLeft = `${-left}px`;
      viewport.style.paddingLeft = `${(padding + left) / rem}rem`;
      const style = getComputedStyle(viewport);
      const width = viewport.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      max = Math.max(0, track.scrollWidth - width);
      const first = $cards[0].offsetLeft;
      const stepWidth = $cards.length > 1 ? $cards[1].offsetLeft - first : $cards[0].offsetWidth;
      stops = [...new Set([0, ...$cards.toArray().map(card => clamp(card.offsetLeft - first)), max])];
      // Fold a tiny final movement into the preceding click, keeping the last card visible.
      if (stops.length > 2 && max - stops[stops.length - 2] < stepWidth * sliderMotion.arrows.mergeLastStepBelow) {
        stops.splice(stops.length - 2, 1);
      }
      target = clamp(target);
      gsap.killTweensOf(track);
      gsap.set(track, { x: -target });
      updateButtons();
    }
    function step(direction) {
      const available = stops.filter(value => direction > 0 ? value > target + 1 : value < target - 1);
      if (direction < 0) available.reverse();
      const index = Math.min(available.length, Math.max(1, sliderMotion.arrows.cardsPerStep)) - 1;
      if (index >= 0) moveTo(available[index]);
    }
    $buttons.on("click.shopSlider keydown.shopSlider", function (event) {
      if (event.type === "keydown" && !["Enter", " "].includes(event.key)) return;
      event.preventDefault();
      if ($(this).attr("aria-disabled") !== "true") step(this.hasAttribute("shop-slider-next") ? 1 : -1);
    });
    $viewport.on("keydown.shopSlider", function (event) {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      if (event.key === "Home" || event.key === "End") moveTo(event.key === "Home" ? 0 : max);
      else step(event.key === "ArrowRight" ? 1 : -1);
    }).on("dragstart.shopSlider", event => event.preventDefault());

    function bindHover($items, selector, motion, property, restingValue, hoverValue) {
      $items.each(function () {
        const item = this, $arrow = $(item).find(selector);
        let hovered = false;
        function animate() {
          gsap.to($arrow, { [property]: hovered || item.contains(document.activeElement) ? hoverValue : restingValue,
            duration: reducedMotion.matches ? 0 : motion.duration, ease: motion.ease, overwrite: true });
        }
        $(item).on("mouseenter.shopSlider", () => { hovered = true; animate(); })
          .on("mouseleave.shopSlider", () => { hovered = false; animate(); })
          .on("focusin.shopSlider", animate)
          .on("focusout.shopSlider", event => { if (!item.contains(event.relatedTarget)) {
            gsap.to($arrow, { [property]: hovered ? hoverValue : restingValue,
              duration: reducedMotion.matches ? 0 : motion.duration, ease: motion.ease, overwrite: true });
          } });
      });
    }
    bindHover($buttons, "[shop-slider-control-arrow]", sliderMotion.arrowHover, "scale", 1, sliderMotion.arrowHover.scale);
    bindHover($cards, "[shop-slider-link-arrow]", sliderMotion.cardHover, "x", 0, sliderMotion.cardHover.arrowX);
    bindHover($mediaCards, "[shop-slider-image]", sliderMotion.cardBackground, "backgroundColor",
      sliderMotion.cardBackground.resting, sliderMotion.cardBackground.hover);
    bindHover($mediaCards, "[shop-slider-product]", sliderMotion.imageHover, "scale", 1, sliderMotion.imageHover.scale);

    const resize = window.ResizeObserver ? new ResizeObserver(measure) : null;
    if (resize) { resize.observe(viewport); resize.observe(track); }
    window.addEventListener("resize", measure);
    measure();
    cleanups.push(() => {
      if (resize) resize.disconnect();
      window.removeEventListener("resize", measure);
      $viewport.add($buttons).add($cards).off(".shopSlider");
      gsap.killTweensOf($track.add($hoverArrows).add($backgrounds).add($images));
      restoreStyles();
      restoreButtons();
    });
  });
  return () => cleanups.forEach(cleanup => cleanup());
}
function homeAnimation() {
  if (
    !$("[lander-wrap]").length ||
    !$("[layout-start]").length ||
    !$("[home-start]").length ||
    !window.gsap ||
    !window.ScrollTrigger
  ) {
    return null;
  }

  gsap.registerPlugin(ScrollTrigger);

  // MOBILE FRAMING — the same scrub sequence, with room for the opening logos.
  // All mobile measurements are rem; native Webflow styles consume these values.
  const homeMobile = {
    enabled: window.matchMedia("(max-width: 991px)").matches,
    viewport: { refreshDelaySeconds: 0.15 },
    introHeightRem: 62.625,
    logoTopRem: 40.625,
    logoGapRem: 5,
    secondTopRem: 26.375,
    thirdTopRem: 30.5,
    sceneBottomGapRem: 2,
    artworkWidth: 720,
    lineCenterRem: 21.875,
    minimumLineCenterRem: 8.25,
    artworkClearanceRem: 8.625,
    drops: {
      initialBlur: 26,
      starts: ["translate(122 -330) scale(1.5)", "translate(553 -150) scale(1.5)", "translate(984 -330) scale(1.5)"],
      fill: "#6421b9",
    },
    cards: { horizontalSpread: 1.12, verticalSpread: 0.6, scale: 0.85, radiusScale: 0.9, centerYRem: 8, offsetYRem: 0, riseYRem: -14,
      rotation: 33, skewX: -22.5, maxRadiusRem: 14, edgeAllowance: 0.15 },
    cardOpacity: { back: 0.08, front: 1, ease: "sine.inOut", fadeStart: 0, fadeEnd: 0.75 },
    text: { headingCharacters: 22, paragraphCharacters: 48 },
    tablet: {
      minWidth: 768,
      text: { headingCharacters: null, paragraphCharacters: 72 },
      cards: { centerYRem: 4, maxRadiusRem: 18 },
      centerIntro: true,
      logoBottomRem: 2,
    },
    gradient: {
      pool: { start: "secondScene.reveal", duration: 0.05, ease: "power1.in" },
      drop: { start: "drop.appear", duration: 0.055, ease: "power1.in" },
      line: { endLead: 0.01 },
    },
    dropWidthRem: 3.25,
  };
  const homeRoot = $("[lander-wrap]").first()[0];
  const safariDesktop = /Safari\//.test(navigator.userAgent) && /Apple/.test(navigator.vendor) &&
    !/Chrome|Chromium|CriOS|FxiOS|Edg|OPR|OPiOS|Android/.test(navigator.userAgent);
  const usePreblurredHome = !homeMobile.enabled && (safariDesktop || /Firefox\//.test(navigator.userAgent));
  const hadPreblurredClass = homeRoot.classList.contains("is-home-preblurred");
  homeRoot.classList.toggle("is-home-preblurred", usePreblurredHome);
  const homeScrollElement = $("[layout-start]")[0];
  const homeScreenElement = $("[layout-end]")[0];
  const homeAuthoredHeight = homeScrollElement.style.getPropertyValue("height");
  const homeAuthoredHeightPriority = homeScrollElement.style.getPropertyPriority("height");
  const restoreHomeScrollLayout = rememberAttributes($(homeScrollElement), ["style"]);
  // The CSS scene uses the stable large viewport, covering collapsed browser chrome.
  const homeViewportHeight = () => homeMobile.enabled
    ? homeScreenElement.offsetHeight : document.documentElement.clientHeight;
  const $homeCopy = $(homeRoot).find("[home-mobile-copy]");
  const restoreHomeCopy = rememberAttributes($homeCopy, ["text-ch"]);
  const restoreHomeViewport = rememberAttributes($(homeRoot), ["style"]);
  const $homeArtwork = $("[home-gradient-svg]");
  const restoreHomeArtwork = rememberAttributes($homeArtwork, ["viewBox", "preserveAspectRatio"]);
  const $homeDropFills = $("[home-gradient-drop] > use, [home-drop-base] > use").not("[home-drop-purple-base]");
  const restoreHomeDropFills = rememberAttributes($homeDropFills, ["fill"]);
  let homeIntroOffsetRem = 0;
  function measureHomeViewport() {
    if (!homeMobile.enabled) return;
    const tablet = window.innerWidth >= homeMobile.tablet.minWidth;
    const copy = tablet ? homeMobile.tablet.text : homeMobile.text;
    $homeCopy.each((_, element) => {
      const characters = element.getAttribute("home-mobile-copy") === "heading"
        ? copy.headingCharacters : copy.paragraphCharacters;
      if (characters === null) element.removeAttribute("text-ch");
      else element.setAttribute("text-ch", characters);
    });
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const screen = homeViewportHeight() / rem;
    const intro = homeRoot.querySelector("[home-start-up]:not([home-resting])");
    const logos = homeRoot.querySelector("[home-logo-up]");
    const logoHeight = (logos?.offsetHeight || 0) / rem;
    homeRoot.style.setProperty("--home-tablet-intro-offset", "0rem");
    if (intro) homeRoot.style.setProperty("--home-intro-content-height", `${intro.offsetHeight / rem}rem`);
    const introBottom = intro ? (intro.offsetTop + intro.offsetHeight) / rem : 0;
    homeIntroOffsetRem = tablet && homeMobile.tablet.centerIntro
      ? Math.max(0, Math.min((screen - (intro?.offsetHeight || 0) / rem) / 2 - (intro?.offsetTop || 0) / rem,
        screen - logoHeight - homeMobile.tablet.logoBottomRem - homeMobile.logoGapRem - introBottom))
      : 0;
    homeRoot.style.setProperty("--home-tablet-intro-offset", `${homeIntroOffsetRem}rem`);
    const logoTop = Math.max(tablet ? screen - logoHeight - homeMobile.tablet.logoBottomRem : homeMobile.logoTopRem,
      intro ? introBottom + homeIntroOffsetRem + homeMobile.logoGapRem : 0);
    const canvas = Math.max(screen, tablet ? screen : homeMobile.introHeightRem,
      logoTop + logoHeight);
    homeRoot.style.setProperty("--home-logo-top", `${logoTop}rem`);
    const sceneTops = {};
    [["second", homeMobile.secondTopRem], ["third", homeMobile.thirdTopRem]].forEach(([name, top]) => {
      const content = homeRoot.querySelector(`[home-${name}-up]`);
      homeRoot.style.setProperty(`--home-${name}-height`, `${(content?.offsetHeight || 0) / rem}rem`);
      const available = screen - (content?.offsetHeight || 0) / rem - homeMobile.sceneBottomGapRem;
      sceneTops[name] = Math.min(top, Math.max(6, available));
      homeRoot.style.setProperty(`--home-${name}-top`, `${sceneTops[name]}rem`);
    });
    const finalContent = homeScreenElement.querySelector(".home-end-content");
    homeRoot.style.setProperty("--home-final-content-height", `${(finalContent?.offsetHeight || 0) / rem}rem`);
    homeRoot.style.setProperty("--home-screen-height", `${screen}rem`);
    homeRoot.style.setProperty("--home-canvas-height", `${canvas}rem`);
    homeRoot.style.setProperty("--home-intro-overflow", `${canvas - screen}rem`);
    const scale = homeRoot.clientWidth / homeMobile.artworkWidth;
    const lineCenter = Math.max(homeMobile.minimumLineCenterRem,
      Math.min(homeMobile.lineCenterRem, sceneTops.third - homeMobile.artworkClearanceRem));
    const top = 330 - (lineCenter + canvas - screen) * rem / scale;
    $homeArtwork.attr({
      viewBox: `${720 - homeMobile.artworkWidth / 2} ${top} ${homeMobile.artworkWidth} ${canvas * rem / scale}`,
      preserveAspectRatio: "none",
    });
  }
  measureHomeViewport();
  if (homeMobile.enabled) $homeDropFills.attr("fill", homeMobile.drops.fill);

  // HOME SCROLL CONTROLS
  // 1 = the native section's authored scroll range; unused time at the end is removed.
  // A duration of 0.2 keeps 20% of that original distance as the finish gets shorter.
  // Each group has a start on the main timeline; its steps use local positions.
  // start: 0          starts at the beginning of the group.
  // start: "move"     starts with the step named move.
  // start: "move:end" starts after move, including its stagger.
  // start: "move:end+=0.02" adds a delay of 2% of the FULL scroll.
  // "<", ">", and ">+=0.02" also work relative to the previous step.
  // Across groups, use "group.step:end" or "group:end".
  const homeMotion = {
    // 01 — Cards, copy and logos rise together and clear as the second scene enters.
    firstScene: {
      start: 0,
      sphere: { start: 0, duration: 0.09, ease: "power1.in" },
      move: { start: 0, duration: 0.09, ease: "power1.in", y: "-20rem", scale: 0.9, stagger: 0 },
      fade: { start: "move", duration: 0.07, ease: "power1.in", stagger: 0 },
    },
    // 02 — Match the first scene's exit timing; no delayed cards or logos.
    cards: {
      start: "firstScene.move",
      move: { start: 0, duration: 0.09, ease: "power1.in", y: "-6rem" },
      fade: { start: "move", duration: 0.07, ease: "power1.in" },
    },
    logos: {
      start: "firstScene.move",
      move: { start: 0, duration: 0.09, ease: "power1.in", y: "-10rem" },
      fade: { start: "move", duration: 0.07, ease: "power1.in" },
    },
    // 03 — Second scene: enter → hold → leave.
    secondScene: {
      start: "firstScene.fade:end",
      enter: { start: 0, duration: 0.065, ease: "power1.in", fromY: "10rem", fromScale: 0.9, scale: 1 },
      reveal: { start: "enter", duration: 0.05, ease: "power1.in" },
      leave: { start: "enter:end+=0.015", duration: 0.05, ease: "power1.in", y: "-20rem", scale: 0.9 },
      hide: { start: "leave", duration: 0.04, ease: "power1.in" },
    },
    // 04 — Third scene enters and holds naturally until the screen opens.
    thirdScene: {
      start: "secondScene.hide:end",
      enter: { start: 0, duration: 0.05, ease: "power1.in", fromY: "10rem", fromScale: 0.9, scale: 1 },
      reveal: { start: "enter", duration: 0.04, ease: "power1.in" },
    },
    // 05 — Bottom gradient → ring → rotation → upward merge.
    gradientDots: {
      start: 0.02,
      form: { start: 0, duration: 0.16, ease: "power1.in" },
      spin: { start: "form:end", duration: 0.035, ease: "none", angle: Math.PI / 2 },
      shrink: { start: "spin", duration: 0.02, ease: "power1.in", scale: 0.82 },
      rise: { start: "spin:end", duration: 0.04, ease: "power1.in", y: -620 },
      merge: { start: "rise", duration: 0.04, ease: "power1.in" },
      fade: { start: "merge+=0.018", duration: 0.045, ease: "power1.in" },
    },
    // 06 — Centre drop appears, forms, lands, then resizes in place.
    drop: {
      start: "gradientDots.fade",
      appear: { start: 0, duration: 0.026, ease: "power1.in" },
      merge: { start: 0, duration: 0.075, ease: "power1.in" },
      soften: { start: "merge", duration: 0.075, ease: "power1.in", blur: 22 },
      land: { start: "merge", duration: 0.075, ease: "power1.in", y: 150 },
      resize: { start: "land:end+=0.0075", duration: 0.034, ease: "power1.in", widthEm: 6.5 },
    },
    // 07 — Landing ripple: expand and fade, entirely controlled by scroll.
    landingRipple: {
      start: "drop.land:end",
      expand: { start: 0, duration: 0.12, ease: "power1.in", stagger: 0.014, scale: 1 },
      reveal: { start: "expand", duration: 0.006, ease: "power1.in", stagger: 0.014, opacity: 0.42 },
      fade: { start: "reveal+=0.006", duration: 0.114, ease: "power1.in", stagger: 0.014 },
    },
    // 08 — Line draws to the landed drop.
    line: {
      start: "drop.land:end",
      draw: { start: 0, duration: 0.12, ease: "power1.in" },
    },
    // 09 — Masked colours fill the resized drop and its blur sharpens.
    dropColours: {
      start: "drop.resize:end",
      base: { start: 0, duration: 0.055, ease: "power1.in" },
      move: { start: "base", duration: 0.055, ease: "power1.in", stagger: 0.004 },
      reveal: { start: "base", duration: 0.055, ease: "power1.in", stagger: 0.004 },
      sharpen: { start: "base+=0.008", duration: 0.055, ease: "power1.in", blur: 6 },
    },
    // 10 — Line contact → desktop clip / mobile fade → drop and brackets settle → content.
    finish: {
      start: "line:end",
      clip: { start: 0, duration: 0.171, ease: "power1.in" },
      navBackdrop: { prepareBefore: 0.015 },
      blur: { start: "clip", duration: 0.171, ease: "power1.in", from: "blur(0rem)", to: "blur(1.5rem)" },
      textLeave: { start: "clip", duration: 0.171, ease: "power1.in", scale: 0.9 },
      starGrow: { start: "clip", duration: 0.038, ease: "power1.in", scale: 2.5 },
      starRotate: { start: "starGrow", duration: 0.171, ease: "none", rotation: 130.35 },
      starSettle: { start: "starGrow:end+=0.0665", duration: 0.038, ease: "power1.in", scale: 2.15 },
      drop: { start: "clip+=0.038", duration: 0.1425, ease: "power1.in", fromScale: 2, scale: 1 },
      leftBracket: { start: "clip", clipProgress: 0.8, duration: 0.04275, ease: "power1.in" },
      rightBracket: { start: "leftBracket", duration: 0.04275, ease: "power1.in" },
      layerFade: { start: "leftBracket", duration: 0.0285, ease: "power1.in" },
      content: { start: "leftBracket", duration: 0.038, ease: "power1.in" },
    },
  };
  if (homeMobile.enabled) {
    // Spread the mobile finale over 65–100% of the existing 0.6085 scroll clock.
    const finish = homeMotion.finish;
    finish.start = 0.3955;
    Object.assign(finish.clip, { duration: 0.213, ease: "none" });
    Object.assign(finish.textLeave, { duration: 0.07 });
    const handoff = finish.textLeave.duration * 0.7;
    finish.lineArrival = handoff + 0.04;
    homeMotion.line.start = homeMobile.gradient.drop.start;
    homeMotion.line.draw.ease = "none";
    Object.assign(finish.drop, { start: `textLeave+=${handoff}`, duration: 0.105 });
    Object.assign(finish.leftBracket, { clipProgress: 0.38, duration: 0.07 });
    Object.assign(finish.rightBracket, { start: "leftBracket+=0.02", duration: 0.07 });
    Object.assign(finish.layerFade, { start: "clip", duration: finish.lineArrival, ease: "none" });
    Object.assign(finish.content, { start: `textLeave+=${handoff}`, duration: finish.clip.duration - handoff, ease: "power1.out" });
  }
  // FINAL RIPPLE — triggered by scroll, but durations/staggers here are seconds.
  const homeEndRipple = {
    start: "finish.layerFade:end",
    expand: { start: 0, duration: 1.2, ease: "power1.in", stagger: 0.08, fromScale: 0.08, scale: 1 },
    reveal: {
      start: "expand", duration: 0.35, ease: "power1.in", stagger: 0.08,
      opacity: { outer: 0.4, middle: 0.4, inner: 0.6 },
    },
  };

  // The embedded nav clips with the hero, but stays crisp during the content blur.
  const $homeStartContent = $("[home-start]").children().not("script, style")
    .filter((_, element) => !$(element).find("[nav-block]").length);
  const $homeEnd = $("[layout-end]").first();
  const restoreHomeEndLayout = rememberAttributes($homeEnd, ["style"]);
  const $homeEndContent = $("[layout-end]")
    .children()
    .not("[home-end-brackets]")
    .add($("[layout-end] [home-end-brackets-svg]"));

  if ("scrollRestoration" in window.history) {
    window.history.scrollRestoration = "manual";
  }

  ScrollTrigger.clearScrollMemory();
  window.scrollTo(0, 0);

  if (window.lenis) {
    window.lenis.scrollTo(0, {
      immediate: true,
      force: true,
    });

    window.lenis.stop();
  }

  let homeLoadScrollLocked = Boolean(window.lenis);

  const $homeLogos = $("[home-logo-up]");
  // PAGE ENTRANCE — seconds, independent of the scroll controls above.
  const homeEntrance = {
    scale: { start: 0, duration: 1.2, ease: "power2.out", from: 0.9, to: 1 },
    move: { start: 0, duration: 1.2, ease: "power2.out", stagger: { amount: 0.6, from: "end" } },
    fade: { start: 0, duration: 0.6, ease: "power1.out", stagger: { amount: 0.6, from: "end" } },
    logosMove: { start: 0, fromY: "10rem", duration: 1.2, ease: "power2.out", stagger: 0 },
    logosFade: { start: 0, duration: 0.6, ease: "power1.out", stagger: 0 },
  };

  gsap.set(
    $(
      "[home-resting], [home-start-up], [home-second-up], [home-third-up], [home-logo-up]"
    ),
    {
      y: "10rem",
      autoAlpha: 0, // Invisible scenes must not cover the visible scene's buttons.
      willChange: "transform, opacity",
    }
  );

  gsap.set($homeLogos, { y: homeEntrance.logosMove.fromY });
  gsap.set($("[home-start-up]").not("[home-resting]"), { scale: homeEntrance.scale.from });

  // CARD BACKGROUND — seconds for idle/drag; framing uses firstScene.sphere above.
  const homeCardMotion = {
    idle: { cycleSeconds: 48, axisDegrees: 45, scrollSpeedMultiplier: 3 },
    drag: { duration: 0.6, ease: "power2.out", degreesPerPixel: 0.25 },
    layout: { horizontalSpread: 1.12, verticalSpread: 0.6 },
    framing: { scale: 0.78, radiusScale: 0.9, offsetYRem: 2, riseYRem: -18 },
    opacity: { back: 0.08, front: 1, ease: "power1.inOut", fadeStart: 0, fadeEnd: 1 },
  };
  if (homeMobile.enabled) {
    Object.assign(homeCardMotion.layout, homeMobile.cards);
    Object.assign(homeCardMotion.framing, homeMobile.cards);
    Object.assign(homeCardMotion.opacity, homeMobile.cardOpacity);
  }
  const cardOpacityEase = gsap.parseEase(homeCardMotion.opacity.ease);
  const $homeResting = $("[home-resting]");
  const $homeRestingDragSurface = $("[home-start]");
  const homeRestingView = { progress: 0 };
  const homeRestingLayoutOffset = { x: 0, y: 0 };
  let homeRestingRem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const homeRestingRadiusScale = homeCardMotion.framing.radiusScale;
  const homeRestingMatrix = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const homeRestingMatrixTemp = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  const homeRestingRotationMatrix = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  const homeRestingSmooth = { x: 0, y: 0 };
  let homeRestingPreviousX = 0;
  let homeRestingPreviousY = 0;
  let homeRestingSphere = [];

  function buildHomeRestingSphere() {
    homeRestingRem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const mobileCards = homeMobile.enabled && window.innerWidth >= homeMobile.tablet.minWidth
      ? { ...homeMobile.cards, ...homeMobile.tablet.cards } : homeMobile.cards;
    const restingItems = $homeResting.toArray().map((element, index) => {
      const card = $(element).find("[perspective-card]")[0];
      if (!card) return null;

      const isFront = $(element).closest("[perspective-opacity-1]").length;
      const isBack = $(element).closest("[perspective-opacity-3]").length;

      const transformX = parseFloat(gsap.getProperty(element, "x", "px")) || 0;
      const transformY = parseFloat(gsap.getProperty(element, "y", "px")) || 0;
      const bounds = element.getBoundingClientRect();

      gsap.set(card, {
        force3D: true,
        transformOrigin: "center center",
        ...(homeMobile.enabled ? { rotation: mobileCards.rotation, skewX: mobileCards.skewX } : {}),
      });
      // Keep overlap order stable; opacity conveys depth without visible layer swaps.
      gsap.set(element, { zIndex: 100 + Math.round((isFront ? 1 : isBack ? -1 : 0) * 30) + index });

      return {
        element,
        card,
        setX: gsap.quickSetter(card, "x", "px"),
        setY: gsap.quickSetter(card, "y", "px"),
        // quickSetter needs explicit axes; "scale" is a multi-property alias.
        setScaleX: gsap.quickSetter(card, "scaleX"),
        setScaleY: gsap.quickSetter(card, "scaleY"),
        setOpacity: gsap.quickSetter(card, "opacity"),
        x: bounds.left - transformX + bounds.width / 2,
        y: bounds.top - transformY + bounds.height / 2,
        depth: isFront ? 1 : isBack ? -1 : index % 2 === 0 ? 0.35 : -0.35,
      };
    }).filter(Boolean);

    if (!restingItems.length) return;

    const centerX =
      restingItems.reduce((total, item) => total + item.x, 0) /
      restingItems.length;
    const centerY =
      restingItems.reduce((total, item) => total + item.y, 0) /
      restingItems.length;
    const radius = Math.max(
      1,
      ...restingItems.map((item) =>
        Math.hypot(item.x - centerX, item.y - centerY)
      )
    );

    // Spread left and lift the lower rows, anchored to the authored top/right.
    // These are layout offsets, independent of scroll and the rotating matrix.
    const right = Math.max(...restingItems.map((item) => item.x - centerX)) * homeRestingRadiusScale;
    const top = Math.min(...restingItems.map((item) => item.y - centerY)) * homeRestingRadiusScale;
    homeRestingLayoutOffset.x = right * (1 - homeCardMotion.layout.horizontalSpread);
    homeRestingLayoutOffset.y = top * (1 - homeCardMotion.layout.verticalSpread);
    if (homeMobile.enabled) {
      const homeBounds = $homeRestingDragSurface[0].getBoundingClientRect();
      homeRestingLayoutOffset.x = homeBounds.left + homeBounds.width / 2 - centerX;
      homeRestingLayoutOffset.y = homeBounds.top + (mobileCards.centerYRem + homeIntroOffsetRem) * homeRestingRem - centerY;
    }

    // Fit the desktop orbit pattern inside the mobile artwork area at every angle.
    const orbitFit = homeMobile.enabled ? Math.min(1,
      Math.max(homeRestingRem, Math.min(mobileCards.maxRadiusRem * homeRestingRem,
        homeRoot.clientWidth / 2 - Math.max(...restingItems.map(({ card }) => card.offsetWidth)) * mobileCards.edgeAllowance)) /
      (radius * homeRestingRadiusScale * homeCardMotion.layout.horizontalSpread)) : 1;
    homeRestingSphere = restingItems.map((item) => {
      const screenX = item.x - centerX;
      const screenY = item.y - centerY;
      const z =
        Math.sqrt(
          Math.max(
            radius * radius - screenX * screenX - screenY * screenY,
            0
          )
        ) *
        item.depth;

      return {
        ...item,
        x: screenX * orbitFit,
        y: -screenY * orbitFit,
        screenX,
        screenY,
        z: z * orbitFit,
        radius: radius * orbitFit,
      };
    });
  }

  function premultiplyHomeRestingMatrix(left) {
    for (let row = 0; row < 3; row += 1) {
      const a = left[row * 3];
      const b = left[row * 3 + 1];
      const c = left[row * 3 + 2];

      for (let column = 0; column < 3; column += 1) {
        homeRestingMatrixTemp[row * 3 + column] =
          a * homeRestingMatrix[column] +
          b * homeRestingMatrix[3 + column] +
          c * homeRestingMatrix[6 + column];
      }
    }

    for (let index = 0; index < 9; index += 1) {
      homeRestingMatrix[index] = homeRestingMatrixTemp[index];
    }
  }

  function renderHomeRestingSphere() {
    const viewScale = gsap.utils.interpolate(
      1,
      homeCardMotion.framing.scale,
      homeRestingView.progress
    );
    const viewY = homeCardMotion.framing.riseYRem * homeRestingRem * homeRestingView.progress;

    homeRestingSphere.forEach((item) => {
      const x =
        homeRestingMatrix[0] * item.x +
        homeRestingMatrix[1] * item.y +
        homeRestingMatrix[2] * item.z;
      const y =
        homeRestingMatrix[3] * item.x +
        homeRestingMatrix[4] * item.y +
        homeRestingMatrix[5] * item.z;
      const depth =
        homeRestingMatrix[6] * item.x +
        homeRestingMatrix[7] * item.y +
        homeRestingMatrix[8] * item.z;
      // Depth changes opacity and position, never the tile or label size.
      const scale = viewScale;
      // Every card uses the same continuous depth curve: no front/middle/back states.
      // Cards crossing at the same depth now have the same opacity.
      const normalizedDepth = (depth / item.radius + 1) / 2;
      const depthProgress = gsap.utils.clamp(0, 1,
        (normalizedDepth - homeCardMotion.opacity.fadeStart) /
        (homeCardMotion.opacity.fadeEnd - homeCardMotion.opacity.fadeStart));
      const opacity = gsap.utils.interpolate(homeCardMotion.opacity.back,
        homeCardMotion.opacity.front, cardOpacityEase(depthProgress));

      // Reuse setters: per-frame gsap.set() tweens accumulate in matchMedia.
      item.setX(
        x * homeRestingRadiusScale * homeCardMotion.layout.horizontalSpread +
          homeRestingLayoutOffset.x - item.screenX
      );
      item.setY(
        -y * homeRestingRadiusScale * homeCardMotion.layout.verticalSpread +
          homeRestingLayoutOffset.y + homeCardMotion.framing.offsetYRem * homeRestingRem +
          viewY - item.screenY
      );
      item.setScaleX(scale);
      item.setScaleY(scale);
      item.setOpacity(opacity);
    });
  }

  function updateHomeRestingSphere() {
    const rotationY =
      ((homeRestingSmooth.y - homeRestingPreviousY) * Math.PI) / 180;
    const rotationX =
      ((homeRestingSmooth.x - homeRestingPreviousX) * Math.PI) / 180;

    homeRestingPreviousY = homeRestingSmooth.y;
    homeRestingPreviousX = homeRestingSmooth.x;

    rotateHomeRestingMatrix(rotationX, rotationY);
    renderHomeRestingSphere();
  }

  function rotateHomeRestingMatrix(rotationX, rotationY) {
    if (rotationX !== 0 || rotationY !== 0) {
      const cosY = Math.cos(rotationY);
      const sinY = Math.sin(rotationY);
      const cosX = Math.cos(rotationX);
      const sinX = Math.sin(rotationX);

      homeRestingRotationMatrix[0] = cosY;
      homeRestingRotationMatrix[1] = 0;
      homeRestingRotationMatrix[2] = sinY;
      homeRestingRotationMatrix[3] = sinX * sinY;
      homeRestingRotationMatrix[4] = cosX;
      homeRestingRotationMatrix[5] = -sinX * cosY;
      homeRestingRotationMatrix[6] = -cosX * sinY;
      homeRestingRotationMatrix[7] = sinX;
      homeRestingRotationMatrix[8] = cosX * cosY;

      premultiplyHomeRestingMatrix(homeRestingRotationMatrix);
    }
  }

  const homeRestingQuickY = gsap.quickTo(homeRestingSmooth, "y", {
    duration: homeCardMotion.drag.duration,
    ease: homeCardMotion.drag.ease,
    onUpdate: updateHomeRestingSphere,
  });
  const homeRestingQuickX = gsap.quickTo(homeRestingSmooth, "x", {
    duration: homeCardMotion.drag.duration,
    ease: homeCardMotion.drag.ease,
    onUpdate: updateHomeRestingSphere,
  });

  gsap.set(
    $("[perspective-opacity-1], [perspective-opacity-2], [perspective-opacity-3]"),
    {
      opacity: 1,
      zIndex: "auto",
    }
  );

  buildHomeRestingSphere();
  renderHomeRestingSphere();

  // GRADIENT AND CLIP GEOMETRY — artwork measurements, separate from timing.
  // Align the end mark to the opening drop/line; negative values lift it slightly.
  const homeAlignment = { endDropOffsetRem: -0.75 };
  const $gradientPieces = $("[home-gradient-piece]");
  const gradientOrbit = { angle: 0, merge: 0 };
  const homeClip = { progress: 0 };
  function finalGradientDropTransform() {
    const svg = $("[home-gradient-svg]")[0];
    const matrix = svg && svg.getScreenCTM();
    const screenScale = matrix && Math.hypot(matrix.a, matrix.b);
    if (!screenScale) return "translate(640 59) scale(0.72)";

    const em = parseFloat(getComputedStyle(svg).fontSize);
    const width = homeMobile.enabled
      ? homeMobile.dropWidthRem * parseFloat(getComputedStyle(document.documentElement).fontSize)
      : homeMotion.drop.resize.widthEm * em;
    const scale = width / (223 * screenScale);
    // Scale the 223 x 315 artwork around the existing line-contact point.
    const x = 720 - 111.1 * scale;
    const y = 180 - 168.0556 * scale;
    return `translate(${x} ${y}) scale(${scale})`;
  }

  const gradientRingPoints = [
    [720, -104, 160], [1088, 48, 145], [1240, 416, 155], [1088, 784, 140],
    [720, 936, 165], [352, 784, 145], [200, 416, 155], [352, 48, 140],
  ];
  let homeClipBounds, lastHomeClipProgress = -1;

  function measureHomeClip() {
    lastHomeClipProgress = -1;
    const home = $("[home-start]")[0];
    const line = $("[home-gradient-line]")[0];
    const homeRect = home.getBoundingClientRect();
    const lineRect = line.getBoundingClientRect();
    homeClipBounds = {
      width: home.offsetWidth,
      height: home.offsetHeight,
      centerY: lineRect.top + lineRect.height / 2 - homeRect.top,
    };
    const marker = $homeEnd.find("[home-end-brackets]")[0];
    if (homeMobile.enabled && marker) {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const introOverflow = Math.max(0, home.offsetHeight - homeViewportHeight());
      // Align only the mark; keep the independently fitted final text and button in place.
      const top = homeClipBounds.centerY - introOverflow - marker.offsetHeight / 2;
      homeRoot.style.setProperty("--home-final-mark-top", `${top / rem}rem`);
    }
    if (!homeMobile.enabled && marker && $homeEnd.length) {
      const endRect = $homeEnd[0].getBoundingClientRect(), markerRect = marker.getBoundingClientRect();
      const currentPadding = parseFloat(getComputedStyle($homeEnd[0]).paddingTop) || 0;
      const em = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const introOverflow = homeMobile.enabled
        ? home.offsetHeight - homeViewportHeight() : 0;
      const desiredCenter = homeClipBounds.centerY - introOverflow + homeAlignment.endDropOffsetRem * em;
      const shift = desiredCenter - (markerRect.top + markerRect.height / 2 - endRect.top);
      $homeEnd.css("padding-top", Math.max(0, currentPadding + shift));
    }
    if (homeMobile.enabled) {
      // The landing ring sits under the drop, using the SVG's actual screen scale.
      const svg = $homeArtwork[0];
      const point = svg.createSVGPoint();
      point.x = 720;
      point.y = 59 + 315 * 0.72 + homeMotion.drop.land.y;
      const landing = point.matrixTransform(svg.getScreenCTM());
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      homeRoot.style.setProperty("--home-ripple-y", `${(landing.y - homeRect.top) / rem}rem`);
    }
  }
  measureHomeClip();

  function homeClipPath(progress) {
    if (progress >= 1) return "inset(0 100% 0 0)";
    const { width, height, centerY } = homeClipBounds;
    const centerX = width * 0.5;
    const half = Math.max(width, height);
    const left = centerX - half;
    const right = centerX + half;
    const top = centerY - half;
    const bottom = centerY + half;
    const point = (x, y) => `${x}px ${y}px`;
    const center = point(centerX, centerY);
    const angle = Math.PI * Math.min(Math.max(progress, 0), 1);

    const rayPoint = (rayAngle) => {
      const x = Math.cos(rayAngle);
      const y = Math.sin(rayAngle);
      const distance = half / Math.max(Math.abs(x), Math.abs(y));

      return point(centerX + x * distance, centerY + y * distance);
    };

    const upper = rayPoint(-angle);
    const lower = rayPoint(angle);
    const topLeft = point(left, top);
    const topRight = point(right, top);
    const bottomLeft = point(left, bottom);
    const bottomRight = point(right, bottom);
    let path;

    if (progress <= 0.25) {
      path = [
        center,
        upper,
        topRight,
        topLeft,
        bottomLeft,
        bottomRight,
        lower,
        center,
      ];
    } else if (progress <= 0.75) {
      path = [
        center,
        upper,
        upper,
        topLeft,
        bottomLeft,
        lower,
        lower,
        center,
      ];
    } else {
      path = [
        center,
        upper,
        upper,
        upper,
        lower,
        lower,
        lower,
        center,
      ];
    }

    return `polygon(${path.join(", ")})`;
  }

  let lastGradientAngle, lastGradientMerge;
  function moveGradientDots() {
    if (lastGradientAngle === gradientOrbit.angle && lastGradientMerge === gradientOrbit.merge) return;
    lastGradientAngle = gradientOrbit.angle;
    lastGradientMerge = gradientOrbit.merge;
    const cos = Math.cos(gradientOrbit.angle);
    const sin = Math.sin(gradientOrbit.angle);
    $gradientPieces.each(function (index) {
      const [startX, startY] = gradientRingPoints[index];
      const x = 720 + (startX - 720) * cos - (startY - 416) * sin;
      const y = 416 + (startX - 720) * sin + (startY - 416) * cos;
      $(this).attr({
        cx: gsap.utils.interpolate(x, 720, gradientOrbit.merge),
        cy: gsap.utils.interpolate(y, 800, gradientOrbit.merge),
      });
    });
  }

  // INITIAL STATES — authored artwork and the same resting appearance.
  gsap.set($("[home-gradient-orbit]"), {
    x: 0,
    y: 0,
    scale: 1,
    svgOrigin: "720 416",
  });

  gsap.set($("[home-gradient-drops]"), {
    y: 0,
  });

  gsap.set($("[home-gradient-piece]"), {
    attr: {
      cx: 720,
      cy: 900,
      rx: 900,
      ry: 225,
    },
    opacity: 0,
  });

  gsap.set($('[home-gradient-piece="1"]'), {
    opacity: 0.85,
  });

  gsap.set($("[home-gradient-drop]"), {
    opacity: 0,
  });

  const initialDropTransforms = homeMobile.enabled ? homeMobile.drops.starts
    : ["translate(167 7) scale(1.1)", "translate(598 7) scale(1.1)", "translate(1029 7) scale(1.1)"];
  gsap.set($("[home-gradient-drop]"), {
    attr: { transform: index => initialDropTransforms[index] },
  });

  gsap.set($("[home-gradient-drop-blur], [home-final-drop-blur]"), {
    attr: { stdDeviation: homeMobile.enabled ? homeMobile.drops.initialBlur : 52 },
  });

  gsap.set($("[home-drop-purple-base], [home-drop-colors]"), {
    opacity: 0,
  });

  gsap.set($("[home-drop-circle]"), {
    x: -40,
  });

  gsap.set($('[home-drop-circle="yellow"]'), {
    opacity: 0.12,
  });

  gsap.set($('[home-drop-circle="white"]'), {
    opacity: 0.08,
  });

  gsap.set($('[home-drop-circle="blue"]'), {
    opacity: 0,
  });

  gsap.set($('[home-drop-circle="purple"]'), {
    opacity: 1,
  });

  gsap.set($("[home-drop-star]"), {
    x: -20,
    y: -20,
    opacity: 0,
    scale: 0.15,
    rotation: -35,
    transformOrigin: "center center",
  });

  gsap.set($("[home-gradient-line]"), {
    attr: {
      "stroke-dasharray": 1560,
      "stroke-dashoffset": 1560,
    },
    opacity: 0,
  });

  gsap.set($("[home-start]"), {
    clipPath: "none",
    willChange: homeMobile.enabled ? "opacity" : "clip-path",
  });

  gsap.set($("[ripple-ring]"), {
    scale: 0.08,
    autoAlpha: 0,
    transformOrigin: "center",
  });

  gsap.set($("[home-end-target-svg]"), {
    scale: homeMotion.finish.drop.fromScale,
    opacity: 1,
    transformOrigin: "center center",
  });

  gsap.set($("[home-end-brackets-svg]"), {
    overflow: "hidden",
  });

  gsap.set($("[home-end-bracket-left]"), {
    x: -72,
  });

  gsap.set($("[home-end-bracket-right]"), {
    x: 72,
  });

  gsap.set($homeEndContent, {
    opacity: 0,
    willChange: "opacity",
    zIndex: 2,
  });

  gsap.set($("[home-end-ripple]"), {
    scale: homeEndRipple.expand.fromScale,
    autoAlpha: 0,
    transformOrigin: "center",
  });

  // IDLE ROTATION AND DRAG — never used to play a scroll sequence.
  let homeRestingIsDragging = false;
  let homeRestingPointerId = null;
  let homeRestingLastPointerX = 0;
  let homeRestingLastPointerY = 0;
  let homeRestingInputX = 0;
  let homeRestingInputY = 0;
  let homeRestingUserSelect = "";
  let homeRestingIsActive = false;
  let homeRestingIsInView = true;
  let homeRestingIsDestroyed = false;
  let homeRestingObserver = null;

  function rotateHomeRestingSphere(time, deltaTime) {
    if (!homeRestingIsActive || document.hidden || homeRestingIsDragging) return;

    const speed = gsap.utils.interpolate(1, homeCardMotion.idle.scrollSpeedMultiplier, homeRestingView.progress);
    const rotation = (Math.min(deltaTime, 32) / 1000) * (360 / homeCardMotion.idle.cycleSeconds) * speed * Math.PI / 180;
    const direction = (homeCardMotion.idle.axisDegrees * Math.PI) / 180;

    // Advance directly every frame. Drag tweens smooth only pointer input, so
    // repeatedly restarting them cannot damp or delay the background rotation.
    rotateHomeRestingMatrix(Math.sin(direction) * rotation, Math.cos(direction) * rotation);
    renderHomeRestingSphere();
  }

  function syncHomeRestingActivity() {
    if (homeRestingIsDestroyed) return;

    // Follow the editable fade endpoint rather than a hard-coded percentage.
    const shouldRun =
      homeRestingSphere.length > 0 &&
      !document.hidden &&
      homeRestingIsInView &&
      homeTimeline.time() < homeTimeline.labels["cards.fade:end"];

    if (shouldRun === homeRestingIsActive) return;
    homeRestingIsActive = shouldRun;

    if (shouldRun) {
      gsap.ticker.add(rotateHomeRestingSphere);
    } else {
      gsap.ticker.remove(rotateHomeRestingSphere);
      homeRestingQuickX.tween.pause();
      homeRestingQuickY.tween.pause();
      endHomeRestingDrag();
    }
  }

  function canDragHomeResting() {
    return (
      homeRestingIsActive &&
      homeLoadTimeline.progress() >= 0.999 &&
      homeScrollTrigger.progress <= 0.002
    );
  }

  function startHomeRestingDrag(event) {
    if (
      event.button !== 0 ||
      event.pointerType === "touch" ||
      $(event.target).closest("a, button, input, textarea, select").length ||
      !canDragHomeResting()
    ) {
      return;
    }

    homeRestingIsDragging = true;
    homeRestingPointerId = event.pointerId;
    homeRestingLastPointerX = event.clientX;
    homeRestingLastPointerY = event.clientY;

    homeRestingUserSelect = document.body.style.userSelect;
    document.body.style.userSelect = "none";
    $homeRestingDragSurface.css("cursor", "grabbing");
    event.preventDefault();
  }

  function moveHomeRestingDrag(event) {
    if (
      !homeRestingIsDragging ||
      event.pointerId !== homeRestingPointerId
    ) {
      return;
    }

    const deltaX = event.clientX - homeRestingLastPointerX;
    const deltaY = event.clientY - homeRestingLastPointerY;

    homeRestingLastPointerX = event.clientX;
    homeRestingLastPointerY = event.clientY;
    homeRestingInputX += deltaX * homeCardMotion.drag.degreesPerPixel;
    homeRestingInputY += deltaY * homeCardMotion.drag.degreesPerPixel;
    homeRestingQuickY(homeRestingInputX);
    homeRestingQuickX(homeRestingInputY);
    event.preventDefault();
  }

  function endHomeRestingDrag() {
    if (!homeRestingIsDragging) return;

    homeRestingIsDragging = false;
    homeRestingPointerId = null;
    document.body.style.userSelect = homeRestingUserSelect;
    $homeRestingDragSurface.css("cursor", "grab");
  }

  // PAGE ENTRANCE — the only non-scroll timeline in this sequence.
  const homeLoadTimeline = gsap.timeline({
    onComplete: () => {
      if (!homeLoadScrollLocked || !window.lenis) return;
      window.lenis.start();
      homeLoadScrollLocked = false;
    },
  });
  homeLoadTimeline
    .to($("[home-start-up]").not("[home-resting]"), { scale: homeEntrance.scale.to, duration: homeEntrance.scale.duration, ease: homeEntrance.scale.ease }, homeEntrance.scale.start)
    .to($("[home-start-up]"), { y: 0, duration: homeEntrance.move.duration, ease: homeEntrance.move.ease, stagger: homeEntrance.move.stagger }, homeEntrance.move.start)
    .to($("[home-start-up]"), { autoAlpha: 1, duration: homeEntrance.fade.duration, ease: homeEntrance.fade.ease, stagger: homeEntrance.fade.stagger }, homeEntrance.fade.start)
    .to($homeLogos, { y: 0, duration: homeEntrance.logosMove.duration, ease: homeEntrance.logosMove.ease, stagger: homeEntrance.logosMove.stagger }, homeEntrance.logosMove.start)
    .to($homeLogos, { autoAlpha: 1, duration: homeEntrance.logosFade.duration, ease: homeEntrance.logosFade.ease, stagger: homeEntrance.logosFade.stagger }, homeEntrance.logosFade.start);

  let $mobileGradientStates = $();
  if (homeMobile.enabled) {
    $mobileGradientStates = $('<div class="home-mobile-gradient-states" aria-hidden="true"><div class="home-mobile-gradient-intro"></div><div class="home-mobile-gradient-pool"></div></div>')
      .insertBefore($homeArtwork);
    gsap.set($gradientPieces, { opacity: 0 });
    gsap.set('[home-gradient-drop="2"]', { attr: { transform: finalGradientDropTransform } });
    gsap.set('[home-gradient-drops]', { y: homeMotion.drop.land.y });
    gsap.set('[home-final-drop-blur]', { attr: { stdDeviation: homeMotion.dropColours.sharpen.blur } });
    gsap.set('[home-drop-purple-base], [home-drop-colors]', { opacity: 1 });
    gsap.set('[home-drop-circle]', { x: 0, opacity: 1 });
    gsap.set('[home-end-target-svg]', { scale: 1, autoAlpha: 0 });
  }

  // BUILD THE SCRUB SEQUENCE — timing stays in homeMotion above.
  const homeTimeline = gsap.timeline({ paused: true, id: "home-sequence" });

  function addHomeStep(group, name, targets, from, to, timing) {
    // Keep the shared timing labels, but do not animate mobile gradient geometry.
    if (homeMobile.enabled) {
      const groupName = group.vars.id;
      const staticGradient = ["home-gradientDots", "home-drop", "home-dropColours", "home-landingRipple"].includes(groupName);
      const staticStar = groupName === "home-finish" && (name.startsWith("star") || name === "blur");
      const staticRipple = groupName === "home-end-ripple" && name === "expand";
      if (staticGradient || staticStar || staticRipple) { targets = {}; from = {}; to = {}; }
      if (groupName === "home-finish" && name === "drop") { from = { autoAlpha: 0 }; to = { autoAlpha: 1 }; }
    }
    if (!targets || (typeof targets.length === "number" && !targets.length)) {
      // Keep the timing labels even when an optional piece of artwork is absent.
      targets = {};
      from = {};
      to = {};
    }
    group.fromTo(targets, from, {
      ...to,
      duration: timing.duration,
      ease: timing.ease,
      stagger: timing.stagger || 0,
      immediateRender: false,
    }, timing.start);
    const step = group.recent();
    group.addLabel(name, step.startTime());
    group.addLabel(`${name}:end`, step.endTime());
    return step;
  }

  function addHomeGroup(name, build) {
    const group = gsap.timeline({ id: `home-${name}` });
    build(group, homeMotion[name]);
    homeTimeline.add(group, homeMotion[name].start);
    homeTimeline.addLabel(name, group.startTime());
    homeTimeline.addLabel(`${name}:end`, group.endTime());
    Object.entries(group.labels).forEach(([label, time]) => {
      homeTimeline.addLabel(`${name}.${label}`, group.startTime() + time);
    });
    return group;
  }

  // 01 — First scene and sphere framing.
  addHomeGroup("firstScene", (group, motion) => {
    addHomeStep(group, "sphere", homeRestingView, { progress: 0 },
      { progress: 1, onUpdate: renderHomeRestingSphere }, motion.sphere);
    const $content = $("[home-start-up]").not("[home-resting]");
    addHomeStep(group, "move", $content, { y: 0, scale: 1 }, { y: motion.move.y, scale: motion.move.scale }, motion.move);
    addHomeStep(group, "fade", $content, { autoAlpha: 1 }, { autoAlpha: 0 }, motion.fade);
  });

  // 02 — Cards and logos leave in their own groups.
  addHomeGroup("cards", (group, motion) => {
    addHomeStep(group, "move", $homeResting, { y: 0 }, { y: motion.move.y }, motion.move);
    addHomeStep(group, "fade", $homeResting, { autoAlpha: 1 }, { autoAlpha: 0 }, motion.fade);
  });
  addHomeGroup("logos", (group, motion) => {
    addHomeStep(group, "move", $homeLogos, { y: 0 }, { y: motion.move.y }, motion.move);
    addHomeStep(group, "fade", $homeLogos, { autoAlpha: 1 }, { autoAlpha: 0 }, motion.fade);
  });

  // 03 — Second scene: the delay before leave is the hold; no competing tween.
  addHomeGroup("secondScene", (group, motion) => {
    const $content = $("[home-second-up]");
    addHomeStep(group, "enter", $content, { y: motion.enter.fromY, scale: motion.enter.fromScale }, { y: 0, scale: motion.enter.scale }, motion.enter);
    addHomeStep(group, "reveal", $content, { autoAlpha: 0 }, { autoAlpha: 1 }, motion.reveal);
    addHomeStep(group, "leave", $content, { y: 0, scale: motion.enter.scale }, { y: motion.leave.y, scale: motion.leave.scale }, motion.leave);
    addHomeStep(group, "hide", $content, { autoAlpha: 1 }, { autoAlpha: 0 }, motion.hide);
  });

  // 04 — Third scene remains in place until the clip reveals the next layer.
  addHomeGroup("thirdScene", (group, motion) => {
    const $content = $("[home-third-up]");
    addHomeStep(group, "enter", $content, { y: motion.enter.fromY, scale: motion.enter.fromScale }, { y: 0, scale: motion.enter.scale }, motion.enter);
    addHomeStep(group, "reveal", $content, { autoAlpha: 0 }, { autoAlpha: 1 }, motion.reveal);
  });

  // 05 — Gradient formation and orbit. One renderer owns the dot positions.
  addHomeGroup("gradientDots", (group, motion) => {
    const positions = gradientRingPoints;
    addHomeStep(group, "form", $gradientPieces,
      { attr: { cx: 720, cy: 900, rx: 900, ry: 225 }, opacity: (index) => index === 0 ? 0.85 : 0 },
      { attr: {
        cx: (index) => positions[index][0], cy: (index) => positions[index][1],
        rx: (index) => positions[index][2], ry: (index) => positions[index][2],
      }, opacity: 0.82 }, motion.form);
    addHomeStep(group, "spin", gradientOrbit, { angle: 0 }, { angle: motion.spin.angle }, motion.spin);
    addHomeStep(group, "shrink", $("[home-gradient-orbit]"), { scale: 1 }, { scale: motion.shrink.scale }, motion.shrink);
    addHomeStep(group, "rise", $("[home-gradient-orbit]"), { y: 0 }, { y: motion.rise.y }, motion.rise);
    addHomeStep(group, "merge", gradientOrbit, { merge: 0 }, { merge: 1 }, motion.merge);
    addHomeStep(group, "fade", $gradientPieces, { opacity: 0.82 }, { opacity: 0 }, motion.fade);
  });

  // 06 — Form and land the drop, preserving its artwork and contact point.
  let homeFinalDropTween;
  addHomeGroup("drop", (group, motion) => {
    const $drop = $('[home-gradient-drop="2"]');
    addHomeStep(group, "appear", homeMobile.enabled ? $("[home-gradient-drop]") : $drop,
      { opacity: 0 }, { opacity: 1 }, motion.appear);
    if (homeMobile.enabled) {
      addHomeStep(group, "sideDrops", $('[home-gradient-drop="1"], [home-gradient-drop="3"]'),
        { opacity: 1 }, { opacity: 0 }, { ...motion.merge, start: "appear:end" });
    }
    addHomeStep(group, "merge", $("[home-gradient-drop]"),
      { attr: { transform: (index) => initialDropTransforms[index] } },
      { attr: { transform: "translate(640 59) scale(0.72)" } }, motion.merge);
    addHomeStep(group, "soften", $("[home-gradient-drop-blur], [home-final-drop-blur]"),
      { attr: { stdDeviation: homeMobile.enabled ? homeMobile.drops.initialBlur : 52 } },
      { attr: { stdDeviation: motion.soften.blur } }, motion.soften);
    addHomeStep(group, "land", $("[home-gradient-drops]"), { y: 0 }, { y: motion.land.y }, motion.land);
    homeFinalDropTween = addHomeStep(group, "resize", $drop,
      { attr: { transform: "translate(640 59) scale(0.72)" } },
      { attr: { transform: finalGradientDropTransform } }, motion.resize);
  });

  // 07 — Landing rings share the scroll clock, including their opacity.
  addHomeGroup("landingRipple", (group, motion) => {
    const $rings = $("[ripple-ring]");
    addHomeStep(group, "expand", $rings, { scale: 0.08 }, { scale: motion.expand.scale }, motion.expand);
    addHomeStep(group, "reveal", $rings, { autoAlpha: 0 }, { autoAlpha: motion.reveal.opacity }, motion.reveal);
    addHomeStep(group, "fade", $rings, { autoAlpha: motion.reveal.opacity }, { autoAlpha: 0 }, motion.fade);
  });

  // 08 — Horizontal line reaches the drop, then starts the finish group.
  addHomeGroup("line", (group, motion) => {
    const draw = homeMobile.enabled ? {
      ...motion.draw,
      duration: homeMotion.finish.start + homeMotion.finish.lineArrival - homeMobile.gradient.line.endLead - homeTimeline.labels[homeMotion.line.start],
    } : motion.draw;
    // The mobile SVG crops out the desktop line's left end. Begin at its visible edge.
    const initialOffset = homeMobile.enabled
      ? () => 1560 - ($homeArtwork[0].viewBox.baseVal.x + 60) : 1560;
    addHomeStep(group, "draw", $("[home-gradient-line]"),
      { attr: { "stroke-dashoffset": initialOffset }, opacity: homeMobile.enabled ? 1 : 0 },
      { attr: { "stroke-dashoffset": 780 }, opacity: 1 }, draw);
  });

  // 09 — Drop colours and final sharpness.
  addHomeGroup("dropColours", (group, motion) => {
    addHomeStep(group, "base", $("[home-drop-purple-base], [home-drop-colors]"),
      { opacity: 0 }, { opacity: 1 }, motion.base);
    addHomeStep(group, "move", $("[home-drop-circle]"), { x: -40 }, { x: 0 }, motion.move);
    addHomeStep(group, "reveal", $("[home-drop-circle]"),
      { opacity: (index, element) => ({ yellow: 0.12, white: 0.08, blue: 0, purple: 1 })[element.getAttribute("home-drop-circle")] ?? 0 },
      { opacity: 1 }, motion.reveal);
    addHomeStep(group, "sharpen", $("[home-final-drop-blur]"),
      { attr: { stdDeviation: homeMotion.drop.soften.blur } },
      { attr: { stdDeviation: motion.sharpen.blur } }, motion.sharpen);
  });

  // 10 — Screen opening, star, brackets, final drop and end content.
  addHomeGroup("finish", (group, motion) => {
    // Mobile keeps the timing clock without painting the desktop polygon.
    addHomeStep(group, "clip", homeClip, { progress: 0 }, { progress: 1 }, motion.clip);
    addHomeStep(group, "blur", $homeStartContent, { filter: motion.blur.from }, { filter: motion.blur.to }, motion.blur);
    addHomeStep(group, "textLeave", $("[home-third-up]"),
      homeMobile.enabled ? { scale: 1, autoAlpha: 1 } : { scale: 1 },
      homeMobile.enabled ? { scale: motion.textLeave.scale, autoAlpha: 0 } : { scale: motion.textLeave.scale }, motion.textLeave);
    addHomeStep(group, "starGrow", $("[home-drop-star]"),
      { opacity: 0, scale: 0.15 }, { opacity: 1, scale: motion.starGrow.scale }, motion.starGrow);
    // Preserve its visible rotation speed, ending when the clip hides the star.
    addHomeStep(group, "starRotate", $("[home-drop-star]"),
      { rotation: -35 }, { rotation: motion.starRotate.rotation }, motion.starRotate);
    addHomeStep(group, "starSettle", $("[home-drop-star]"),
      { scale: motion.starGrow.scale }, { scale: motion.starSettle.scale }, motion.starSettle);
    addHomeStep(group, "drop", $("[home-end-target-svg]"),
      { scale: motion.drop.fromScale }, { scale: motion.drop.scale }, motion.drop);
    addHomeStep(group, "leftBracket", $("[home-end-bracket-left]"), { x: -72 }, { x: 0 }, {
      ...motion.leftBracket,
      start: `${motion.leftBracket.start}+=${motion.clip.duration * motion.leftBracket.clipProgress}`,
    });
    addHomeStep(group, "rightBracket", $("[home-end-bracket-right]"), { x: 72 }, { x: 0 }, motion.rightBracket);
    addHomeStep(group, "layerFade", $("[home-start]"), { autoAlpha: 1 }, { autoAlpha: 0 }, motion.layerFade);
    addHomeStep(group, "content", $homeEndContent, { opacity: 0 }, { opacity: 1 }, motion.content);
  });

  if (homeMobile.enabled) {
    // Three fixed states: bottom glow, soft colour pool, then the finished drop.
    const intro = $mobileGradientStates.find(".home-mobile-gradient-intro");
    const pool = $mobileGradientStates.find(".home-mobile-gradient-pool");
    const poolMotion = homeMobile.gradient.pool, dropMotion = homeMobile.gradient.drop;
    homeTimeline.to(intro, { opacity: 0, duration: poolMotion.duration, ease: poolMotion.ease }, poolMotion.start)
      .fromTo(pool, { opacity: 0 }, { opacity: 1, duration: poolMotion.duration, ease: poolMotion.ease, immediateRender: false }, poolMotion.start)
      .to(pool, { opacity: 0, duration: dropMotion.duration, ease: dropMotion.ease }, dropMotion.start)
      .fromTo('[home-gradient-drop="2"]', { opacity: 0 }, { opacity: 1, duration: dropMotion.duration, ease: dropMotion.ease, immediateRender: false }, dropMotion.start);
    gsap.set("[home-end-ripple]", { scale: 1 });
  }

  // 11 — Play independently after the clipped layer fades; reset before that threshold.
  const homeRippleTimeline = gsap.timeline({ paused: true, id: "home-end-ripple" });
  const $endRings = $("[home-end-ripple]");
  addHomeStep(homeRippleTimeline, "expand", $endRings,
    { scale: homeEndRipple.expand.fromScale }, { scale: homeEndRipple.expand.scale }, homeEndRipple.expand);
  addHomeStep(homeRippleTimeline, "reveal", $endRings, { autoAlpha: 0 }, {
    autoAlpha: (index, ring) => homeEndRipple.reveal.opacity[ring.getAttribute("home-end-ripple")]
      ?? homeEndRipple.reveal.opacity[["outer", "middle", "inner"][index]],
  }, homeEndRipple.reveal);
  let homeRippleStarted = false;
  const preblurredHome = usePreblurredHome ? homePreblurredArtwork(homeRoot, homeTimeline) : null;

  // Keep the original scroll distance per timing unit, cutting off the unused tail.
  if (homeTimeline.duration() > 1.00001) {
    console.warn("Home animation extends beyond 100% scroll. Move or shorten its last steps in homeMotion.");
  }
  const homeScrubEnd = Math.min(1, homeTimeline.duration());
  let homeClipWasActive = false, homeClipNavIsPrepared = false;

  function renderHomeScrollGeometry() {
    const rippleReady = homeTimeline.time() >= homeTimeline.labels[homeEndRipple.start];
    if (rippleReady && !homeRippleStarted) {
      homeRippleStarted = true;
      homeRippleTimeline.restart();
    } else if (!rippleReady && homeRippleStarted) {
      homeRippleStarted = false;
      homeRippleTimeline.pause(0);
    }
    if (!homeMobile.enabled && homeTimeline.time() >= homeTimeline.labels["gradientDots.spin"]) moveGradientDots();
    preblurredHome?.render();
    if (homeMobile.enabled) return;
    // A backdrop blur inside the changing clip forces costly backdrop recaptures.
    // Switch it off just before the wipe; retain the nav's authored colour and border.
    const prepareClipNav = homeTimeline.time() >= homeTimeline.labels["finish.clip"] - homeMotion.finish.navBackdrop.prepareBefore
      && homeTimeline.time() < homeTimeline.labels["finish.layerFade:end"];
    if (prepareClipNav !== homeClipNavIsPrepared) {
      homeClipNavIsPrepared = prepareClipNav;
      $homeRestingDragSurface.toggleClass("is-home-clipping", prepareClipNav);
    }
    if (homeTimeline.time() > homeTimeline.labels["finish.clip"]) {
      if (lastHomeClipProgress !== homeClip.progress) {
        $("[home-start]").css("clip-path", homeClipPath(homeClip.progress));
        lastHomeClipProgress = homeClip.progress;
      }
      homeClipWasActive = true;
    } else if (homeClipWasActive) {
      $("[home-start]").css("clip-path", "none");
      $homeStartContent.css("filter", "");
      homeClipWasActive = false;
      lastHomeClipProgress = -1;
    }
  }
  homeTimeline.eventCallback("onUpdate", renderHomeScrollGeometry);

  const homeScrollPosition = { value: 0 };
  const homeScrubClock = gsap.fromTo(homeScrollPosition, { value: 0 }, {
    value: homeScrubEnd, duration: 1, ease: "none", paused: true, id: "home-scrub-clock",
    onUpdate: () => {
      // Native scrollbar/PageDown input can arrive before the load entrance ends.
      if (homeScrollPosition.value > 0 && homeLoadTimeline.progress() < 1) homeLoadTimeline.progress(1);
      homeTimeline.time(homeScrollPosition.value);
      if (homeScrollPosition.value > 0.002 && homeRestingIsDragging) endHomeRestingDrag();
      syncHomeRestingActivity();
    },
  });

  function measureHomeScrollRange() {
    measureHomeViewport();
    // Remeasure native breakpoint sizing, never compound the previous reduction.
    if (homeAuthoredHeight) homeScrollElement.style.setProperty("height", homeAuthoredHeight, homeAuthoredHeightPriority);
    else homeScrollElement.style.removeProperty("height");
    const screenHeight = homeViewportHeight();
    const introOverflow = homeMobile.enabled
      ? Math.max(0, $("[home-start]")[0].offsetHeight - screenHeight) : 0;
    const authoredScroll = Math.max(0, homeScrollElement.offsetHeight - screenHeight - introOverflow);
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    homeScrollElement.style.setProperty("height",
      `${(screenHeight + introOverflow + authoredScroll * homeScrubEnd) / rem}rem`);
  }
  measureHomeScrollRange();

  // STICKY SCROLL RANGE — the final scene fills the viewport before the next section enters.
  const homeScrollTrigger = ScrollTrigger.create({
    id: "home-scroll",
    trigger: homeScrollElement,
    start: () => homeMobile.enabled
      ? `top+=${Math.max(0, $("[home-start]")[0].offsetHeight - homeViewportHeight())} top`
      : "top top",
    end: () => homeMobile.enabled
      ? homeScrollElement.getBoundingClientRect().top + window.scrollY + homeScrollElement.offsetHeight - homeViewportHeight()
      : "bottom bottom",
    animation: homeScrubClock,
    scrub: true,
    onRefreshInit: measureHomeScrollRange,
    onRefresh: () => {
      measureHomeViewport();
      buildHomeRestingSphere();
      renderHomeRestingSphere();
      measureHomeClip();
      const progress = homeFinalDropTween.progress();
      if (homeMobile.enabled) {
        gsap.set('[home-gradient-drop="2"]', { attr: { transform: finalGradientDropTransform } });
      } else {
        homeFinalDropTween.invalidate();
        if (homeTimeline.time() >= homeTimeline.labels["drop.resize"]) homeFinalDropTween.progress(progress, true);
      }
      renderHomeScrollGeometry();
    },
  });
  homeScrubClock.progress(homeScrollTrigger.progress);
  syncHomeRestingActivity();
  let homeViewportFrame = null, homeViewportTimer = null;
  let homeViewportSize = `${homeScreenElement.offsetWidth}:${homeScreenElement.offsetHeight}`;
  function queueHomeViewportRefresh() {
    if (!homeMobile.enabled || homeRestingIsDestroyed || homeViewportFrame !== null) return;
    if (document.querySelector("[nav-menu-root].is-mobile-open") ||
      Math.abs((window.visualViewport?.scale || 1) - 1) > 0.01) return;
    const size = `${homeScreenElement.offsetWidth}:${homeScreenElement.offsetHeight}`;
    if (size === homeViewportSize) return;
    homeViewportSize = size;
    homeViewportFrame = requestAnimationFrame(() => {
      homeViewportFrame = null;
      measureHomeViewport();
      measureHomeClip();
      renderHomeScrollGeometry();
      clearTimeout(homeViewportTimer);
      homeViewportTimer = setTimeout(() => {
        if (homeRestingIsDestroyed || document.querySelector("[nav-menu-root].is-mobile-open")) return;
        homeScrollTrigger.refresh();
        homeScrollTrigger.update();
      }, homeMobile.viewport.refreshDelaySeconds * 1000);
    });
  }
  // The large viewport is stable across browser-bar changes; refresh for real resizing.
  const homeViewportObserver = homeMobile.enabled && window.ResizeObserver
    ? new ResizeObserver(() => queueHomeViewportRefresh()) : null;
  homeViewportObserver?.observe(homeScreenElement, { box: "border-box" });
  if (homeMobile.enabled) $(window).on("pageshow.homeViewport home:viewportchange.homeViewport",
    queueHomeViewportRefresh);
  if (homeMobile.enabled && document.fonts) {
    document.fonts.ready.then(() => {
      if (!homeRestingIsDestroyed) { measureHomeViewport(); homeScrollTrigger.refresh(); }
    });
  }

  if (window.IntersectionObserver) {
    homeRestingObserver = new IntersectionObserver(([entry]) => {
      homeRestingIsInView = entry.isIntersecting;
      syncHomeRestingActivity();
    });
    homeRestingObserver.observe($homeRestingDragSurface[0]);
  }

  $(document).on("visibilitychange.homeRestingVisibility", syncHomeRestingActivity);

  $homeRestingDragSurface.css("cursor", "grab");
  $homeRestingDragSurface.on(
    "pointerdown.homeRestingDrag",
    startHomeRestingDrag
  );
  $(document)
    .on("pointermove.homeRestingDrag", moveHomeRestingDrag)
    .on("pointerup.homeRestingDrag pointercancel.homeRestingDrag", (event) => {
      if (event.pointerId !== homeRestingPointerId) return;
      endHomeRestingDrag();
    });

  // CLEANUP — restore the desktop scene when leaving this breakpoint.
  return () => {
    homeRestingIsDestroyed = true;
    preblurredHome?.destroy();
    homeRoot.classList.toggle("is-home-preblurred", hadPreblurredClass);
    homeRestingIsActive = false;
    if (homeRestingObserver) homeRestingObserver.disconnect();
    $(document).off(".homeRestingVisibility");

    if (homeLoadScrollLocked && window.lenis) {
      window.lenis.start();
      homeLoadScrollLocked = false;
    }

    homeViewportObserver?.disconnect();
    if (homeViewportFrame !== null) cancelAnimationFrame(homeViewportFrame);
    clearTimeout(homeViewportTimer);
    $(window).off(".homeViewport");
    homeScrollTrigger.kill();
    homeLoadTimeline.kill();
    homeScrubClock.kill();
    homeTimeline.kill();
    homeRippleTimeline.kill();
    $mobileGradientStates.remove();
    restoreHomeScrollLayout();
    restoreHomeEndLayout();
    restoreHomeViewport();
    restoreHomeCopy();
    restoreHomeArtwork();
    restoreHomeDropFills();
    gsap.ticker.remove(rotateHomeRestingSphere);
    homeRestingQuickX.tween.kill();
    homeRestingQuickY.tween.kill();
    $homeRestingDragSurface.css("cursor", "");
    $homeRestingDragSurface.removeClass("is-home-clipping");
    $homeRestingDragSurface.off(".homeRestingDrag");
    $(document).off(".homeRestingDrag");
    document.body.style.userSelect = homeRestingUserSelect;
    gsap.set(
      $(
        "[home-resting], [home-start-up], [home-second-up], [home-third-up], [home-logo-up]"
      ),
      { clearProps: "transform,opacity,visibility,will-change" }
    );
    gsap.set($homeResting.find("[perspective-card]"), {
      clearProps: "transform,opacity,will-change",
    });
    gsap.set(
      $("[perspective-opacity-1], [perspective-opacity-2], [perspective-opacity-3]"),
      {
        clearProps: "opacity,z-index",
      }
    );
    $homeResting.css({
      zIndex: "",
    });
    gsap.set(
      $(
        "[home-gradient-orbit], [home-gradient-piece], [home-gradient-drops], [home-gradient-drop], [home-gradient-line], [home-drop-purple-base], [home-drop-colors], [home-drop-circle], [home-drop-star], [ripple-ring]"
      ),
      { clearProps: "transform,opacity,visibility,will-change" }
    );
    gsap.set($("[home-start]"), {
      clearProps: "clip-path,will-change,opacity,visibility",
    });
    gsap.set($homeStartContent, { clearProps: "filter" });
    gsap.set($homeEndContent, {
      clearProps: "opacity,will-change,z-index",
    });
    gsap.set($("[home-end-brackets-svg]"), {
      clearProps: "overflow",
    });
    gsap.set(
      $(
        "[home-end-target-svg], [home-end-bracket-left], [home-end-bracket-right], [home-end-ripple]"
      ),
      {
        clearProps: "transform,opacity,visibility,will-change",
      }
    );
  };
}

function homePreblurredArtwork(root, timeline) {
  // These textures contain the original SVG blur, rendered once instead of on every scroll frame.
  const assetBase = "https://cdn.jsdelivr.net/gh/MikeRudi/mharris-webflow@8172b56faa5743e79e32d621455c211629662506/sites/imprint-engine/src/home-preblur/v1/";
  const assetFallback = "https://raw.githubusercontent.com/MikeRudi/mharris-webflow/8172b56faa5743e79e32d621455c211629662506/sites/imprint-engine/src/home-preblur/v1/";
  const assetSources = new Map();
  const assetUrl = file => assetSources.get(file) || assetBase + file;
  const svgNS = "http://www.w3.org/2000/svg";
  const added = [], files = new Set();
  let ready = false, disposed = false;
  const svgNode = (tag, attributes = {}) => {
    const node = document.createElementNS(svgNS, tag);
    Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, value));
    return node;
  };
  function pair(parent, firstFile, bounds) {
    const group = svgNode("g", { "home-preblurred-layer": "", "aria-hidden": "true" });
    const images = [0, 1].map(() => {
      const image = svgNode("image", { ...bounds, preserveAspectRatio: "none" });
      group.append(image);
      return image;
    });
    parent.append(group); added.push(group);
    let previousFiles = [];
    function blend(a, b, progress) {
      [a, b].forEach((file, i) => {
        const url = assetUrl(file);
        if (previousFiles[i] !== url) images[i].setAttribute("href", url);
      });
      previousFiles = [assetUrl(a), assetUrl(b)];
      images[0].style.opacity = String(1 - progress);
      images[1].style.opacity = String(progress);
    }
    blend(firstFile, firstFile, 0);
    return { group, images, blend };
  }
  const orbs = Array.from(root.querySelectorAll("[home-gradient-piece]")).map(source => ({
    source, ...pair(source.parentNode, "orb-0.webp", {}),
  }));
  for (let i = 0; i < 4; i++) files.add(`orb-${i}.webp`);

  const base = root.querySelector("[home-drop-base]");
  const drop = base && pair(base, "drop-0.webp", { x: -180, y: -180, width: 583, height: 675 });
  const labels = timeline.labels;
  const dropFrames = Array.from({ length: 5 }, (_, i) => ({ file: `drop-${i}.webp`,
    time: gsap.utils.interpolate(labels["drop.soften"], labels["drop.soften:end"], i / 4) }));
  dropFrames.push({ file: "drop-4.webp", time: labels["dropColours.base"] });
  for (let i = 1; i <= 4; i++) dropFrames.push({ file: `drop-${i + 4}.webp`,
    time: gsap.utils.interpolate(labels["dropColours.base"], labels["dropColours.sharpen:end"], i / 4) });
  dropFrames.forEach(frame => files.add(frame.file));

  const line = root.querySelector("[home-gradient-line]");
  let lineGlow, lineClip;
  if (line) {
    const svg = line.ownerSVGElement;
    const clip = svgNode("clipPath", { id: uniqueElementId("home-preblurred-line"), clipPathUnits: "userSpaceOnUse" });
    lineClip = svgNode("rect", { x: -120, y: 280, width: 0, height: 100 });
    clip.append(lineClip); svg.querySelector("defs").append(clip); added.push(clip);
    lineGlow = svgNode("g", { "clip-path": `url(#${clip.id})`, "home-preblurred-layer": "" });
    lineGlow.append(svgNode("image", { href: assetBase + "line.webp", x: -120, y: 280,
      width: 1680, height: 100, preserveAspectRatio: "none" }));
    line.after(lineGlow); added.push(lineGlow); files.add("line.webp");
  }
  const rings = Array.from(root.querySelectorAll("[home-end-ripple]")).map(source => {
    const file = `ripple-${source.getAttribute("home-end-ripple")}.webp`;
    const image = document.createElement("img");
    image.src = assetBase + file; image.alt = ""; image.setAttribute("home-preblurred-ripple", "");
    image.setAttribute("aria-hidden", "true"); image.draggable = false;
    source.append(image); added.push(image); files.add(file);
    return { source, image, file };
  });
  function measureRings() {
    if (disposed) return;
    rings.forEach(({ source, image }) => {
      // Native borders scale with the desktop layout; include their baked blur's outer padding.
      const inset = parseFloat(getComputedStyle(source).borderTopWidth) * 2.32;
      Object.assign(image.style, { left: `${-inset}px`, top: `${-inset}px`,
        width: `calc(100% + ${inset * 2}px)`, height: `calc(100% + ${inset * 2}px)` });
    });
  }
  function render() {
    if (!ready || disposed) return;
    orbs.forEach(({ source, group, images, blend }) => {
      const opacity = parseFloat(source.style.opacity || "1");
      group.style.display = opacity > 0 ? "" : "none";
      if (opacity <= 0) return;
      group.style.opacity = String(opacity);
      const rx = parseFloat(source.getAttribute("rx")), ry = parseFloat(source.getAttribute("ry"));
      const cx = parseFloat(source.getAttribute("cx")), cy = parseFloat(source.getAttribute("cy"));
      const progress = gsap.utils.clamp(0, 3, (900 - rx) / (900 - 160) * 3);
      const index = Math.min(2, Math.floor(progress));
      blend(`orb-${index}.webp`, `orb-${index + 1}.webp`, progress - index);
      images.forEach(image => {
        image.setAttribute("x", cx - rx - 232); image.setAttribute("y", cy - ry - 232);
        image.setAttribute("width", (rx + 232) * 2); image.setAttribute("height", (ry + 232) * 2);
      });
    });
    if (drop) {
      const time = timeline.time();
      const next = dropFrames.findIndex(frame => frame.time > time);
      const index = next < 0 ? dropFrames.length - 2 : Math.max(0, next - 1);
      const a = dropFrames[index], b = dropFrames[index + 1];
      drop.blend(a.file, b.file, gsap.utils.clamp(0, 1, (time - a.time) / (b.time - a.time)));
    }
    if (lineGlow) {
      lineGlow.style.opacity = line.style.opacity || "0";
      lineClip.setAttribute("width", Math.max(0, 1620 - parseFloat(line.getAttribute("stroke-dashoffset") || "1560")));
    }
  }
  measureRings();
  window.addEventListener("resize", measureRings);
  Promise.all(Array.from(files, async file => {
    const image = new Image(); image.src = assetBase + file;
    try { await image.decode(); }
    catch {
      const fallbackImage = new Image(); fallbackImage.src = assetFallback + file;
      await fallbackImage.decode();
      assetSources.set(file, fallbackImage.src);
    }
  })).then(() => {
    if (disposed) return;
    rings.forEach(({ image, file }) => { image.src = assetUrl(file); });
    if (lineGlow) lineGlow.querySelector("image").setAttribute("href", assetUrl("line.webp"));
    ready = true; render(); root.classList.add("has-home-preblurred-artwork");
  }).catch(() => { /* Retain the existing filter-free fallback if an asset cannot load. */ });
  return { render, destroy() {
    disposed = true; window.removeEventListener("resize", measureRings);
    root.classList.remove("has-home-preblurred-artwork");
    added.forEach(node => node.remove());
  } };
}

function teamProfilesAnimation() {
  if (!window.gsap) return null;

  // TEAM CIRCLES — distances/speeds are px and px/second; times are seconds.
  const teamMotion = {
    // VISIBLE CIRCLES — omit one photo and its three white satellites.
    layout: {
      hiddenCircles: ["02", "06", "07", "08"],
      photoOpacityThreshold: 0.01,
    },
    mobile: {
      media: "(max-width: 991px)",
      visibleCircles: ["01", "03", "04", "05", "16", "17", "19", "21", "22", "24"],
    },

    // HOVER + RELEASE — scale, image reveal, then the delayed fade after a drag.
    hover: {
      clipScale: 1.4375, // Previous 1.15 reveal enlarged by 25%.
      imageScale: 0.85, // Native 120% image keeps 2% coverage beyond the enlarged clip.
      connectedParentScale: 1.3, // Extra overall scale for connected circles only.
      duration: 0.3,
      ease: "power1.out",
      revealedOpacity: 1,
      fadeDuration: 0.2,
      fadeEase: "power1.in",
      releaseHoldSeconds: 0.4,
      releaseFadeDuration: 1.2,
      releaseFadeEase: "power1.out",
    },

    // IDLE FLOAT — movement, timing and variation between circles.
    float: {
      x: 12, y: 9,
      cycleSeconds: 14,
      resumeSeconds: 1.2,
      jointVariation: 1,
      phaseStep: 2.39996, // Radians between circles' starting phases.
      speedVariants: 5,
      speedVariation: 0.07,
      verticalSpeedRatio: 0.83,
    },

    // DRAG + THROW — grab length, release power, follower movement and slowing.
    drag: {
      velocityMultiplier: 0.68,
      maxSpeed: 748,
      holdSeconds: 0.1,
      followMomentum: 0.8,
      heldWeight: 0.1, // How much the held circle can yield during collisions.
      sampleMs: 90,
      releasePauseMs: 100,
    },
    throw: {
      friction: 2.6, // Higher values stop a throw sooner.
      stopSpeed: 3,
    },

    // CONNECTIONS + CONTACT — photos lead; lighter satellites follow.
    links: {
      elasticity: 0.06,
      settleSeconds: 0.65,
      photoMass: 6,
    },
    collision: {
      gap: 1,
      bounce: 0.45,
    },
    spacing: {
      range: 32,
      strength: 60,
      delaySeconds: 0.75,
      rampSeconds: 1.25,
    },

    // CONTENT + SECTION EDGES — gentle push from copy; rebound at outer walls.
    repel: {
      gap: -4,
      maxOverlapRatio: 0.1,
      range: 12,
      strength: 360,
    },
    walls: {
      inset: 2,
      bounce: 0.72, // 0 = no rebound; 1 = no energy lost.
    },

    // ADVANCED PHYSICS — precision and frame stability; normally leave unchanged.
    physics: {
      solverIterations: 160,
      momentumIterations: 4,
      stepsPerSecond: 120,
      maxFrameMs: 50,
      minStepPx: 1,
      maxStepPx: 4,
      linkTolerancePx: 0.015,
      contactTolerancePx: 0.02,
      minDistancePx: 0.001,
      lineDecimals: 3,
    },
  };

  // The new Designer artwork still has some class-only elements. Add matching
  // runtime hooks once; all motion below uses attributes. No Webflow edit needed.
  const addedHooks = [];
  ["section-teams", "teams-layout", "teams-header", "team-profile-group", "team-profile-node", "team-profile-clip", "team-profile-image", "team-profile-lines", "text", "btn-2-brand", "team-list"].forEach((name) => {
    const selector = ["text", "btn-2-brand", "team-list"].includes(name)
      ? `.teams-layout .${name}, [teams-layout] .${name}`
      : ["teams-header", "teams-layout", "section-teams"].includes(name) ? `.${name}` : `.teams-header .${name}, [teams-header] .${name}`;
    $(selector)
      .each(function () {
        if (!this.hasAttribute(name)) { this.setAttribute(name, ""); addedHooks.push([this, name]); }
      });
  });
  const cleanups = [];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const mobile = window.matchMedia(teamMotion.mobile.media).matches;
  const circleId = (element) => element.getAttribute("team-profile-id") ||
    [...element.classList].map((name) => name.match(/^(?:is-|team-profile-position-)(\d+)$/)?.[1]).find(Boolean);

  $("[teams-header]").each(function (sectionIndex) {
    const header = this, $header = $(header), $nodes = $header.find("[team-profile-node]");
    const network = header.querySelector("[team-network]");
    const boundary = network || $header.closest("[section-teams]")[0] || header;
    const layout = $header.closest("[teams-layout]")[0] || boundary;
    if (!$nodes.length) return;
    const $listCopy = $(layout).find("[team-list] [text-ch]");
    const restoreCopy = rememberAttributes($listCopy, ["text-ch"]);
    // A list/button already protects its contents; avoid overlapping duplicate zones.
    const $content = $(layout).find("[text], [btn-2-brand], [team-list]").filter(function () {
      return !$(this).closest("[team-profile-node]").length &&
        !$(this).parentsUntil(layout).filter("[text], [btn-2-brand], [team-list]").length;
    });
    const namespace = `.teamProfiles${sectionIndex}`;
    const $sourceSvgs = $header.find("[team-profile-lines]");
    const $lines = $sourceSvgs.find("line");
    const restoreNodes = rememberAttributes($nodes, ["style"]);
    const restoreSvgs = rememberAttributes($sourceSvgs, ["style"]);
    const allNodes = $nodes.toArray().map((element, index) => ({
      element, group: $(element).closest("[team-profile-group]")[0],
      clip: element.querySelector("[team-profile-clip]"),
      image: element.querySelector("[team-profile-image]") || element.querySelector("img"),
      enabled: network ? true : mobile ? teamMotion.mobile.visibleCircles.includes(circleId(element))
        : !teamMotion.layout.hiddenCircles.includes(circleId(element)),
      draggable: [...element.querySelectorAll("img")].some((image) => Number(getComputedStyle(image).opacity) > teamMotion.layout.photoOpacityThreshold && getComputedStyle(image).visibility !== "hidden"),
      phase: index * teamMotion.float.phaseStep, speed: 1 + (index % teamMotion.float.speedVariants) * teamMotion.float.speedVariation,
      baseX: 0, baseY: 0, x: 0, y: 0, vx: 0, vy: 0,
      tx: 0, ty: 0, blend: 0, floatX: 0, floatY: 0, neighbors: [],
      minX: 0, maxX: 0, minY: 0, maxY: 0,
    }));
    const nodes = allNodes.filter((node) => node.enabled);
    const hoverElements = nodes.flatMap((node) => [node.element, node.clip, node.image]).filter(Boolean);
    const restoreHover = rememberAttributes($(hoverElements), ["style"]);
    nodes.forEach((node) => {
      node.parentScale = Number(gsap.getProperty(node.element, "scaleX"));
      node.clipScale = node.clip ? Number(gsap.getProperty(node.clip, "scaleX")) : 1;
      node.imageScale = node.image ? Number(gsap.getProperty(node.image, "scaleX")) : 1;
      node.imageOpacity = node.image ? Number(getComputedStyle(node.image).opacity) : 0;
    });
    let hovered = null, hoverReleaseTimer = null, releasedHover = null, touchHold = null;
    const byElement = new Map(nodes.map((node) => [node.element, node]));
    const pairs = nodes.flatMap((a, index) => nodes.slice(index + 1).map((b) => ({ a, b, nearSeconds: 0 })));
    const edges = $lines.toArray().map((element) => ({ element, svg: element.ownerSVGElement, stretch: 0 }));
    // New portrait groups keep their editable images in Webflow; parent hooks define the connections.
    if (network) nodes.forEach((node) => {
      const parentId = node.element.getAttribute("team-profile-parent");
      const parent = nodes.find(candidate => circleId(candidate.element) === parentId);
      if (!parent) return;
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("stroke", "#E0E0E0");
      line.setAttribute("stroke-width", "1");
      line.setAttribute("vector-effect", "non-scaling-stroke");
      parent.neighbors.push(node); node.neighbors.push(parent);
      edges.push({ element: line, from: parent, to: node, stretch: 0 });
    });
    let layer = null, contentBoxes = [];
    let width = 0, height = 0, scaleX = 1, scaleY = 1, clock = 0, motionStep = teamMotion.physics.maxStepPx;
    let visible = !window.IntersectionObserver, active = false, destroyed = false;
    let geometryDirty = true, paintDirty = true, drag = null;
    allNodes.forEach((node) => {
      const interactive = node.enabled && node.draggable;
      $(node.element).css({ pointerEvents: interactive ? "auto" : "none", cursor: interactive ? "grab" : "default", touchAction: interactive ? "none" : "auto", userSelect: "none" });
      // Keep authored geometry available when mapping the original SVG endpoints.
      if (!node.enabled) node.element.style.visibility = "hidden";
    });

    // GEOMETRY — measure on entry/resize, never all circles inside the frame loop.
    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
    function measure() {
      const rect = header.getBoundingClientRect();
      if (!rect.width || !rect.height || !header.offsetWidth || !header.offsetHeight) return false;
      const oldWidth = width, oldHeight = height;
      // Keep fractional CSS sizes so SVG endpoints and translated circles align.
      width = $header.outerWidth(); height = $header.outerHeight();
      scaleX = rect.width / width; scaleY = rect.height / height;
      const walls = boundary.getBoundingClientRect();
      contentBoxes = $content.toArray().map((element) => {
        const box = element.getBoundingClientRect();
        return box.width && box.height ? { left: (box.left - rect.left) / scaleX,
          right: (box.right - rect.left) / scaleX, top: (box.top - rect.top) / scaleY,
          bottom: (box.bottom - rect.top) / scaleY } : null;
      }).filter(Boolean);
      allNodes.forEach((node) => {
        const bounds = node.element.getBoundingClientRect();
        const offsetX = oldWidth ? (node.x - node.baseX) * width / oldWidth : 0;
        const offsetY = oldHeight ? (node.y - node.baseY) * height / oldHeight : 0;
        node.baseX = (bounds.left + bounds.width / 2 - rect.left) / scaleX - node.tx;
        node.baseY = (bounds.top + bounds.height / 2 - rect.top) / scaleY - node.ty;
        // Keep resize measurements independent of the temporary hover enlargement.
        const hoverScale = node.parentScale ? Number(gsap.getProperty(node.element, "scaleX")) / node.parentScale : 1;
        const nodeWidth = bounds.width / scaleX / hoverScale, nodeHeight = bounds.height / scaleY / hoverScale;
        node.radius = Math.max(nodeWidth, nodeHeight) / 2;
        const radiusX = nodeWidth / 2 + teamMotion.walls.inset;
        const radiusY = nodeHeight / 2 + teamMotion.walls.inset;
        node.minX = (walls.left - rect.left) / scaleX + Math.min(walls.width / scaleX / 2, radiusX);
        node.minY = (walls.top - rect.top) / scaleY + Math.min(walls.height / scaleY / 2, radiusY);
        node.maxX = Math.max(node.minX, (walls.right - rect.left) / scaleX - radiusX);
        node.maxY = Math.max(node.minY, (walls.bottom - rect.top) / scaleY - radiusY);
        node.x = node.baseX + offsetX; node.y = node.baseY + offsetY;
      });
      const matrices = new Map();
      edges.forEach((edge) => {
        if (edge.from) return;
        if (!matrices.has(edge.svg)) {
          const matrix = edge.svg.getScreenCTM();
          if (matrix && matrix.a * matrix.d !== matrix.b * matrix.c) {
            const inverse = matrix.inverse();
            matrices.set(edge.svg, {
              a: inverse.a * scaleX, b: inverse.b * scaleX,
              c: inverse.c * scaleY, d: inverse.d * scaleY,
              e: inverse.a * rect.left + inverse.c * rect.top + inverse.e,
              f: inverse.b * rect.left + inverse.d * rect.top + inverse.f,
            });
          }
        }
        edge.matrix = matrices.get(edge.svg);
        if (!edge.matrix) return;
        const group = $(edge.svg).closest("[team-profile-group]")[0];
        const candidates = allNodes.filter((node) => node.group === group);
        const nearest = (end) => {
          const x = Number(edge.element.getAttribute(`x${end}`));
          const y = Number(edge.element.getAttribute(`y${end}`));
          let match = null, distance = Infinity;
          candidates.forEach((node) => {
            const point = svgPoint(edge.matrix, node.baseX, node.baseY);
            const next = Math.hypot(point.x - x, point.y - y);
            if (next < distance) { match = node; distance = next; }
          });
          return match;
        };
        // Bind the authored endpoints once. Never rematch circles during a drag.
        edge.from = allNodes.find((node) => circleId(node.element) === edge.element.getAttribute("team-profile-from")) || nearest(1);
        edge.to = allNodes.find((node) => circleId(node.element) === edge.element.getAttribute("team-profile-to")) || nearest(2);
        if (edge.from?.enabled && edge.to?.enabled && edge.from !== edge.to) {
          edge.from.neighbors.push(edge.to); edge.to.neighbors.push(edge.from);
        }
      });
      edges.forEach((edge) => {
        if (!edge.from?.enabled || !edge.to?.enabled || edge.from === edge.to) return;
        // Responsive layout may change the authored length; dragging never does.
        edge.length = Math.hypot(edge.to.baseX - edge.from.baseX, edge.to.baseY - edge.from.baseY);
        edge.targetLength = edge.length * (1 + edge.stretch);
      });
      nodes.forEach((node) => {
        if (node.network) return;
        const members = connectedTo(node);
        members.forEach((member) => {
          member.network = members; member.floatPhase = node.phase; member.floatSpeed = node.speed;
        });
      });
      motionStep = Math.max(teamMotion.physics.minStepPx, Math.min(teamMotion.physics.maxStepPx, ...nodes.map((node) => node.radius / 2)));
      if (!layer && edges.some((edge) => edge.length)) buildLineLayer();
      if (layer) layer.setAttribute("viewBox", `0 0 ${width} ${height}`);
      solveLinks();
      geometryDirty = false;
      return true;
    }
    function svgPoint(matrix, x, y) {
      return { x: matrix.a * x + matrix.c * y + matrix.e, y: matrix.b * x + matrix.d * y + matrix.f };
    }
    // One header-sized SVG avoids the nested group/SVG clipping rectangles.
    // Copy the authored lines (and their colours), leaving Designer markup intact.
    function buildLineLayer() {
      layer = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      layer.setAttribute("class", "team-profile-lines");
      layer.setAttribute("team-profile-connector-layer", "");
      layer.setAttribute("aria-hidden", "true");
      layer.setAttribute("focusable", "false");
      layer.setAttribute("preserveAspectRatio", "none");
      layer.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none";
      edges.forEach((edge) => {
        if (!edge.length) return;
        edge.draw = edge.element.cloneNode(false);
        edge.draw.removeAttribute("id");
        layer.appendChild(edge.draw);
      });
      header.prepend(layer);
      $sourceSvgs.css("display", "none");
    }
    function paint() {
      nodes.forEach((node) => {
        node.tx = node.x - node.baseX; node.ty = node.y - node.baseY;
        node.element.style.translate = `${node.tx}px ${node.ty}px`;
      });
      edges.forEach((edge) => {
        if (!edge.draw) return;
        edge.draw.setAttribute("x1", edge.from.x.toFixed(teamMotion.physics.lineDecimals));
        edge.draw.setAttribute("y1", edge.from.y.toFixed(teamMotion.physics.lineDecimals));
        edge.draw.setAttribute("x2", edge.to.x.toFixed(teamMotion.physics.lineDecimals));
        edge.draw.setAttribute("y2", edge.to.y.toFixed(teamMotion.physics.lineDecimals));
      });
      paintDirty = false;
    }

    // CONNECTED JOINTS + COLLISIONS — free angles, nearly fixed link lengths.
    // Solve both together so a bump also moves the circles attached to that circle.
    function inverseMass(node) {
      return (drag?.node === node ? teamMotion.drag.heldWeight : 1) / (node.draggable ? teamMotion.links.photoMass : 1);
    }
    function solveLinks() {
      for (let pass = 0; pass < teamMotion.physics.solverIterations; pass++) {
        edges.forEach((edge) => {
          if (!edge.length) return;
          const a = edge.from, b = edge.to;
          // Let the grabbed circle yield a little when its network is squeezed.
          const weightA = inverseMass(a), weightB = inverseMass(b);
          const dx = b.x - a.x, dy = b.y - a.y;
          const distance = Math.hypot(dx, dy) || teamMotion.physics.minDistancePx;
          const correction = (distance - edge.targetLength) / distance / (weightA + weightB);
          const correctionX = dx * correction, correctionY = dy * correction;
          a.x += correctionX * weightA; a.y += correctionY * weightA;
          b.x -= correctionX * weightB; b.y -= correctionY * weightB;
        });
        resolveCollisions();
        nodes.forEach((node) => {
          node.x = clamp(node.x, node.minX, node.maxX);
          node.y = clamp(node.y, node.minY, node.maxY);
        });
        const settled = edges.every((edge) => !edge.length ||
          Math.abs(Math.hypot(edge.to.x - edge.from.x, edge.to.y - edge.from.y) - edge.targetLength) < teamMotion.physics.linkTolerancePx) &&
          pairs.every(({ a, b }) => Math.hypot(b.x - a.x, b.y - a.y) >= a.radius + b.radius + teamMotion.collision.gap - teamMotion.physics.linkTolerancePx);
        if (settled) break;
      }
    }
    function resolveCollisions() {
      pairs.forEach(({ a, b }) => {
        const dx = b.x - a.x, dy = b.y - a.y;
        const minimum = a.radius + b.radius + teamMotion.collision.gap;
        if (dx * dx + dy * dy > (minimum + teamMotion.physics.contactTolerancePx) ** 2) return;
        const distance = Math.hypot(dx, dy);
        const nx = distance > teamMotion.physics.minDistancePx ? dx / distance : 1, ny = distance > teamMotion.physics.minDistancePx ? dy / distance : 0;
        // The held circle can yield slightly when squeezed against a wall.
        const weightA = inverseMass(a), weightB = inverseMass(b);
        const correction = Math.max(0, minimum - distance) / (weightA + weightB);
        a.x -= nx * correction * weightA; a.y -= ny * correction * weightA;
        b.x += nx * correction * weightB; b.y += ny * correction * weightB;
        const closing = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (closing >= 0 || reducedMotion.matches) return;
        const impulse = -(1 + teamMotion.collision.bounce) * closing / (weightA + weightB);
        a.vx -= nx * impulse * weightA; a.vy -= ny * impulse * weightA;
        b.vx += nx * impulse * weightB; b.vy += ny * impulse * weightB;
      });
    }
    function connectedTo(node) {
      const members = new Set([node]);
      members.forEach((item) => item.neighbors.forEach((neighbor) => members.add(neighbor)));
      return members;
    }
    // GENTLE SPACING — build pressure over time, without fighting a direct link.
    function repelCircles(dt) {
      const separating = new Set(), controls = teamMotion.spacing;
      pairs.forEach((pair) => {
        const { a, b } = pair, dx = b.x - a.x, dy = b.y - a.y;
        const distance = Math.hypot(dx, dy), gap = distance - a.radius - b.radius;
        if (gap >= controls.range || a.neighbors.includes(b) || drag?.node === a || drag?.node === b) {
          pair.nearSeconds = 0; return;
        }
        pair.nearSeconds = Math.min(controls.delaySeconds + controls.rampSeconds, pair.nearSeconds + dt);
        const ramp = clamp((pair.nearSeconds - controls.delaySeconds) / controls.rampSeconds, 0, 1);
        if (!ramp) return;
        const proximity = 1 - clamp(gap / controls.range, 0, 1);
        const push = controls.strength * proximity * proximity * ramp * ramp * (3 - 2 * ramp) * dt;
        const nx = distance > teamMotion.physics.minDistancePx ? dx / distance : 1, ny = distance > teamMotion.physics.minDistancePx ? dy / distance : 0;
        const wa = inverseMass(a), wb = inverseMass(b), total = wa + wb;
        a.vx -= nx * push * 2 * wa / total; a.vy -= ny * push * 2 * wa / total;
        b.vx += nx * push * 2 * wb / total; b.vy += ny * push * 2 * wb / total;
        separating.add(a); separating.add(b);
      });
      return separating;
    }
    // CONTENT REPULSION — negative gap permits overlap; force eases circles out.
    function contentContact(node, box) {
      const dx = node.x - clamp(node.x, box.left, box.right);
      const dy = node.y - clamp(node.y, box.top, box.bottom);
      const gap = Math.max(teamMotion.repel.gap, -node.radius * teamMotion.repel.maxOverlapRatio);
      const distance = Math.hypot(dx, dy), radius = Math.max(0, node.radius + gap);
      if (distance > teamMotion.physics.minDistancePx) return { nx: dx / distance, ny: dy / distance, clearance: distance - radius };
      const exits = [{ nx: -1, ny: 0, depth: node.x - box.left }, { nx: 1, ny: 0, depth: box.right - node.x },
        { nx: 0, ny: -1, depth: node.y - box.top }, { nx: 0, ny: 1, depth: box.bottom - node.y }];
      const exit = exits.reduce((best, next) => next.depth < best.depth ? next : best);
      return { nx: exit.nx, ny: exit.ny, clearance: -exit.depth - radius };
    }
    function repelContent(node, dt) {
      let repelling = false;
      contentBoxes.forEach((box) => {
        const { nx, ny, clearance } = contentContact(node, box);
        if (clearance >= teamMotion.repel.range) return;
        repelling = true;
        const proximity = 1 - clamp(clearance / teamMotion.repel.range, 0, 1);
        const push = teamMotion.repel.strength * proximity * proximity * dt;
        node.vx += nx * push; node.vy += ny * push;
      });
      capVelocity(node);
      return repelling;
    }
    function advanceDrag() {
      if (!drag.pending) return;
      const root = drag.node, dx = drag.x - root.x, dy = drag.y - root.y;
      const before = [...drag.members].map((node) => ({ node, x: node.x, y: node.y }));
      const now = performance.now(), seconds = Math.max(1 / teamMotion.physics.stepsPerSecond, (now - drag.appliedAt) / 1000);
      drag.pending = false; drag.appliedAt = now;
      // Sweep through fast pointer jumps in small steps; no circle can teleport
      // through another circle between pointer events, including linked neighbors.
      const count = Math.max(1, Math.ceil(Math.hypot(dx, dy) / motionStep));
      const startX = root.x, startY = root.y;
      for (let index = 1; index <= count; index++) {
        const x = startX + dx * index / count, y = startY + dy * index / count;
        root.x = x; root.y = y;
        updateLinkLengths(0);
        solveLinks();
        // Stop a blocked sweep at the obstacle instead of repeatedly forcing the
        // network through it. The next pointer event can move around the obstacle.
        if (Math.hypot(root.x - x, root.y - y) > motionStep) break;
      }
      if (!reducedMotion.matches) before.forEach(({ node, x, y }) => {
        if (node === root) return;
        // Keep the outer circles' own momentum: they swing around their joint
        // instead of freezing during a grab or receiving one shared throw.
        node.vx += (node.x - x) / seconds * teamMotion.drag.followMomentum;
        node.vy += (node.y - y) / seconds * teamMotion.drag.followMomentum;
        capVelocity(node);
      });
    }
    function capVelocity(node) {
      const amount = Math.min(1, teamMotion.drag.maxSpeed / (Math.hypot(node.vx, node.vy) || 1));
      node.vx *= amount; node.vy *= amount;
    }
    function updateLinkLengths(dt) {
      edges.forEach((edge) => {
        if (!edge.length) return;
        if (drag?.members.has(edge.from)) {
          const extension = Math.hypot(edge.to.x - edge.from.x, edge.to.y - edge.from.y) / edge.length - 1;
          edge.stretch = reducedMotion.matches ? 0 : clamp(extension, -teamMotion.links.elasticity, teamMotion.links.elasticity);
        } else edge.stretch *= reducedMotion.matches ? 0 : Math.exp(-dt / teamMotion.links.settleSeconds);
        edge.targetLength = edge.length * (1 + edge.stretch);
      });
    }

    // FLOAT + THROW — small physics steps keep chains stable even on slow frames.
    function step(dt) {
      const moving = !reducedMotion.matches;
      if (moving) clock += dt;
      const separating = moving ? repelCircles(dt) : null;
      const decay = Math.exp(-teamMotion.throw.friction * dt);
      const travel = teamMotion.throw.friction > 0 ? (1 - decay) / teamMotion.throw.friction : dt;
      nodes.forEach((node) => {
        if (!moving || drag?.node === node) return;
        const repelling = repelContent(node, dt);
        node.x += node.vx * travel; node.y += node.vy * travel;
        node.vx *= decay; node.vy *= decay;
        if (!repelling && !separating.has(node) && Math.hypot(node.vx, node.vy) < teamMotion.throw.stopSpeed) node.vx = node.vy = 0;
        node.blend = Math.min(1, node.blend + dt / teamMotion.float.resumeSeconds);
        const blend = node.blend * node.blend * (3 - 2 * node.blend);
        const cycle = clock * Math.PI * 2 / teamMotion.float.cycleSeconds;
        const phase = cycle * node.floatSpeed + node.floatPhase;
        const jointPhase = cycle * node.speed + node.phase;
        const variation = node.network.size > 1 ? teamMotion.float.jointVariation : 0;
        // Float the group together, with a little independent movement at joints.
        const floatX = (Math.sin(phase) + Math.sin(jointPhase) * variation) * teamMotion.float.x * blend;
        const floatY = (Math.cos(phase * teamMotion.float.verticalSpeedRatio) + Math.cos(jointPhase * teamMotion.float.verticalSpeedRatio) * variation) * teamMotion.float.y * blend;
        node.x += floatX - node.floatX; node.y += floatY - node.floatY;
        node.floatX = floatX; node.floatY = floatY;
      });
      if (drag) advanceDrag();
      updateLinkLengths(dt);
      solveLinks();
      nodes.forEach((node) => {
        if ((node.x <= node.minX + teamMotion.physics.contactTolerancePx && node.vx < 0) || (node.x >= node.maxX - teamMotion.physics.contactTolerancePx && node.vx > 0)) node.vx *= -teamMotion.walls.bounce;
        if ((node.y <= node.minY + teamMotion.physics.contactTolerancePx && node.vy < 0) || (node.y >= node.maxY - teamMotion.physics.contactTolerancePx && node.vy > 0)) node.vy *= -teamMotion.walls.bounce;
      });
      // Share momentum along connections, allowing their joints to turn freely.
      for (let pass = 0; pass < teamMotion.physics.momentumIterations; pass++) edges.forEach((edge) => {
        if (!edge.length) return;
        const a = edge.from, b = edge.to, dx = b.x - a.x, dy = b.y - a.y;
        const weightA = drag?.node === a ? 0 : inverseMass(a), weightB = drag?.node === b ? 0 : inverseMass(b);
        const squareLength = dx * dx + dy * dy;
        if (!squareLength) return;
        const impulse = ((b.vx - a.vx) * dx + (b.vy - a.vy) * dy) / squareLength / (weightA + weightB);
        a.vx += impulse * dx * weightA; a.vy += impulse * dy * weightA;
        b.vx -= impulse * dx * weightB; b.vy -= impulse * dy * weightB;
      });
    }
    function tick(time, deltaMs) {
      if (!active || destroyed) return;
      if (geometryDirty && !measure()) return;
      const dt = Math.min(deltaMs, teamMotion.physics.maxFrameMs) / 1000;
      const speed = Math.max(...nodes.map((node) => Math.hypot(node.vx, node.vy)));
      const steps = Math.max(1, Math.ceil(dt * teamMotion.physics.stepsPerSecond), Math.ceil(speed * dt / motionStep));
      for (let index = 0; index < steps; index++) step(dt / steps);
      paint();
      syncActivity();
    }

    // PHOTO HOVER — inner clip/image plus connected parents; centers remain anchored.
    function setHover(node, immediate = false, fadeDuration = teamMotion.hover.fadeDuration, fadeEase = teamMotion.hover.fadeEase) {
      clearTimeout(hoverReleaseTimer); hoverReleaseTimer = null;
      if (hovered === node) return;
      releasedHover = null;
      const previous = hovered ? connectedTo(hovered) : new Set();
      const next = node ? connectedTo(node) : new Set();
      hovered = node;
      const controls = teamMotion.hover, instant = immediate || reducedMotion.matches;
      new Set([...previous, ...next]).forEach((member) => {
        const active = next.has(member);
        const scaleTargets = [member.element, member.clip, member.image].filter(Boolean);
        if (scaleTargets.length) gsap.to(scaleTargets, {
          scale: (_index, target) => target === member.element
            ? member.parentScale * (active && member !== node ? controls.connectedParentScale : 1)
            : target === member.clip
            ? member.clipScale * (active ? controls.clipScale : 1)
            : member.imageScale * (active ? controls.imageScale : 1),
          duration: instant ? 0 : controls.duration, ease: controls.ease, overwrite: "auto",
        });
        if (member.image) {
          gsap.to(member.image, { opacity: active ? controls.revealedOpacity : member.imageOpacity,
            duration: instant ? 0 : fadeDuration, ease: fadeEase, overwrite: "auto" });
        }
      });
    }
    $header.on(`pointerenter${namespace}`, "[team-profile-node]", function (event) {
      const node = byElement.get(this);
      if (!node?.draggable || event.originalEvent?.pointerType === "touch") return;
      if (drag || (hoverReleaseTimer && hovered === node)) return;
      if (geometryDirty && !measure()) return;
      setHover(node);
    }).on(`pointerleave${namespace}`, "[team-profile-node]", function () {
      if (!drag && !touchHold && !hoverReleaseTimer && hovered === byElement.get(this)) {
        if (releasedHover === hovered) setHover(null, false, teamMotion.hover.releaseFadeDuration, teamMotion.hover.releaseFadeEase);
        else setHover(null);
      }
    });

    // POINTER DRAG — direct movement; only the last short motion sets the throw.
    function releaseReveal(node, touch = false) {
      releasedHover = node;
      clearTimeout(hoverReleaseTimer);
      hoverReleaseTimer = setTimeout(() => {
        hoverReleaseTimer = null;
        if (!destroyed && !drag && !touchHold && hovered === node && (touch || !node.element.matches(":hover"))) {
          setHover(null, false, teamMotion.hover.releaseFadeDuration, teamMotion.hover.releaseFadeEase);
        }
      }, teamMotion.hover.releaseHoldSeconds * 1000);
    }
    function moveDrag(event) {
      if (!drag || event.pointerId !== drag.pointerId) return;
      if (performance.now() >= drag.releaseAt) { finishDrag(true); return; }
      const rect = header.getBoundingClientRect();
      const x = clamp((event.clientX - rect.left) / scaleX - drag.offsetX, drag.node.minX, drag.node.maxX);
      const y = clamp((event.clientY - rect.top) / scaleY - drag.offsetY, drag.node.minY, drag.node.maxY);
      const now = performance.now();
      const previous = drag.samples[drag.samples.length - 1];
      if (x !== previous.x || y !== previous.y) {
        drag.x = x; drag.y = y; drag.pending = true;
        drag.lastMove = now;
        drag.samples.push({ x, y, time: now });
        // Keep at least one velocity interval when a slow frame delays an event.
        while (drag.samples.length > 2 && drag.samples[0].time < now - teamMotion.drag.sampleMs) drag.samples.shift();
      }
      paintDirty = true; syncActivity();
      event.preventDefault();
    }
    function finishDrag(throwIt = false) {
      if (!drag) return;
      const current = drag, node = current.node;
      clearTimeout(current.releaseTimer);
      // Include the final pointer position before releasing the pinned joint.
      if (!destroyed) step(0);
      drag = null;
      let vx = 0, vy = 0;
      const samples = current.samples, first = samples[0], last = samples[samples.length - 1];
      if (throwIt && !reducedMotion.matches && performance.now() - current.lastMove < teamMotion.drag.releasePauseMs && last.time > first.time) {
        const seconds = (last.time - first.time) / 1000;
        vx = (last.x - first.x) / seconds * teamMotion.drag.velocityMultiplier;
        vy = (last.y - first.y) / seconds * teamMotion.drag.velocityMultiplier;
        const speed = Math.hypot(vx, vy), cap = Math.min(1, teamMotion.drag.maxSpeed / speed);
        vx *= cap; vy *= cap;
      }
      node.vx = vx; node.vy = vy;
      current.members.forEach((member) => {
        if (!throwIt) member.vx = member.vy = 0;
        member.blend = member.floatX = member.floatY = 0;
      });
      node.element.style.cursor = "grab";
      if (!destroyed && throwIt) {
        setHover(node);
        if (!touchHold) releaseReveal(node, current.pointerType === "touch");
      } else if (!destroyed) setHover(null);
      if (node.element.hasPointerCapture?.(current.pointerId)) node.element.releasePointerCapture(current.pointerId);
      paintDirty = true; syncActivity();
    }
    $header.on(`pointerdown${namespace}`, "[team-profile-node]", function (event) {
      const original = event.originalEvent || event, node = byElement.get(this);
      if (!node?.draggable || drag || original.button !== 0 || original.isPrimary === false || !visible || document.hidden) return;
      if (geometryDirty && !measure()) return;
      const rect = header.getBoundingClientRect(), now = performance.now();
      const members = connectedTo(node);
      node.vx = node.vy = 0;
      setHover(node);
      if (original.pointerType === "touch") touchHold = { node, pointerId: original.pointerId };
      drag = { node, members, x: node.x, y: node.y, pending: false, appliedAt: now, pointerId: original.pointerId,
        pointerType: original.pointerType,
        releaseAt: now + teamMotion.drag.holdSeconds * 1000,
        offsetX: (original.clientX - rect.left) / scaleX - node.x,
        offsetY: (original.clientY - rect.top) / scaleY - node.y,
        samples: [{ x: node.x, y: node.y, time: now }], lastMove: now };
      node.element.style.cursor = "grabbing";
      try { node.element.setPointerCapture(original.pointerId); } catch {}
      const current = drag;
      current.releaseTimer = setTimeout(() => { if (drag === current) finishDrag(true); }, teamMotion.drag.holdSeconds * 1000);
      event.preventDefault(); syncActivity();
    }).on(`dragstart${namespace}`, "[team-profile-node]", (event) => event.preventDefault())
      .on(`lostpointercapture${namespace}`, "[team-profile-node]", (event) => {
        if (event.originalEvent?.pointerId === drag?.pointerId) finishDrag();
      });
    $(document).on(`pointermove${namespace}`, (event) => moveDrag(event.originalEvent || event))
      .on(`pointerup${namespace} pointercancel${namespace}`, (event) => {
        const original = event.originalEvent || event;
        const held = original.pointerId === touchHold?.pointerId ? touchHold : null;
        if (held) touchHold = null;
        if (original.pointerId === drag?.pointerId) {
          if (event.type === "pointerup") moveDrag(original);
          finishDrag(event.type === "pointerup");
        }
        if (held) {
          if (event.type === "pointerup") releaseReveal(held.node, true);
          else setHover(null);
        }
      });
    $(window).on(`blur${namespace}`, () => { touchHold = null; finishDrag(); setHover(null, true); });

    // LIFECYCLE — no off-screen frames; desktop cleanup restores native artwork.
    function syncActivity() {
      const shouldRun = !destroyed && visible && !document.hidden &&
        (!reducedMotion.matches || drag || paintDirty || geometryDirty);
      if (Boolean(shouldRun) === active) return;
      active = Boolean(shouldRun);
      if (active) gsap.ticker.add(tick);
      else gsap.ticker.remove(tick);
    }
    function invalidateGeometry() { touchHold = null; finishDrag(); geometryDirty = paintDirty = true; syncActivity(); }
    function visibilityChanged() {
      if (document.hidden) { touchHold = null; finishDrag(); setHover(null, true); }
      else geometryDirty = true;
      syncActivity();
    }
    function motionChanged() {
      nodes.forEach((node) => { node.vx = node.vy = node.blend = node.floatX = node.floatY = 0; });
      paintDirty = true; syncActivity();
    }
    const observer = window.IntersectionObserver && new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) { touchHold = null; finishDrag(); setHover(null, true); }
      else geometryDirty = true;
      syncActivity();
    });
    if (observer) observer.observe(boundary);
    const resizeObserver = window.ResizeObserver && new ResizeObserver(invalidateGeometry);
    if (resizeObserver) {
      resizeObserver.observe(header);
      if (boundary !== header) resizeObserver.observe(boundary);
      if (layout !== boundary && layout !== header) resizeObserver.observe(layout);
      $nodes.each(function () { resizeObserver.observe(this); });
      $content.each(function () { resizeObserver.observe(this); });
    }
    $(window).on(`resize${namespace}`, invalidateGeometry);
    document.addEventListener("visibilitychange", visibilityChanged);
    reducedMotion.addEventListener("change", motionChanged);
    if (document.fonts) document.fonts.ready.then(() => { if (!destroyed) invalidateGeometry(); });
    syncActivity();
    cleanups.push(() => {
      destroyed = true; finishDrag(); syncActivity();
      clearTimeout(hoverReleaseTimer);
      if (observer) observer.disconnect();
      if (resizeObserver) resizeObserver.disconnect();
      $header.off(namespace); $(document).off(namespace); $(window).off(namespace);
      document.removeEventListener("visibilitychange", visibilityChanged);
      reducedMotion.removeEventListener("change", motionChanged);
      if (layer) layer.remove();
      gsap.killTweensOf(hoverElements);
      gsap.set(hoverElements, { clearProps: "transform,opacity" });
      restoreHover();
      restoreCopy();
      restoreNodes(); restoreSvgs();
    });
  });
  return () => {
    cleanups.forEach((cleanup) => cleanup());
    addedHooks.forEach(([element, name]) => element.removeAttribute(name));
  };
}


function flexGrowAnimation() {
  const $blocks = $("[flex-grow-block]");
  if (!$blocks.length || !window.gsap) return null;

  // GALLERY CONTROLS — growth/active spacing, copy fade, and mobile expansion in seconds.
  const galleryMotion = {
    grow: {
      start: 0,
      active: 1,
      inactive: 0,
      duration: 0.4,
      ease: "power1.inOut",
    },
    copy: {
      active: 1,
      inactive: 0,
      hide: { duration: 0.2, ease: "power1.in" },
      reveal: { delay: 0, duration: 0.2, ease: "power1.in" },
    },
    mobile: {
      start: 0,
      media: "(max-width: 991px)",
      instant: true,
      imageAspectRatio: 2,
      imageGapRem: 1,
      duration: 0.3,
      ease: "power1.in",
    },
  };
  const cleanups = [];
  const refreshers = [];
  let resizeFrame = null;
  let viewportWidth = window.innerWidth;
  let destroyed = false;

  $blocks.each(function () {
    const items = $(this)
      .children("[flex-grow-item]")
      .toArray()
      .map((element) => {
        const $item = $(element);
        const $image = $item.children("[flex-grow-item-img]").first();
        if (!$image.length) return null;

        const $content = $item.children("[flex-grow-item-content]").first();
        const $title = $content.children("[text-grow-item-title]").first();
        const $copy = $content.find("[flex-grow-item-copy]");
        const $art = $image.children("[img-abs]");
        return { $item, $image, $art, $content, $title, $copy };
      })
      .filter(Boolean);
    if (!items.length) return;

    const $growTargets = $(items.map(({ $item }) => $item[0]));
    const $imageTargets = $(items.map(({ $image }) => $image[0]));
    const $copyTargets = $(items.flatMap(({ $copy }) => $copy.toArray()));
    const $contentTargets = $(items.flatMap(({ $content }) => $content.toArray()));
    const originalStates = [];
    const growStyles = [
      ...rememberStyles($growTargets.add($imageTargets), ["flex-grow"]),
      ...rememberStyles($growTargets, ["column-gap"]),
      ...rememberStyles($contentTargets, ["min-width"]),
    ];
    const mobileStyles = [
      ...rememberStyles($contentTargets, ["height"]),
      ...rememberStyles($(items.map(({ $image }) => $image[0])), ["height", "margin-top"]),
    ];
    let mobile = window.matchMedia(galleryMotion.mobile.media).matches;
    let activeItem = null;
    let timeline = null;

    function rememberStyles($elements, properties) {
      return $elements.toArray().flatMap((element) => properties.map((property) => ({
        element,
        property,
        value: element.style.getPropertyValue(property),
        priority: element.style.getPropertyPriority(property),
      })));
    }

    function restoreStyles(styles) {
      styles.forEach(({ element, property, value, priority }) => {
        if (value) element.style.setProperty(property, value, priority);
        else element.style.removeProperty(property);
      });
    }

    function rememberElements($elements, attributes) {
      $elements.each(function () {
        const $element = $(this);
        originalStates.push({
          $element,
          active: $element.hasClass("active"),
          attributes: Object.fromEntries(attributes.map((name) => [name, $element.attr(name)])),
        });
      });
    }

    function sizeImageArtwork() {
      if (!items.some(({ $art }) => $art.length)) return;
      const selected = activeItem;
      // Intrinsic closed widths differ (01 versus 04). Measure each fully open
      // pane before paint, only on init/fonts/resize; never during its animation.
      items.forEach((entry) => {
        const { $image, $art } = entry;
        if (!mobile) activateItem(entry, true);
        $art.css({
          "--gallery-image-width": mobile ? "100%" : `${$image.width()}px`,
          "--gallery-image-height": mobile ? `${$image.width() / galleryMotion.mobile.imageAspectRatio}px` : "100%",
        });
      });
      if (!mobile) activateItem(selected, true);
    }

    function activateItem(item, immediate = false) {
      if (activeItem === item && !immediate) return;
      immediate = immediate || (mobile && galleryMotion.mobile.instant);
      activeItem = item;
      if (timeline) timeline.kill();

      const currentSizes = mobile && !immediate ? items.map(({ $content, $image }) => ({
        content: $content.outerHeight() || 0,
        image: $image.outerHeight() || 0,
        gap: parseFloat($image.css("margin-top")) || 0,
      })) : null;

      items.forEach((entry) => {
        const active = entry === item;
        entry.$item.toggleClass("active", active).attr("aria-expanded", String(active));
        entry.$image.toggleClass("active", active);
        entry.$copy.toggleClass("active", active);
        entry.$content.toggleClass("flex-grow-content-open", active);
      });

      const grow = (_, element) =>
        $(element).hasClass("active") ? galleryMotion.grow.active : galleryMotion.grow.inactive;
      const visibility = (_, element) =>
        $(element).hasClass("active") ? galleryMotion.copy.active : galleryMotion.copy.inactive;

      // Fade first, resize with hidden copy, then reveal at the final width.
      const resizeMotion = mobile ? galleryMotion.mobile : galleryMotion.grow;
      const resizeStart = ($copyTargets.length ? galleryMotion.copy.hide.duration : 0) + resizeMotion.start;
      const revealStart = resizeStart + resizeMotion.duration + galleryMotion.copy.reveal.delay;
      if (!immediate) {
        timeline = gsap.timeline();
        if ($copyTargets.length) timeline.to($copyTargets, {
          autoAlpha: galleryMotion.copy.inactive,
          ...galleryMotion.copy.hide,
          overwrite: "auto",
        }, 0);
      }

      if (mobile) {
        // Measure natural text wrapping, then restore the current frame before tweening.
        if ($contentTargets.length) gsap.set($contentTargets, { height: "auto" });
        const targetSizes = items.map(({ $image, $title, $copy }, index) => ({
          content: Math.max($title.outerHeight(true) || 0, items[index] === item ? $copy.outerHeight(true) || 0 : 0),
          image: items[index] === item ? $image.outerWidth() / galleryMotion.mobile.imageAspectRatio : 0,
          gap: items[index] === item ? galleryMotion.mobile.imageGapRem * parseFloat(getComputedStyle(document.documentElement).fontSize) : 0,
        }));

        items.forEach(({ $content, $image }, index) => {
          const target = targetSizes[index];
          if (immediate) {
            if ($content.length) gsap.set($content, { height: target.content });
            gsap.set($image, { height: target.image, marginTop: target.gap });
            return;
          }

          const current = currentSizes[index];
          if ($content.length) gsap.set($content, { height: current.content });
          gsap.set($image, { height: current.image, marginTop: current.gap });
          const timing = {
            duration: galleryMotion.mobile.duration,
            ease: galleryMotion.mobile.ease,
            overwrite: "auto",
          };
          if ($content.length) timeline.to($content, { height: target.content, ...timing }, resizeStart);
          timeline.to($image, { height: target.image, marginTop: target.gap, ...timing }, resizeStart);
        });
      } else {
        const timing = {
          duration: galleryMotion.grow.duration,
          ease: galleryMotion.grow.ease,
          overwrite: "auto",
        };
        items.forEach((entry) => {
          // Read the new state's native Webflow spacing, then restore the current
          // frame before tweening. Widths and padding stay authored in Webflow.
          const current = [
            ...rememberStyles(entry.$item, ["column-gap"]),
            ...rememberStyles(entry.$content, ["min-width"]),
          ];
          current.forEach(({ element, property }) => element.style.removeProperty(property));
          const itemSpacing = {
            flexGrow: grow(0, entry.$item[0]),
            columnGap: entry.$item.css("column-gap"),
          };
          const contentSpacing = {
            minWidth: entry.$content.css("min-width"),
          };
          restoreStyles(current);
          if (immediate) {
            gsap.set(entry.$item, itemSpacing);
            gsap.set(entry.$content, contentSpacing);
          } else {
            timeline.to(entry.$item, { ...itemSpacing, ...timing }, resizeStart);
            timeline.to(entry.$content, { ...contentSpacing, ...timing }, resizeStart);
          }
        });
      }

      if ($copyTargets.length) {
        if (immediate) gsap.set($copyTargets, { autoAlpha: visibility });
        else if (item) {
          timeline.to(item.$copy, {
            autoAlpha: galleryMotion.copy.active,
            duration: galleryMotion.copy.reveal.duration,
            ease: galleryMotion.copy.reveal.ease,
            overwrite: "auto",
          }, revealStart);
        }
      }
    }

    const initialItem = items.find(({ $item }) => $item.hasClass("active")) ||
      items.find(({ $image }) => $image.hasClass("active")) || items[0];

    items.forEach((item) => {
      rememberElements(item.$item, ["style", "role", "tabindex", "aria-expanded"]);
      rememberElements(item.$image.add(item.$art).add(item.$content).add(item.$copy), ["style", "class"]);
      item.$item.attr({ role: "button", tabindex: "0" });
      item.$item
        .off(".flexGrowAnimation")
        .on("mouseenter.flexGrowAnimation focusin.flexGrowAnimation click.flexGrowAnimation", () => {
          activateItem(item);
        })
        .on("keydown.flexGrowAnimation", function (event) {
          if (event.target !== this || (event.key !== "Enter" && event.key !== " ")) return;
          event.preventDefault();
          activateItem(item);
        });
    });

    if (!mobile) gsap.set($imageTargets, { flexGrow: 1 });
    activateItem(initialItem, true);
    sizeImageArtwork();

    refreshers.push(() => {
      const nextMobile = window.matchMedia(galleryMotion.mobile.media).matches;
      if (timeline) timeline.kill();
      if (nextMobile !== mobile) {
        restoreStyles(mobile ? mobileStyles : growStyles);
        mobile = nextMobile;
      }
      if (!mobile) gsap.set($imageTargets, { flexGrow: 1 });
      activateItem(activeItem, true);
      sizeImageArtwork();
    });

    cleanups.push(() => {
      if (timeline) timeline.kill();
      items.forEach(({ $item }) => $item.off(".flexGrowAnimation"));
      originalStates.forEach(({ $element, active, attributes }) => {
        $element.toggleClass("active", active);
        Object.entries(attributes).forEach(([name, value]) => {
          if (value === undefined) $element.removeAttr(name);
          else $element.attr(name, value);
        });
      });
    });
  });

  if (!cleanups.length) return null;

  function scheduleRefresh(force = false) {
    if (destroyed || resizeFrame !== null || (!force && window.innerWidth === viewportWidth)) return;
    resizeFrame = window.requestAnimationFrame(() => {
      resizeFrame = null;
      if (destroyed) return;
      viewportWidth = window.innerWidth;
      refreshers.forEach((refresh) => refresh());
    });
  }

  function refreshOnResize() {
    scheduleRefresh();
  }

  window.addEventListener("resize", refreshOnResize);
  if (window.document?.fonts?.ready) {
    window.document.fonts.ready.then(() => scheduleRefresh(true));
  }

  return () => {
    destroyed = true;
    window.removeEventListener("resize", refreshOnResize);
    if (resizeFrame !== null) window.cancelAnimationFrame(resizeFrame);
    cleanups.forEach((cleanup) => cleanup());
  };
}

function dropTextAnimation() {
  const $layouts = $("[drop-text-layout]");
  if (!$layouts.length || !window.gsap || !window.ScrollTrigger) return null;

  gsap.registerPlugin(ScrollTrigger);

  // DROP-TEXT CONTROLS — separate trigger, expansion, opacity, and settling.
  const rippleControls = {
    trigger: { start: "top 50%" },
    fade: { start: 0, duration: 0.95, ease: "power2.out", stagger: 0.09 },
    expand: {
      start: 0,
      startScale: 0.08,
      endScale: (index) => 1.1 - index * 0.3,
      duration: 0.95,
      stagger: 0.09,
      ease: "power2.out",
    },
    settle: {
      opacity: 0.7,
      blur: "1.2rem",
      shadow:
        "0 0 2.4rem 1.3rem rgba(137, 62, 213, 0.35), inset 0 0 2.4rem 1.3rem rgba(137, 62, 213, 0.25)",
      start: 0.05,
      duration: 1.15,
      ease: "power1.out",
    },
  };
  const media = gsap.matchMedia();
  media.add({ mobile: "(max-width: 991px)", desktop: "(min-width: 992px)" }, context => {
    const cleanups = [];
    $layouts.each(function () {
      // The mobile homepage outro uses one crossfade, without the blurred ripple animation.
      if (context.conditions.mobile && $(this).closest("[drop-outro]").length) return;
      const $rings = $(this).find("[drop-text-ripple]");
      if (!$rings.length) return;

      const rippleTimeline = rippleAnimation($rings, {
        ...rippleControls.expand,
        fade: rippleControls.fade,
        settle: rippleControls.settle,
      });
      if (!rippleTimeline) return;

      const trigger = ScrollTrigger.create({
        trigger: this,
        start: rippleControls.trigger.start,
        onLeave: () => rippleTimeline.progress(1).pause(),
        onEnter: () => rippleTimeline.play(),
        onLeaveBack: () => rippleTimeline.reverse(),
      });

      cleanups.push(() => {
        trigger.kill();
        rippleTimeline.kill();
        gsap.set($rings, {
          clearProps: "transform,opacity,visibility,filter,box-shadow",
        });
      });
    });

    return () => cleanups.forEach((cleanup) => cleanup());
  });
  return () => media.revert();
}

function homeOutroAnimation() {
  if (!window.gsap || !window.ScrollTrigger) return null;
  // Both timelines follow the native sticky section; durations are scroll fractions.
  const motion = {
    mobile: {
      background: { start: 0.15, duration: 0.6, ease: "power1.in" },
      drop: { start: 0.15, duration: 0.4, ease: "power1.in" },
      hold: { start: 0.75, duration: 0.25 },
    },
    scroll: { viewportDistance: 0.5 },
    brackets: { start: 0.02, duration: 0.16, distance: 1.2, ease: "power1.in" },
    drop: { start: 0.06, duration: 0.18, ease: "power1.in" },
    clip: { start: 0.18, duration: 0.4, ease: "none", mobileTextSwitch: 0.55 },
    lineRetract: { start: 0.64, duration: 0.26, ease: "power1.in" },
    dropLeave: { start: 0.78, duration: 0.12, ease: "power1.in" },
  };
  const cleanups = [], media = gsap.matchMedia();
  media.add({ mobile: "(max-width: 991px)", desktop: "(min-width: 992px)",
    reduced: "(prefers-reduced-motion: reduce)" }, context => {
    const mobile = context.conditions.mobile, reduced = context.conditions.reduced;
    $("[drop-outro]").each(function () {
      const section = this, layout = section.querySelector("[drop-text-layout]");
      const dark = section.querySelector("[drop-outro-dark]");
      const gradient = section.querySelector("[drop-outro-gradient]");
      const line = section.querySelector("[drop-outro-line]");
      const mark = section.querySelector(".drop-text-mark");
      const left = mark?.querySelector(".drop-text-bracket-left");
      const right = mark?.querySelector(".drop-text-bracket-right");
      const droplet = mark?.querySelector(".drop-text-droplet");
      const rings = section.querySelector(".drop-text-ripples");
      const copy = section.querySelector(".drop-text-content");
      const artwork = section.querySelector(".drop-text-artwork");
      if (!layout || !dark || !gradient || !line || !mark) return;
      const restore = rememberAttributes($(section).add(layout).add(dark).add(gradient).add(line)
        .add(left).add(right).add(droplet).add(rings).add(copy).add(artwork), ["style"]);
      if (mobile && artwork && copy) {
        // Webflow owns the sticky frame, scroll runway, artwork and button positions.
        gsap.set(gradient, { autoAlpha: 0 });
        gsap.set(dark, { opacity: 0, clipPath: "none" });
        gsap.set($(line).add(rings), { autoAlpha: 0 });
        const fade = motion.mobile.background, drop = motion.mobile.drop;
        const timeline = gsap.timeline({ paused: true })
          .to(dark, { opacity: 1, duration: fade.duration, ease: fade.ease }, fade.start)
          .to($(left).add(right).add(droplet), { autoAlpha: 0, duration: drop.duration, ease: drop.ease }, drop.start)
          .to(gradient, { autoAlpha: 1, duration: drop.duration, ease: drop.ease }, drop.start)
          .to(copy, { color: "#ffffff", duration: fade.duration, ease: fade.ease }, fade.start)
          .to(dark, { opacity: 1, duration: motion.mobile.hold.duration, ease: "none" }, motion.mobile.hold.start);
        let trigger;
        if (reduced) {
          gsap.set(section, { height: "100dvh" });
          gsap.set(layout, { position: "relative" });
          timeline.progress(1);
        } else {
          trigger = ScrollTrigger.create({
            trigger: section, start: "top top", end: "bottom bottom",
            animation: timeline, scrub: true, invalidateOnRefresh: true,
          });
        }
        cleanups.push(() => { trigger?.kill(); timeline.kill(); restore(); });
        return;
      }
      const clip = { progress: 0 };
      let clipWidth = layout.clientWidth, clipHeight = layout.clientHeight, renderedProgress = -1;
      function clipPath(progress) {
        if (progress <= 0) return "inset(0 100% 0 0)";
        if (progress >= 1) return "inset(0)";
        const p = 1 - progress, width = clipWidth, height = clipHeight;
        const x = width / 2, y = height / 2, half = Math.max(width, height);
        const point = (a, b) => `${a}px ${b}px`, centre = point(x, y);
        const ray = angle => {
          const dx = Math.cos(angle), dy = Math.sin(angle), distance = half / Math.max(Math.abs(dx), Math.abs(dy));
          return point(x + dx * distance, y + dy * distance);
        };
        const upper = ray(-Math.PI * p), lower = ray(Math.PI * p);
        const corners = p <= 0.25
          ? [point(x + half, y - half), point(x - half, y - half), point(x - half, y + half), point(x + half, y + half)]
          : p <= 0.75 ? [upper, point(x - half, y - half), point(x - half, y + half), lower]
          : [upper, upper, lower, lower];
        return `polygon(${[centre, upper, ...corners, lower, centre].join(",")})`;
      }
      const draw = () => {
        if (renderedProgress === clip.progress) return;
        renderedProgress = clip.progress;
        dark.style.opacity = mobile ? String(clip.progress) : "1";
        dark.style.clipPath = mobile ? "none" : clipPath(clip.progress);
        if (mobile && copy) copy.style.color = clip.progress < motion.clip.mobileTextSwitch ? "#111111" : "#ffffff";
      };
      const measureClip = () => {
        clipWidth = layout.clientWidth; clipHeight = layout.clientHeight;
        renderedProgress = -1; draw();
      };
      gsap.set(gradient, { autoAlpha: 0 }); gsap.set(line, { autoAlpha: 1, scaleX: 1 });
      draw();
      const timeline = gsap.timeline({ paused: true });
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      timeline.to(left, { x: -motion.brackets.distance * rem, autoAlpha: 0,
        duration: motion.brackets.duration, ease: motion.brackets.ease }, motion.brackets.start);
      timeline.to(right, { x: motion.brackets.distance * rem, autoAlpha: 0,
        duration: motion.brackets.duration, ease: motion.brackets.ease }, motion.brackets.start);
      timeline.to(droplet, { autoAlpha: 0, duration: motion.drop.duration, ease: motion.drop.ease }, motion.drop.start);
      timeline.to(gradient, { autoAlpha: 1, duration: motion.drop.duration, ease: motion.drop.ease }, motion.drop.start);
      timeline.to(rings, { opacity: 0, duration: motion.drop.duration, ease: motion.drop.ease }, motion.drop.start);
      timeline.to(clip, { progress: 1, duration: motion.clip.duration, ease: motion.clip.ease, onUpdate: draw }, motion.clip.start);
      timeline.to(line, { scaleX: 0, duration: motion.lineRetract.duration, ease: motion.lineRetract.ease }, motion.lineRetract.start);
      timeline.to(gradient, { autoAlpha: 0, duration: motion.dropLeave.duration, ease: motion.dropLeave.ease }, motion.dropLeave.start);
      let trigger, prepare;
      if (reduced) {
        section.style.height = "100dvh"; layout.style.position = "relative";
        timeline.progress(1); draw();
      // The sticky frame releases before the line retracts, bringing the FAQ in beneath it.
      } else {
        // Prepare only the approaching section, without retaining an offscreen render layer.
        prepare = ScrollTrigger.create({ trigger: section, start: "top 150%", end: "bottom top",
          onToggle: self => { dark.style.willChange = self.isActive ? (mobile ? "opacity" : "clip-path") : "auto"; } });
        trigger = ScrollTrigger.create({ trigger: section, start: "top top", end: () => `+=${layout.clientHeight * motion.scroll.viewportDistance}`,
          animation: timeline, scrub: true, invalidateOnRefresh: true, onRefresh: measureClip });
      }
      cleanups.push(() => { prepare?.kill(); trigger?.kill(); timeline.kill(); restore(); });
    });
    return () => { cleanups.splice(0).forEach(cleanup => cleanup()); };
  });
  return () => media.revert();
}


function rippleAnimation(
  $rings = $("[ripple-ring]"),
  {
    start = 0,
    startScale = 0.08,
    endScale = 1,
    startOpacity = 0.42,
    duration = 1.6,
    stagger = 0.16,
    ease = "power2.out",
    fade = null,
    settle = null,
  } = {}
) {
  if (!$rings.length || !window.gsap) return null;

  gsap.set($rings, { scale: startScale, autoAlpha: 0 });

  const rippleTimeline = gsap.timeline({ paused: true });

  rippleTimeline.fromTo(
    $rings,
    {
      scale: startScale,
    },
    {
      scale: endScale,
      duration,
      stagger,
      ease,
      immediateRender: false,
    },
    start
  );
  const fadeMotion = { start, duration, ease, stagger, ...fade };
  rippleTimeline.fromTo($rings, { autoAlpha: settle ? 0 : startOpacity }, {
    autoAlpha: settle ? settle.opacity : 0, duration: fadeMotion.duration,
    ease: fadeMotion.ease, stagger: fadeMotion.stagger, immediateRender: false,
  }, fadeMotion.start);

  if (settle) {
    // Capture Webflow's resting styles so replay restores the original water rings.
    const ringStyles = $rings.toArray().map((ring) => {
      const styles = getComputedStyle(ring);
      return {
        filter: styles.filter === "none" ? "blur(0rem)" : styles.filter,
        shadow: styles.boxShadow,
      };
    });

    rippleTimeline.fromTo(
      $rings,
      {
        filter: (index) => ringStyles[index].filter,
        boxShadow: (index) => ringStyles[index].shadow,
      },
      {
        filter: `blur(${settle.blur})`,
        boxShadow: settle.shadow,
        duration: settle.duration,
        stagger,
        ease: settle.ease,
        immediateRender: false,
      },
      settle.start
    );
  }

  return rippleTimeline;
}

function navigationDropdowns() {
  const $roots = $("[nav-menu-root]");
  if (!$roots.length || !window.gsap) return null;

  // NAVIGATION CONTROLS — native Webflow panels, seconds for every timing.
  const menuMotion = {
    reveal: { duration: 0.2, ease: "power1.out", y: -6 },
    hide: { duration: 0.15, ease: "power1.in", y: -4 },
    leaveDelay: 0.12,
    open: { backgroundColor: "#ffffff", color: "#111111", radius: "2rem" },
  };
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const desktopMenu = window.matchMedia("(min-width: 1151px)");
  const cleanups = [];

  $roots.each(function (index) {
    const root = this, $root = $(root), ns = `.navDropdown${index}`;
    const $triggers = $root.find("[nav-dropdown-trigger]");
    const $panels = $root.find("[nav-dropdown]");
    const restore = rememberAttributes($root.add($panels).add($triggers),
      ["style", "class", "id", "aria-controls", "aria-expanded", "aria-hidden", "inert"]);
    let active = null, leaveTimer = null, restingStyle = null;
    const surfaceProperties = ["background-color", "color", "border-top-left-radius", "border-top-right-radius", "border-bottom-left-radius", "border-bottom-right-radius"];
    const cancelLeave = () => { clearTimeout(leaveTimer); leaveTimer = null; };

    $panels.each(function (i) {
      this.id = `nav-panel-${index}-${i}`;
      this.inert = true;
      $(this).attr("aria-hidden", "true");
      const key = $(this).attr("nav-dropdown");
      $triggers.filter((_, el) => $(el).attr("nav-dropdown-trigger") === key)
        .attr({ "aria-controls": this.id, "aria-expanded": "false" });
    });

    function hidePanel(panel) {
      panel.inert = true;
      $(panel).attr("aria-hidden", "true");
      gsap.to(panel, { autoAlpha: 0, y: menuMotion.hide.y, overwrite: true,
        duration: reduced.matches ? 0 : menuMotion.hide.duration, ease: menuMotion.hide.ease,
        onComplete: () => gsap.set(panel, { display: "none" }) });
    }

    function close(returnFocus = false) {
      cancelLeave();
      if (!active) return;
      const previous = active;
      active = null;
      $triggers.removeClass("is-active").attr("aria-expanded", "false");
      $(previous.trigger).triggerHandler("mouseleave.lineHover");
      hidePanel(previous.panel);
      if (restingStyle) surfaceProperties.forEach(property => {
        if (restingStyle[property]) root.style.setProperty(property, restingStyle[property]);
        else root.style.removeProperty(property);
      });
      restingStyle = null;
      if (returnFocus) previous.trigger.focus();
    }

    function open(trigger) {
      if (!desktopMenu.matches) return;
      $root.triggerHandler("nav:searchclose");
      cancelLeave();
      if (active?.trigger === trigger) return;
      const key = $(trigger).attr("nav-dropdown-trigger");
      const panel = $panels.filter((_, el) => $(el).attr("nav-dropdown") === key)[0];
      if (!panel) return;
      if (active) hidePanel(active.panel);
      if (!restingStyle) restingStyle = Object.fromEntries(surfaceProperties.map(property =>
        [property, root.style.getPropertyValue(property)]));
      $root.css({ backgroundColor: menuMotion.open.backgroundColor, color: menuMotion.open.color,
        borderTopLeftRadius: menuMotion.open.radius, borderTopRightRadius: menuMotion.open.radius,
        borderBottomLeftRadius: 0, borderBottomRightRadius: 0 });
      $triggers.removeClass("is-active").attr("aria-expanded", "false");
      if (active) $(active.trigger).triggerHandler("mouseleave.lineHover");
      $(trigger).addClass("is-active").attr("aria-expanded", "true");
      $(trigger).triggerHandler("mouseenter.lineHover");
      panel.inert = false;
      $(panel).attr("aria-hidden", "false");
      gsap.killTweensOf(panel);
      gsap.fromTo(panel, { display: "block", autoAlpha: 0, y: menuMotion.reveal.y },
        { autoAlpha: 1, y: 0, duration: reduced.matches ? 0 : menuMotion.reveal.duration,
          ease: menuMotion.reveal.ease, overwrite: true });
      active = { trigger, panel };
    }

    $triggers.on(`pointerenter${ns}`, function (event) {
      if (desktopMenu.matches && event.originalEvent.pointerType === "mouse") open(this);
    }).on(`click${ns}`, function (event) {
      if (!desktopMenu.matches) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      active?.trigger === this ? close() : open(this);
    }).on(`keydown${ns}`, function (event) {
      if (!desktopMenu.matches) return;
      if (event.key !== "ArrowDown" && event.key !== " ") return;
      event.preventDefault();
      open(this);
      if (event.key === "ArrowDown") $(active.panel).find("a[href], button, input").first().trigger("focus");
    });
    $root.on(`pointerenter${ns}`, cancelLeave).on(`pointerleave${ns}`, () => {
      if (!desktopMenu.matches) return;
      cancelLeave();
      leaveTimer = setTimeout(() => close(), menuMotion.leaveDelay * 1000);
    }).on(`keydown${ns}`, event => {
      if (event.key === "Escape" && active) { event.preventDefault(); close(true); }
    }).on(`focusout${ns}`, event => {
      if (!root.contains(event.relatedTarget)) close();
    });
    $root.find("[nav-login-placeholder]").on(`click${ns}`, event => event.preventDefault());
    const $plainLinks = $root.find("a").not($triggers).filter((_, el) => !$(el).closest("[nav-dropdown]").length);
    $plainLinks.on(`pointerenter${ns} focusin${ns}`, () => close());
    $(document).on(`pointerdown${ns}`, event => { if (!root.contains(event.target)) close(); });
    $root.on(`nav:close${ns}`, () => close());
    const breakpointChanged = () => close();
    desktopMenu.addEventListener("change", breakpointChanged);
    $(window).on(`scroll${ns}`, () => { if (desktopMenu.matches) close(); })
      .on(`resize${ns}`, () => { if (desktopMenu.matches) close(); });
    cleanups.push(() => {
      cancelLeave();
      desktopMenu.removeEventListener("change", breakpointChanged);
      gsap.killTweensOf($panels);
      $triggers.add($root).add($plainLinks).add($root.find("[nav-login-placeholder]")).off(ns);
      $(document).add(window).off(ns);
      restore();
    });
  });
  return () => cleanups.forEach(cleanup => cleanup());
}

function navigationSearchPages(root) {
  const groups = new Map(), destinations = new Set(), solutionGroups = new Map();
  const labelKey = label => label.toLowerCase().replace(/^blogs$/, "blog");
  const text = element => element?.textContent.trim().replace(/\s+/g, " ") || "";
  function add(link, category, footer = false) {
    const label = text(link), href = link.getAttribute("href");
    if (!label || !href || /^(javascript:|mailto:|tel:)/i.test(href)) return;
    const placeholder = href === "#";
    if (placeholder && !footer) return;
    const key = placeholder ? null : new URL(href, location.href).href;
    if (key && destinations.has(key)) return;
    if (!groups.has(category)) groups.set(category, []);
    const pages = groups.get(category);
    const existing = pages.find(page => labelKey(page.label) === labelKey(label));
    if (existing) {
      // Keep the footer position when its placeholder has a working nav destination.
      if (!existing.placeholder) return;
      Object.assign(existing, { link, href, key, placeholder });
    } else pages.push({ link, href, key, label, category, placeholder });
    if (key) destinations.add(key);
  }

  // Read the maintained footer order without modifying its links or markup.
  document.querySelectorAll(".footer-menu-list").forEach(list => {
    const category = text(list.querySelector(".footer-list-text"));
    if (!["Platform", "Solutions", "Company", "Resources"].includes(category)) return;
    list.querySelectorAll(".footer-list-link[href]").forEach(link => {
      if (category === "Solutions") {
        const name = `Solutions ${text(link)}`;
        const path = new URL(link.getAttribute("href"), location.href).pathname.replace(/\/$/, "");
        solutionGroups.set(path, name);
        add(link, name, true);
      } else add(link, category, true);
    });
  });

  // Add each detailed page in its current navigation order, including feature links.
  root.querySelectorAll("[nav-dropdown] a[href], [nav-mobile-main] a[href]").forEach(link => {
    if (link.hasAttribute("nav-dropdown-trigger") || link.hasAttribute("nav-login-placeholder") ||
      link.closest(".nav-btns")) return;
    const menu = link.closest("[nav-dropdown]")?.getAttribute("nav-dropdown");
    const path = new URL(link.getAttribute("href"), location.href).pathname.split("/").filter(Boolean)[0];
    const column = text(link.closest(".nav-menu-column")?.querySelector(".nav-menu-group-title"));
    const category = menu === "solutions"
      ? solutionGroups.get(`/${path}`) || `Solutions by ${column || "Product"}`
      : ({ platform: "Platform", company: "Company", support: "Resources" })[menu] ||
        (path === "product" ? "Platform" : "Explore");
    add(link, category);
  });
  return Array.from(groups.values()).flat().filter(page => !page.placeholder);
}

function navigationSearch() {
  if (!window.gsap) return null;
  const motion = {
    field: { width: "8rem", duration: 0.25, ease: "power1.inOut" },
    panel: { duration: 0.2, ease: "power1.in", y: -6 },
  };
  const mobile = window.matchMedia("(max-width: 1150px)");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const cleanups = [];
  $("[nav-menu-root]").each(function (index) {
    const root = this, $root = $(root), ns = `.navSearch${index}`;
    const toggle = root.querySelector("[nav-search-toggle]");
    const input = root.querySelector("[nav-search-input]");
    const field = root.querySelector("[nav-search-field]");
    const control = root.querySelector("[nav-search-control]");
    const panel = root.querySelector("[nav-search-panel]");
    const results = root.querySelector("[nav-search-results]");
    const empty = root.querySelector("[nav-search-empty]");
    const main = root.querySelector("[nav-mobile-main]");
    const back = root.querySelector("[nav-search-back]");
    if (!toggle || !input || !field || !control || !panel || !results || !main) return;
    const restore = rememberAttributes($(root).add(input).add(field).add(toggle).add(panel).add(control),
      ["style", "class", "id", "aria-expanded", "aria-controls", "aria-hidden", "tabindex", "inert"]);
    const originalPosition = document.createComment("navigation search position");
    control.before(originalPosition);
    const surface = ["background-color", "color", "border-top-left-radius", "border-top-right-radius", "border-bottom-left-radius", "border-bottom-right-radius"];
    let opened = false, restingStyle = null, scrollLock = null;
    const entries = [], groups = new Map();
    navigationSearchPages(root).forEach(({ link, href, label, category }) => {
      if (!groups.has(category)) {
        const group = document.createElement("div"), heading = document.createElement("div");
        group.className = "nav-search-group"; heading.className = "text nav-search-heading";
        heading.textContent = category; group.append(heading); results.append(group);
        groups.set(category, group);
      }
      const anchor = document.createElement("a");
      anchor.className = "nav-search-result"; anchor.setAttribute("href", href);
      anchor.textContent = label;
      for (const name of ["target", "rel"]) if (link.hasAttribute(name)) anchor.setAttribute(name, link.getAttribute(name));
      groups.get(category).append(anchor);
      entries.push({ anchor, label: `${category} ${label}`.toLowerCase(), category });
    });
    panel.id = uniqueElementId("navigation-search-results");
    toggle.setAttribute("aria-controls", panel.id);
    input.setAttribute("aria-controls", panel.id);
    input.id = uniqueElementId("navigation-search-input");
    panel.inert = true; panel.setAttribute("aria-hidden", "true");
    function filter() {
      const words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      let count = 0;
      entries.forEach(({anchor, label}) => {
        const match = words.every(word => label.includes(word));
        anchor.hidden = !match; anchor.style.display = match ? "" : "none";
        if (match) count++;
      });
      groups.forEach((group, category) => {
        group.hidden = !entries.some(entry => entry.category === category && !entry.anchor.hidden);
        group.style.display = group.hidden ? "none" : "";
      });
      if (empty) empty.style.display = count ? "none" : "block";
    }
    function lockScroll() {
      // Mobile navigation already owns its body lock; desktop search owns only this one.
      if ($root.hasClass("is-mobile-open") || scrollLock) return;
      const html = document.documentElement, body = document.body;
      scrollLock = { html: html.style.overflow, body: body.style.overflow,
        gutter: html.style.scrollbarGutter, stopped: Boolean(window.lenis?.isStopped) };
      html.style.scrollbarGutter = "stable";
      html.style.overflow = "hidden"; body.style.overflow = "hidden";
      window.lenis?.stop();
    }
    function unlockScroll() {
      if (!scrollLock) return;
      document.documentElement.style.overflow = scrollLock.html;
      document.documentElement.style.scrollbarGutter = scrollLock.gutter;
      document.body.style.overflow = scrollLock.body;
      if (!scrollLock.stopped) window.lenis?.start();
      scrollLock = null;
    }
    function placeControl() {
      if (mobile.matches) main.prepend(control);
      else originalPosition.after(control);
      gsap.set(field, { width: mobile.matches ? "100%" : opened ? motion.field.width : "0rem" });
      input.tabIndex = mobile.matches || opened ? 0 : -1;
    }
    function close(focus = false) {
      if (!opened) return;
      opened = false;
      unlockScroll();
      $root.removeClass("is-search-open");
      toggle.setAttribute("aria-expanded", "false");
      panel.inert = true; panel.setAttribute("aria-hidden", "true");
      gsap.killTweensOf(panel); gsap.set(panel, { display: "none", autoAlpha: 0, y: 0 });
      if (restingStyle) surface.forEach(property => restingStyle[property]
        ? root.style.setProperty(property, restingStyle[property]) : root.style.removeProperty(property));
      restingStyle = null;
      main.inert = false; main.removeAttribute("aria-hidden");
      placeControl();
      if (!mobile.matches) gsap.fromTo(field, { width: motion.field.width },
        { width: "0rem", duration: reduced.matches ? 0 : motion.field.duration, ease: motion.field.ease, overwrite: true });
      input.value = ""; filter();
      if (focus) toggle.focus({ preventScroll: true });
    }
    function open() {
      if (opened) return;
      $root.triggerHandler("nav:close");
      opened = true;
      $root.addClass("is-search-open");
      toggle.setAttribute("aria-expanded", "true");
      restingStyle = Object.fromEntries(surface.map(property => [property, root.style.getPropertyValue(property)]));
      if (mobile.matches) {
        main.inert = true; main.setAttribute("aria-hidden", "true");
        if (back) back.after(control); else panel.prepend(control);
        gsap.set(field, { width: "100%" });
      } else {
        $root.css({ backgroundColor: "#ffffff", color: "#111111", borderTopLeftRadius: "2rem", borderTopRightRadius: "2rem",
          borderBottomLeftRadius: 0, borderBottomRightRadius: 0 });
        gsap.to(field, { width: motion.field.width, duration: reduced.matches ? 0 : motion.field.duration,
          ease: motion.field.ease, overwrite: true });
      }
      input.tabIndex = 0; panel.inert = false; panel.setAttribute("aria-hidden", "false");
      panel.scrollTop = 0; lockScroll();
      gsap.fromTo(panel, { display: "block", autoAlpha: 0, y: mobile.matches ? 0 : motion.panel.y },
        { autoAlpha: 1, y: 0, duration: reduced.matches || mobile.matches ? 0 : motion.panel.duration, ease: motion.panel.ease, overwrite: true });
      filter(); input.focus({ preventScroll: true });
    }
    const unbind = bindControlActivation($(toggle), `navSearchToggle${index}`, () => opened ? close(true) : open());
    const unbindBack = bindControlActivation($(back), `navSearchBack${index}`, () => close(true));
    $(input).on(`focus${ns}`, () => { if (mobile.matches) open(); })
      .on(`input${ns}`, () => { if (!opened) open(); filter(); })
      .on(`keydown${ns}`, event => {
        if (event.key === "ArrowDown") {
          event.preventDefault(); entries.find(entry => !entry.anchor.hidden)?.anchor.focus();
        }
      });
    $(input).closest("form").on(`submit${ns}`, event => { event.preventDefault(); event.stopImmediatePropagation(); });
    $root.on(`nav:close${ns} nav:searchclose${ns}`, () => close())
      .on(`keydown${ns}`, event => { if (event.key === "Escape" && opened) { event.preventDefault(); close(true); } });
    $(document).on(`pointerdown${ns}`, event => { if (opened && !root.contains(event.target)) close(); });
    const resize = () => { close(); placeControl(); };
    mobile.addEventListener("change", resize);
    placeControl(); filter();
    cleanups.push(() => {
      close(); unbind(); unbindBack(); mobile.removeEventListener("change", resize);
      $(input).add($root).add(document).add(window).off(ns); $(input).closest("form").off(ns);
      groups.forEach(group => group.remove()); originalPosition.replaceWith(control);
      gsap.killTweensOf([field, panel]); restore();
    });
  });
  return () => cleanups.forEach(cleanup => cleanup());
}


function mobileNavigation() {
  // TABLET + PHONE MENU — hamburger stays instant; submenus slide horizontally.
  const menuControls = {
    openLabel: "Menu", closeLabel: "Close", focusOnOpen: true, closeIconAngle: 45,
    submenu: {
      reveal: { fromXPercent: 100, duration: 0.35, ease: "power1.in" },
      hide: { toXPercent: 100, duration: 0.3, ease: "power1.in" }
    }
  };
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $roots = $("[nav-menu-root]");
  const cleanups = [];
  let closeCurrent = null;

  $roots.each(function (index) {
    const root = this, $root = $(root), ns = `.mobileNavigation${index}`;
    const $toggle = $root.find("[nav-mobile-toggle]").first();
    const $panel = $root.find("[nav-mobile-panel]").first();
    const $label = $toggle.find("[nav-mobile-label]");
    const $bars = $toggle.children("[aria-hidden='true']");
    const restoreBars = rememberAttributes($bars, ["style"]);
    const $headerBackdrop = $root.find("[nav-mobile-header-backdrop]");
    const $main = $root.find("[nav-mobile-main]").first();
    const $submenus = $root.find("[nav-dropdown]");
    const $triggers = $root.find("[nav-dropdown-trigger]");
    if (!$toggle.length || !$panel.length) return;
    const panel = $panel[0], toggle = $toggle[0];
    const restore = rememberAttributes($root.add($toggle).add($panel).add($main).add($submenus).add($triggers).add($headerBackdrop),
      ["style", "class", "id", "role", "aria-modal", "aria-controls", "aria-expanded", "aria-hidden", "aria-label", "inert"]);
    const oldLabel = $label.text();
    panel.id = uniqueElementId("mobile-navigation");
    $toggle.attr({ "aria-controls": panel.id, "aria-expanded": "false" });
    $panel.attr("aria-hidden", "true");
    panel.inert = true;
    let open = false, scrollY = 0, bodyStyle = null, wasLenisStopped = false;
    let activeSubmenu = null, returnTrigger = null, placeholder = null;
    let submenuTween = null;
    const bodyProperties = ["position", "top", "left", "right", "width", "overflow"];
    const focusable = () => $root.find("a[href], button:not([disabled]), input:not([disabled]), [tabindex='0']")
      .filter((_, element) => element.getClientRects().length && !element.closest("[inert]") &&
        getComputedStyle(element).visibility !== "hidden").toArray();

    function showCloseIcon() {
      if ($bars.length !== 3) return;
      const middle = $bars[1].offsetTop + $bars[1].offsetHeight / 2;
      $bars.each((index, bar) => {
        if (index === 1) { bar.style.opacity = "0"; return; }
        const y = middle - bar.offsetTop - bar.offsetHeight / 2;
        const angle = index === 0 ? menuControls.closeIconAngle : -menuControls.closeIconAngle;
        bar.style.transform = `translateY(${y}px) rotate(${angle}deg)`;
      });
    }

    function showMain(returnFocus = false) {
      const outgoing = activeSubmenu;
      submenuTween?.kill();
      submenuTween = null;
      gsap.killTweensOf($submenus);
      $submenus.attr("aria-hidden", "true").each((_, element) => { element.inert = true; });
      $triggers.removeClass("is-active").attr("aria-expanded", "false");
      activeSubmenu = null;
      panel.scrollTop = 0;
      const finish = () => {
        gsap.set($submenus, { display: "none", autoAlpha: 0, xPercent: 0, y: 0 });
        $main.css("visibility", "").attr("aria-hidden", "false").prop("inert", false);
        submenuTween = null;
        if (returnFocus) returnTrigger?.focus({ preventScroll: true });
      };
      if (returnFocus && outgoing && !reducedMotion) {
        const hide = menuControls.submenu.hide;
        submenuTween = gsap.to(outgoing, {
          xPercent: hide.toXPercent, duration: hide.duration, ease: hide.ease,
          overwrite: true, onComplete: finish
        });
      } else finish();
    }

    function showSubmenu(trigger) {
      if (!open) return;
      const key = trigger.getAttribute("nav-dropdown-trigger");
      const submenu = $submenus.filter((_, element) => element.getAttribute("nav-dropdown") === key)[0];
      if (!submenu) return;
      showMain();
      returnTrigger = trigger;
      activeSubmenu = submenu;
      // Keep the main menu visible beneath the sliding submenu, but not interactive.
      $main.attr("aria-hidden", "true").prop("inert", true);
      $(trigger).attr("aria-expanded", "true");
      submenu.inert = false;
      $(submenu).attr("aria-hidden", "false");
      const reveal = menuControls.submenu.reveal;
      gsap.set(submenu, { display: "block", autoAlpha: 1, y: 0,
        xPercent: reducedMotion ? 0 : reveal.fromXPercent });
      if (!reducedMotion) {
        submenuTween = gsap.to(submenu, {
          xPercent: 0, duration: reveal.duration, ease: reveal.ease, overwrite: true,
          onComplete: () => { submenuTween = null; }
        });
      }
      submenu.scrollTop = 0;
      submenu.querySelector("[nav-mobile-back]")?.focus({ preventScroll: true });
    }

    function closeMenu(returnFocus = false) {
      if (!open) return;
      open = false;
      showMain();
      $root.triggerHandler("nav:close");
      $root.removeClass("is-mobile-open");
      gsap.set($headerBackdrop, { autoAlpha: 0 });
      $panel.removeClass("is-open").attr("aria-hidden", "true");
      $toggle.attr({ "aria-expanded": "false", "aria-label": "Open navigation" });
      $label.text(menuControls.openLabel);
      restoreBars();
      panel.inert = true;
      if (placeholder) { placeholder.replaceWith(root); placeholder = null; }
      $root.removeAttr("role aria-modal aria-label");
      bodyProperties.forEach(property => {
        if (bodyStyle[property]) document.body.style.setProperty(property, bodyStyle[property]);
        else document.body.style.removeProperty(property);
      });
      window.scrollTo(0, scrollY);
      if (window.lenis && !wasLenisStopped) window.lenis.start();
      $(window).triggerHandler("home:viewportchange");
      closeCurrent = null;
      if (returnFocus) toggle.focus({ preventScroll: true });
    }

    function openMenu() {
      if (open) return;
      if (closeCurrent) closeCurrent();
      $root.triggerHandler("nav:close");
      open = true;
      closeCurrent = closeMenu;
      scrollY = window.scrollY;
      bodyStyle = Object.fromEntries(bodyProperties.map(property =>
        [property, document.body.style.getPropertyValue(property)]));
      wasLenisStopped = Boolean(window.lenis?.isStopped);
      if (window.lenis) window.lenis.stop();
      // Move this same nav out of the hero clip while open; never clone its links.
      placeholder = document.createComment("mobile navigation position");
      root.before(placeholder);
      document.body.append(root);
      Object.assign(document.body.style, { position: "fixed", top: `${-scrollY}px`, left: "0", right: "0", width: "100%", overflow: "hidden" });
      $root.addClass("is-mobile-open");
      gsap.set($headerBackdrop, { autoAlpha: 1 });
      $root.attr({ role: "dialog", "aria-modal": "true", "aria-label": "Navigation" });
      $panel.addClass("is-open").attr("aria-hidden", "false");
      $toggle.attr({ "aria-expanded": "true", "aria-label": "Close navigation" });
      $label.text(menuControls.closeLabel);
      showCloseIcon();
      panel.inert = false;
      showMain();
      panel.scrollTop = 0;
      if (menuControls.focusOnOpen) $panel.find("[nav-dropdown-trigger]").first()[0]?.focus({ preventScroll: true });
    }

    $toggle.on(`click${ns}`, () => open ? closeMenu(true) : openMenu());
    $panel.on(`click${ns}`, "[nav-dropdown-trigger]", function (event) {
      event.preventDefault(); showSubmenu(this);
    }).on(`click${ns}`, "[nav-mobile-back]", () => showMain(true))
      .on(`keydown${ns}`, "[nav-mobile-back], [nav-dropdown-trigger]", function (event) {
        if (event.key !== " " && !(event.key === "Enter" && this.tagName !== "A")) return;
        event.preventDefault();
        this.hasAttribute("nav-mobile-back") ? showMain(true) : showSubmenu(this);
      });
    $panel.on(`click${ns}`, "a[href]", function () {
      if (!this.hasAttribute("nav-dropdown-trigger") && !this.hasAttribute("nav-login-placeholder")) closeMenu();
    });
    $(document).on(`pointerdown${ns}`, event => {
      if (open && !root.contains(event.target)) closeMenu();
    }).on(`keydown${ns}`, event => {
      if (!open) return;
      if (event.key === "Escape") {
        event.preventDefault(); activeSubmenu ? showMain(true) : closeMenu(true); return;
      }
      if (event.key !== "Tab") return;
      const items = focusable(), first = items[0], last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) {
        event.preventDefault(); last?.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !root.contains(document.activeElement))) {
        event.preventDefault(); first?.focus();
      }
    });
    cleanups.push(() => {
      closeMenu();
      $toggle.add($panel).off(ns);
      $(document).off(ns);
      $label.text(oldLabel);
      restoreBars();
      restore();
    });
  });
  return () => cleanups.forEach(cleanup => cleanup());
}

function navTheme() {
  const $allNavs = $("[nav-block]");
  const $heroNavs = $allNavs.filter((_, element) => $(element).closest("[home-start]").length);
  const $nav = $allNavs.not($heroNavs);
  const $sections = $("[nav-light], [nav-dark]");
  if (!$allNavs.length || !window.gsap || !window.ScrollTrigger) return null;

  gsap.registerPlugin(ScrollTrigger);

  // NAV CONTROLS — switch themes when a marked section reaches this position.
  // Names describe TEXT colour: light text on the dark hero/footer; dark on light.
  // The hero's own nav is clipped with it, revealing the page nav underneath.
  const navControls = { start: "top top", heroMode: "nav-light", pageMode: "nav-dark" };
  const restoreNavs = rememberAttributes($allNavs, ["class"]);
  $heroNavs.toggleClass("nav-light", navControls.heroMode === "nav-light")
    .toggleClass("nav-dark", navControls.heroMode === "nav-dark");
  let currentMode;
  const initialMode = $heroNavs.length ? navControls.pageMode :
    ($nav.first().hasClass("nav-light") ? "nav-light" : "nav-dark");
  const sections = $sections.toArray().map((element) => ({
    element,
    mode: $(element).is("[nav-light]") ? "nav-light" : "nav-dark",
  }));
  const triggers = [];
  let refreshTimer = null, destroyed = false;
  let pageHeight = document.documentElement.scrollHeight;

  function scheduleNavRefresh() {
    if (destroyed) return;
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      refreshTimer = null;
      if (destroyed) return;
      ScrollTrigger.refresh();
      pageHeight = document.documentElement.scrollHeight;
    }, 150);
  }

  function imageLoaded(event) {
    if (event.target.tagName === "IMG") scheduleNavRefresh();
  }

  function setNavMode(mode) {
    if (currentMode === mode) return;
    currentMode = mode;
    $nav
      .toggleClass("nav-light", mode === "nav-light")
      .toggleClass("nav-dark", mode === "nav-dark");
  }

  function syncNavMode() {
    let mode = initialMode;
    let latestStart = -Infinity;
    const scroll = Math.max(0, window.scrollY);

    // Positioned sections can appear in a different order from their DOM nodes.
    sections.forEach((section, index) => {
      const start = triggers[index]?.start;
      if (scroll >= start && start >= latestStart) {
        latestStart = start;
        mode = section.mode;
      }
    });

    setNavMode(mode);
  }

  sections.forEach((section) => {
    triggers.push(ScrollTrigger.create({
      trigger: section.element,
      start: navControls.start,
      onEnter: syncNavMode,
      onLeaveBack: syncNavMode,
      invalidateOnRefresh: true,
    }));
  });

  ScrollTrigger.addEventListener("refresh", syncNavMode);
  syncNavMode();

  // Rich-text images and late content can move the footer after the first measurement.
  const heightObserver = window.ResizeObserver && new ResizeObserver(() => {
    if (document.documentElement.scrollHeight !== pageHeight) scheduleNavRefresh();
  });
  if (heightObserver) heightObserver.observe(document.body);
  document.addEventListener("load", imageLoaded, true);
  document.addEventListener("error", imageLoaded, true);
  if (document.fonts) document.fonts.ready.then(scheduleNavRefresh);

  return () => {
    destroyed = true;
    clearTimeout(refreshTimer);
    if (heightObserver) heightObserver.disconnect();
    document.removeEventListener("load", imageLoaded, true);
    document.removeEventListener("error", imageLoaded, true);
    triggers.forEach((trigger) => trigger.kill());
    ScrollTrigger.removeEventListener("refresh", syncNavMode);
    restoreNavs();
  };
}

function lineHover(scope = document) {
  if (!window.gsap) return null;
  // UNDERLINE CONTROLS — each state owns its timing, including keyboard focus.
  const lineMotion = {
    enter: { start: 0, duration: 0.3, ease: "power1.in", clipPath: "inset(0% 0% 0% 0%)" },
    leave: { start: 0, duration: 0.3, ease: "power1.in", clipPath: "inset(0% 0% 0% 100%)" },
    hidden: "inset(0% 100% 0% 0%)",
    arrow: { x: "0.3em", duration: 0.3, ease: "power1.in" },
    pricing: {
      enter: { start: 0, duration: 0.18, ease: "power1.in", clipPath: "inset(0% 0% 0% 0%)" },
      leave: { start: 0, duration: 0.18, ease: "power1.in", clipPath: "inset(0% 0% 0% 100%)" },
      fadeIn: { start: 0, duration: 0.12, ease: "power1.out", opacity: 1 },
      fadeOut: { start: 0, duration: 0.18, ease: "power1.out", opacity: 0 },
    },
  };
  const cleanups = [];
  const bound = lineHover.bound || (lineHover.bound = new WeakSet());
  $(scope).find("[line-hover-item]").add($(scope).filter("[line-hover-item]")).each(function () {
    if (bound.has(this)) return;
    const $item = $(this);
    let $line = $item.find("[line-hover]").first();
    // Pricing rows animate their divider across the full hover area.
    const generated = !$line.length && this.hasAttribute("final-feature-name");
    const $hover = generated ? $item.closest(".final-feature-row") : $item;
    if (generated) $line = $("<span>", { class: "link-underline", "line-hover": "", "aria-hidden": "true" }).appendTo($hover);
    if (!$line.length) return;
    bound.add(this);
    const $arrow = $item.find("[btn-2-arrow]").first();
    const restore = rememberAttributes($line.add($arrow), ["style"]);
    let hovered = false, closed = !$item.hasClass("is-active");
    let rowPhase = "hidden", rowWantsVisible = false, rowTimeline = null;
    gsap.set($line, { clipPath: $item.hasClass("is-active") ? lineMotion.enter.clipPath : lineMotion.hidden });

    function playRow(enter) {
      const motion = lineMotion.pricing[enter ? "enter" : "leave"];
      const fade = lineMotion.pricing[enter ? "fadeIn" : "fadeOut"];
      rowPhase = enter ? "revealing" : "hiding";
      if (enter) gsap.set($line, { clipPath: lineMotion.hidden, opacity: 0 });
      rowTimeline = gsap.timeline({ onComplete: () => {
        rowPhase = enter ? "shown" : "hidden";
        if (rowWantsVisible !== enter) playRow(rowWantsVisible);
      } });
      rowTimeline.to($line, { clipPath: motion.clipPath, duration: motion.duration, ease: motion.ease }, motion.start)
        .to($line, { opacity: fade.opacity, duration: fade.duration, ease: fade.ease }, fade.start);
    }

    function animate(enter) {
      if ($arrow.length) gsap.to($arrow, { x: enter ? lineMotion.arrow.x : 0,
        duration: lineMotion.arrow.duration, ease: lineMotion.arrow.ease, overwrite: true });
      if (generated) {
        rowWantsVisible = enter;
        if ((enter && rowPhase === "hidden") || (!enter && rowPhase === "shown")) playRow(enter);
        return;
      }
      const motion = lineMotion[enter ? "enter" : "leave"];
      if (enter && closed) gsap.set($line, { clipPath: lineMotion.hidden });
      closed = false;
      gsap.to($line, { clipPath: $item.hasClass("is-active") ? lineMotion.enter.clipPath : motion.clipPath,
        duration: motion.duration, delay: motion.start, ease: motion.ease, overwrite: true,
        onComplete: () => { closed = !enter && !$item.hasClass("is-active"); } });
    }
    $hover.on("mouseenter.lineHover", () => { hovered = true; animate(true); })
      .on("mouseleave.lineHover", () => { hovered = false; animate(!generated && $hover[0].contains(document.activeElement)); })
      .on("focusin.lineHover", () => { if (!generated) animate(true); })
      .on("focusout.lineHover", (event) => { if (!generated && !$hover[0].contains(event.relatedTarget)) animate(hovered); });
    cleanups.push(() => { bound.delete($item[0]); $hover.off(".lineHover"); rowTimeline?.kill(); gsap.killTweensOf($line.add($arrow)); if (generated) $line.remove(); else restore(); });
  });
  return () => cleanups.forEach((cleanup) => cleanup());
}

function filterOne() {
  const $tabs = $("[filter-tab]"), $reveals = $("[filter-reveal]");
  if (!$tabs.length || !$reveals.length || !window.gsap) return null;

  // FILTER CONTROLS — seconds. Each incoming item's child timeline starts after hide.
  const filterMotion = {
    items: {
      hide: { start: 0, duration: 0.2, ease: "power1.in" },
      reveal: { start: 0, duration: 0.4, ease: "power1.in", fromX: -100, toX: 0 },
      train: { start: "switch+=0.04", stagger: 0.03 },
    },
    words: {
      move: { start: 0, fromX: -100, toX: 0, duration: 0.3, ease: "power1.in", stagger: { each: 0.02, from: "end" } },
      fade: { start: 0, duration: 0.06, ease: "power1.in", stagger: { each: 0.02, from: "end" } },
    },
    divider: { start: 0, duration: 0.5, ease: "power1.in" },
    container: { start: "switch+=0.001", duration: 0.5, ease: "power1.in" },
    tabLine: { start: 0, duration: 0.3, ease: "power1.in" },
  };
  const $lines = $tabs.find("[line-hover]"), $dividers = $reveals.find("[h-line]");
  const $parent = $reveals.first().parent();
  const restoreTabs = rememberAttributes($tabs, ["class", "aria-pressed"]);
  const restoreStyles = rememberAttributes($reveals.add($dividers).add($lines).add($parent), ["style"]);
  let splits = [], timeline = null;
  const normalize = (value) => String(value || "").trim().toLowerCase();

  function revertHeadings() { splits.forEach((split) => split.revert()); splits = []; }
  function headingTargets(element) {
    const $heading = $(element).find("[accord-heading]").first();
    const $words = $heading.find("[word]");
    return ($words.length ? $words : $heading).toArray();
  }
  function finish() {
    const previous = timeline;
    if (previous) { previous.progress(1); previous.kill(); timeline = null; }
    gsap.killTweensOf($reveals.add($dividers).add($parent));
    gsap.set($parent, { clearProps: "height,overflow" });
    gsap.set($reveals, { clearProps: "will-change" });
    revertHeadings();
  }
  function setActiveTab($tab, immediate = false) {
    $tabs.removeClass("is-active").attr("aria-pressed", "false");
    $tab.addClass("is-active").attr("aria-pressed", "true");
    gsap.to($lines, {
      clipPath: (_, element) => $tab[0].contains(element) ? "inset(0% 0% 0% 0%)" : "inset(0% 0% 0% 100%)",
      duration: immediate ? 0 : filterMotion.tabLine.duration,
      delay: immediate ? 0 : filterMotion.tabLine.start,
      ease: filterMotion.tabLine.ease, overwrite: true,
    });
  }

  function showFilter(value, immediate = false) {
    finish();
    const key = normalize(value);
    const $incoming = key === "all" ? $reveals : $reveals.filter((_, element) => normalize(element.getAttribute("filter-reveal")) === key);
    if (immediate) {
      gsap.set($reveals, { display: "none" });
      gsap.set($incoming, { display: "block", autoAlpha: 1 });
      gsap.set($dividers, { clipPath: "inset(0% 0% 0% 0%)" });
      return;
    }
    if (window.SplitType) $incoming.find("[accord-heading]").each(function () {
      const split = new SplitType(this, { types: "words" });
      $(split.words).attr("word", "");
      splits.push(split);
    });
    const $outgoing = $reveals.filter((_, element) => getComputedStyle(element).display !== "none");
    timeline = gsap.timeline({ onComplete: () => {
      gsap.set($incoming, { clearProps: "transform,opacity,visibility,will-change" });
      gsap.set($parent, { clearProps: "height,overflow" });
      revertHeadings();
      timeline = null;
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    }});

    // 01 — Hide the current results, then switch the visible items.
    timeline.to($outgoing, { autoAlpha: 0, duration: filterMotion.items.hide.duration,
      ease: filterMotion.items.hide.ease }, filterMotion.items.hide.start);
    timeline.addLabel("switch");
    timeline.call(() => {
      const height = $parent.outerHeight();
      gsap.set($parent, { height, overflow: "hidden" });
      gsap.set($reveals, { display: "none" });
      gsap.set($incoming, { display: "block", autoAlpha: 1, x: filterMotion.items.reveal.fromX });
      gsap.set($incoming.find("[h-line]"), { clipPath: "inset(0% 100% 0% 0%)" });
      $incoming.each(function () { gsap.set(headingTargets(this), { x: filterMotion.words.move.fromX, autoAlpha: 0 }); });
    }, null, "switch");

    // 02 — Resize the container alongside the incoming train.
    timeline.to($parent, { height: "auto", duration: filterMotion.container.duration,
      ease: filterMotion.container.ease }, filterMotion.container.start);
    timeline.addLabel("incoming", filterMotion.items.train.start);

    // 03 — Each result groups its movement, divider, word motion, and word fade.
    $incoming.each(function (index) {
      const group = gsap.timeline(), $item = $(this), words = headingTargets(this);
      const item = filterMotion.items.reveal, move = filterMotion.words.move, fade = filterMotion.words.fade;
      group.to($item, { x: item.toX, duration: item.duration, ease: item.ease }, item.start)
        .to($item.find("[h-line]"), { clipPath: "inset(0% 0% 0% 0%)", duration: filterMotion.divider.duration,
          ease: filterMotion.divider.ease }, filterMotion.divider.start)
        .to(words, { x: move.toX, duration: move.duration, ease: move.ease, stagger: move.stagger }, move.start)
        .to(words, { autoAlpha: 1, duration: fade.duration, ease: fade.ease, stagger: fade.stagger }, fade.start);
      timeline.add(group, `incoming+=${index * filterMotion.items.train.stagger}`);
    });
  }
  const $all = $tabs.filter('[filter-tab="all"]').first();
  const $initial = $all.length ? $all : $tabs.first();
  setActiveTab($initial, true);
  showFilter($initial.attr("filter-tab"), true);
  const unbind = bindControlActivation($tabs, "filterOne", ($tab) => {
    if ($tab.hasClass("is-active")) return;
    setActiveTab($tab);
    showFilter($tab.attr("filter-tab"));
  });
  return () => { finish(); unbind(); gsap.killTweensOf($lines); restoreTabs(); restoreStyles(); };
}

function catalogueAnimation() {
  const $wraps = $("[cat-catalogue]");
  if (!$wraps.length) return null;
  // CATALOGUE CONTROLS — seconds; incoming artwork overlaps the outgoing fade.
  const catalogueControls = {
    activeClass: "active", initialValue: null,
    hide: { start: 0, duration: 0.2, ease: "power1.in", y: "-2rem", opacity: 0 },
    reveal: { start: 0.1, duration: 0.3, ease: "power1.in", fromY: "2rem", fromScale: 0.9, fromOpacity: 0, y: 0, scale: 1, opacity: 1 },
    layers: { outgoing: 1, incoming: 2 },
  };
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const cleanups = [];
  $wraps.each(function () {
    const wrap = this, $wrap = $(wrap);
    const $selects = $wrap.find("[cat-select]");
    const $reveals = $wrap.find("[cat-reveal]");
    if (!$selects.length || !$reveals.length) return;
    const positions = new Map();
    const imagesFor = value => $reveals.filter((_, element) => element.getAttribute("cat-reveal") === value);
    const restoreSelects = rememberAttributes($selects, ["class", "aria-pressed"]);
    const restoreReveals = rememberAttributes($reveals, ["class", "style", "aria-hidden", "inert"]);
    const restoreImages = rememberAttributes($reveals.find("img"), ["loading"]);
    let transition = null, current = null, requestId = 0, readyToPrefetch = false;

    function loadImage($panel) {
      const image = $panel.find("img")[0];
      if (!image) return Promise.resolve();
      image.loading = "eager";
      return image.decode ? image.decode().catch(() => {}) : Promise.resolve();
    }
    function preloadNext(value) {
      if (!readyToPrefetch) return;
      const $images = imagesFor(value);
      if ($images.length > 1) loadImage($images.eq(((positions.get(value) ?? 0) + 1) % $images.length));
    }
    function settle($incoming) {
      $reveals.removeClass(catalogueControls.activeClass).attr({ "aria-hidden": "true", inert: "" });
      if (window.gsap) gsap.set($reveals, { clearProps: "transform,opacity,zIndex" });
      $incoming.addClass(catalogueControls.activeClass).attr("aria-hidden", "false").removeAttr("inert");
      current = $incoming[0];
    }
    function activate($select, immediate = false) {
      const value = $select.attr("cat-select"), $images = imagesFor(value);
      if (!$images.length) return;
      const index = immediate ? 0 : ((positions.get(value) ?? -1) + 1) % $images.length;
      positions.set(value, index);
      const $incoming = $images.eq(index), request = ++requestId;
      $selects.removeClass(catalogueControls.activeClass).attr("aria-pressed", "false");
      $select.addClass(catalogueControls.activeClass).attr("aria-pressed", "true");
      if (transition) transition.progress(1);
      if (immediate) { settle($incoming); return; }
      // Keep the current image visible while the next PNG decodes. Latest click wins.
      loadImage($incoming).then(() => {
        if (request !== requestId) return;
        if (!window.gsap || reducedMotion.matches || current === $incoming[0]) {
          settle($incoming); preloadNext(value); return;
        }
        const $outgoing = $(current), { hide, reveal, layers } = catalogueControls;
        $reveals.attr({ "aria-hidden": "true", inert: "" });
        $incoming.addClass(catalogueControls.activeClass).attr("aria-hidden", "false").removeAttr("inert");
        gsap.set($outgoing, { zIndex: layers.outgoing });
        gsap.set($incoming, { y: reveal.fromY, scale: reveal.fromScale, opacity: reveal.fromOpacity, zIndex: layers.incoming });
        current = $incoming[0];
        transition = gsap.timeline({ onComplete: () => {
          settle($incoming); transition = null; preloadNext(value);
        } });
        if ($outgoing.length) {
          transition.to($outgoing, { y: hide.y, opacity: hide.opacity, duration: hide.duration, ease: hide.ease }, hide.start)
            .call(() => $outgoing.removeClass(catalogueControls.activeClass), [], hide.start + hide.duration);
        }
        transition.to($incoming, { y: reveal.y, scale: reveal.scale, opacity: reveal.opacity,
          duration: reveal.duration, ease: reveal.ease }, reveal.start);
      });
    }
    const $initial = catalogueControls.initialValue === null ? $selects.filter(".active").first()
      : $selects.filter((_, element) => element.getAttribute("cat-select") === catalogueControls.initialValue).first();
    activate($initial.length ? $initial : $selects.first(), true);
    // Warm only the first choice in each category and the next active image near the section.
    let observer = null;
    if (window.IntersectionObserver) {
      observer = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        readyToPrefetch = true;
        $selects.each(function () { loadImage(imagesFor(this.getAttribute("cat-select")).first()); });
        if (current) preloadNext(current.getAttribute("cat-reveal"));
        observer.disconnect();
      }, { rootMargin: "400px" });
      observer.observe(wrap);
    } else readyToPrefetch = true;
    const unbind = bindControlActivation($selects, "catalogueAnimation", activate);
    cleanups.push(() => {
      requestId++;
      if (transition) transition.kill();
      if (observer) observer.disconnect();
      unbind(); restoreSelects(); restoreReveals(); restoreImages();
    });
  });
  return () => cleanups.forEach(cleanup => cleanup());
}

function gradientAnimations() {
  // GRADIENT MOTION — animate the authored elements; backgrounds and native transforms stay intact.
  const motion = {
    variants: {
      horizontal: { direction: "horizontal", travel: 1 },
      "horizontal-2": { direction: "horizontal", travel: 1 }, // Reduced after switching travel to viewport units.
      vertical: { direction: "vertical", travel: 1 },
      "vertical-2": { direction: "vertical", travel: 2 },
      float: { direction: "float", travel: 1 },
      "float-2": { direction: "float", travel: 2 },
    },
    sweep: {
      from: -16, to: 30,
      duration: 11, ease: "sine.inOut",
    },
    float: { // X distances are vw; Y distances are vh.
      x: { from: -11, to: 13, duration: 13, ease: "sine.inOut" },
      y: { from: 9, to: -12, duration: 17, ease: "sine.inOut" },
      breath: { from: 0.9, to: 1.1, duration: 7.5, ease: "sine.inOut" },
    },
    breath: { from: 0.72, to: 1.35, duration: 7.5, ease: "sine.inOut" },
    visibility: { rootMargin: "200px 0px" },
  };
  // Keep the earlier numbered hook working while existing Designer elements are renamed.
  const selector = Object.keys(motion.variants).map(value => `[gradient-animate="${value}"]`).join(", ")
    + ', [gradient-animate-1]:not([gradient-animate])';
  const wrapperSelector = '[gradient-animate="wrap"], [gradient-animate-wrap]';
  const $wrappers = $(wrapperSelector);
  if (!window.gsap || !$wrappers.find(selector).length) return null;
  const media = gsap.matchMedia();
  media.add("(prefers-reduced-motion: no-preference)", () => {
    const groups = [], watched = new Map();
    const hasObserver = Boolean(window.IntersectionObserver);
    $wrappers.each(function () {
      const wrapper = this, group = { visible: !hasObserver, entries: [] };
      $(wrapper).find(selector).filter(function () {
        return $(this).closest(wrapperSelector)[0] === wrapper;
      }).each(function () {
        const gradient = this;
        const variant = gradient.getAttribute("gradient-animate") || "horizontal";
        const { direction, travel } = motion.variants[variant];
        const breath = direction === "float" ? motion.float.breath : motion.breath;
        const restore = rememberAttributes($(gradient), ["style"]);
        const breathPose = scale => ({
          "--gradient-motion-scale-x": direction === "vertical" ? 1 : scale,
          "--gradient-motion-scale-y": direction === "horizontal" ? 1 : scale,
        });
        // Individual motion properties compose with Webflow's native transform (including -50% Y).
        gradient.style.translate = "var(--gradient-motion-x) var(--gradient-motion-y)";
        gradient.style.scale = "var(--gradient-motion-scale-x) var(--gradient-motion-scale-y)";
        gsap.set(gradient, { "--gradient-motion-x": "0vw", "--gradient-motion-y": "0vh", ...breathPose(breath.from) });
        const tweens = [];
        if (direction === "float") {
          // Different axis durations create a flowing path instead of a diagonal shuttle.
          ["x", "y"].forEach(axis => {
            const settings = motion.float[axis];
            const property = `--gradient-motion-${axis}`, unit = axis === "x" ? "vw" : "vh";
            gsap.set(gradient, { [property]: `${settings.from * travel}${unit}` });
            tweens.push(gsap.to(gradient, { [property]: `${settings.to * travel}${unit}`,
              duration: settings.duration, ease: settings.ease, repeat: -1, yoyo: true, paused: true }));
          });
        } else {
          const property = direction === "horizontal" ? "--gradient-motion-x" : "--gradient-motion-y";
          const unit = direction === "horizontal" ? "vw" : "vh";
          gsap.set(gradient, { [property]: `${motion.sweep.from * travel}${unit}` });
          tweens.push(gsap.to(gradient, { [property]: `${motion.sweep.to * travel}${unit}`, duration: motion.sweep.duration,
            ease: motion.sweep.ease, repeat: -1, yoyo: true, paused: true }));
        }
        // Breathe along the sweep axis, or both axes for free-floating gradients.
        const breathTween = gsap.to(gradient, { ...breathPose(breath.to), duration: breath.duration,
          ease: breath.ease, repeat: -1, yoyo: true, paused: true });
        tweens.push(breathTween);
        const entry = { tweens, restore, active: false };
        group.entries.push(entry);
      });
      if (group.entries.length) { groups.push(group); watched.set(wrapper, group); }
    });

    function sync() {
      groups.forEach(group => {
        group.entries.forEach(entry => {
          const active = group.visible && !document.hidden;
          if (active === entry.active) return;
          entry.active = active;
          entry.tweens.forEach(tween => active ? tween.play() : tween.pause());
        });
      });
    }
    const observer = hasObserver && new IntersectionObserver(entries => {
      entries.forEach(entry => { const item = watched.get(entry.target); if (item) item.visible = entry.isIntersecting; });
      sync();
    }, { rootMargin: motion.visibility.rootMargin });
    if (observer) watched.forEach((_value, element) => observer.observe(element));
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      if (observer) observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      groups.forEach(group => group.entries.forEach(entry => {
        entry.tweens.forEach(tween => tween.kill());
        entry.restore();
      }));
    };
  });
  return () => media.revert();
}

function gradientBreathOne() {
  // GRADIENT BREATH — one inhale, then the same motion reverses for the exhale.
  const gradientMotion = {
    breath: { scale: 2.08, duration: 14, ease: "sine.inOut", repeatDelay: 0 },
    drift: { xPercent: 4, yPercent: 3, alternateDirection: true },
    visibility: { rootMargin: "300px 0px" },
  };
  const $gradients = $("[gradient-breath-1]");
  if (!window.gsap || !$gradients.length) return null;

  const media = gsap.matchMedia();
  media.add("(prefers-reduced-motion: no-preference)", () => {
    const restore = rememberAttributes($gradients, ["style"]);
    const gradients = new Map();
    $gradients.each(function (index) {
      const direction = gradientMotion.drift.alternateDirection && index % 2 ? -1 : 1;
      const tween = gsap.to(this, {
        ...gradientMotion.breath,
        xPercent: gradientMotion.drift.xPercent * direction,
        yPercent: gradientMotion.drift.yPercent * direction,
        repeat: -1, yoyo: true, paused: true,
      });
      gradients.set(this, { tween, visible: !window.IntersectionObserver });
    });

    // Pause offscreen/hidden tabs; resume the same breath when visible again.
    const sync = () => gradients.forEach(({ tween, visible }) => {
      if (visible && !document.hidden) tween.play();
      else tween.pause();
    });
    const observer = window.IntersectionObserver && new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const gradient = gradients.get(entry.target);
        if (gradient) gradient.visible = entry.isIntersecting;
      });
      sync();
    }, { rootMargin: gradientMotion.visibility.rootMargin });
    if (observer) gradients.forEach((_gradient, element) => observer.observe(element));
    document.addEventListener("visibilitychange", sync);
    sync();

    return () => {
      if (observer) observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      gradients.forEach(({ tween }) => tween.kill());
      restore();
    };
  });
  return () => media.revert();
}

function compareDropAnimation() {
  // COMPARISON DROP — native Webflow classes control size, colour and glow.
  const dropMotion = {
    scroll: { screenPosition: 0.5, startOffset: 0, endInset: 0, scrub: true },
  };
  const $sections = $("[compare-section]");
  if (!$sections.length || !window.gsap || !window.ScrollTrigger) return null;
  gsap.registerPlugin(ScrollTrigger);
  const restoreOriginals = rememberAttributes($sections.find("[compare-drop], [compare-drop-line]"), ["style"]);

  const media = gsap.matchMedia();
  media.add("(prefers-reduced-motion: no-preference)", () => {
    const cleanups = [];
    let refreshFrame = null, destroyed = false;
    const scheduleRefresh = () => {
      if (destroyed || refreshFrame !== null) return;
      refreshFrame = requestAnimationFrame(() => {
        refreshFrame = null;
        ScrollTrigger.refresh();
      });
    };

    $sections.each(function (index) {
      const $section = $(this);
      const track = $section.find("[compare-drop-track]")[0];
      const drop = $section.find("[compare-drop]")[0];
      const line = $section.find("[compare-drop-line]")[0];
      const lastRow = $section.find("[compare-row]").last()[0];
      if (!track || !drop || !line || !lastRow) return;
      const restore = rememberAttributes($([drop, line]), ["style"]);
      let travel = 0;
      const moveDrop = gsap.quickSetter(drop, "y", "px");
      const drawLine = gsap.quickSetter(line, "scaleY");
      function draw(progress) {
        moveDrop(dropMotion.scroll.startOffset + travel * progress);
        drawLine(progress);
      }

      // 01 — Measure from the authored top to the bottom of the final row.
      function measure() {
        // Mobile displays each comparison column consecutively; rows have no box.
        const endRow = getComputedStyle(lastRow).display === "contents"
          ? lastRow.lastElementChild : lastRow;
        travel = Math.max(0, endRow.getBoundingClientRect().bottom
          - track.getBoundingClientRect().top - drop.offsetHeight
          - dropMotion.scroll.startOffset - dropMotion.scroll.endInset);
        line.style.top = `${dropMotion.scroll.startOffset}px`;
        line.style.height = `${travel}px`;
      }
      measure();
      gsap.set(drop, { y: dropMotion.scroll.startOffset });
      gsap.set(line, { scaleY: 0, transformOrigin: "50% 0%" });

      // 02 — Match scroll pixel for pixel, holding the drop at mid-screen.
      // Both ends stay inside the section; no pin spacer changes its layout.
      const trigger = ScrollTrigger.create({
        id: `compare-drop-${index + 1}`,
        trigger: track,
        start: () => `${dropMotion.scroll.startOffset}px ${dropMotion.scroll.screenPosition * 100}%`,
        end: () => `+=${Math.max(1, travel)}`,
        onUpdate: self => draw(self.progress),
        onRefreshInit: measure,
        onRefresh: self => draw(self.progress),
      });
      draw(trigger.progress);

      // 03 — Remeasure when copy, fonts or responsive layout changes height.
      const observer = window.ResizeObserver && new ResizeObserver(scheduleRefresh);
      if (observer) { observer.observe(this); observer.observe(lastRow); }
      cleanups.push(() => {
        if (observer) observer.disconnect();
        trigger.kill(); restore();
      });
    });
    if (document.fonts) document.fonts.ready.then(scheduleRefresh);
    return () => {
      destroyed = true;
      if (refreshFrame !== null) cancelAnimationFrame(refreshFrame);
      cleanups.forEach((cleanup) => cleanup());
    };
  });
  return () => { media.revert(); restoreOriginals(); };
}

function compareGradientAnimation() {
  // COMPARISON GRADIENT — artwork, em size, % placement and blur live in Webflow.
  const gradientMotion = {
    arrive: { duration: 0.14, ease: "power1.out" },
    reveal: { opacity: 1, duration: 0.3, ease: "power1.in" },
    follow: { responseSeconds: 0.07 },
    colour: { left: "rgba(255, 66, 92, 0.55)", duration: 0.1, ease: "power1.in" },
    trail: { count: 4, responseSeconds: 0.1, responseStep: 0.025,
      opacity: 0.26, spread: 90, fadeResponseSeconds: 0.12 },
    leave: { minCatchUp: 0.1, maxCatchUp: 0.35, catchDistance: 4,
      duration: 0.3, ease: "power1.out" },
    performance: { positionEpsilon: 0.15, opacityEpsilon: 0.002, maxFrameSeconds: 0.05 },
  };
  const $sections = $("[compare-section]");
  if (!$sections.length || !window.gsap) return null;
  const restoreOriginals = rememberAttributes($sections.find("[compare-gradient]"), ["style"]);
  const media = gsap.matchMedia();
  media.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
    const cleanups = [];
    $sections.each(function () {
      const section = this, gradient = $(this).find("[compare-gradient]")[0];
      if (!gradient) return;
      const restore = rememberAttributes($(gradient), ["style"]);
      const rightColour = getComputedStyle(gradient).backgroundColor;
      const strokes = new Set();
      let active = null;

      // Each entry owns its layers, so an earlier exit can finish independently.
      function createStroke() {
        const opacity = { value: 0 }, head = { x: 0, y: 0 };
        const target = { x: 0, y: 0 }, start = { x: 0, y: 0 };
        let rect, origin, pointer, frame = 0, lastTime = 0, elapsed = 0;
        let inside = false, phase = "hidden", leftSide = null;
        const arrivalEase = gsap.parseEase(gradientMotion.arrive.ease);

        // 01 — Allocate once per entry; reuse the layers for every pointer move.
        const headElement = gradient.cloneNode(false);
        headElement.removeAttribute("id"); headElement.removeAttribute("compare-gradient");
        headElement.setAttribute("compare-gradient-head", "");
        gradient.parentNode.insertBefore(headElement, gradient);
        const trails = Array.from({ length: gradientMotion.trail.count }, () => {
          const element = gradient.cloneNode(false);
          element.removeAttribute("id"); element.removeAttribute("compare-gradient");
          element.setAttribute("compare-gradient-trail", "");
          gradient.parentNode.insertBefore(element, headElement);
          return { element, x: 0, y: 0, alpha: 0 };
        });
        const layers = [...trails, { element: headElement, ...head }];
        layers.forEach(layer => {
          layer.setX = gsap.quickSetter(layer.element, "x", "px");
          layer.setY = gsap.quickSetter(layer.element, "y", "px");
          layer.setOpacity = gsap.quickSetter(layer.element, "opacity");
          layer.setOpacity(0);
        });
        const lead = layers[layers.length - 1];
        function measure() {
          rect = section.getBoundingClientRect();
          // offset geometry ignores the animated transform, including rapid re-entry.
          origin = { x: section.clientLeft + gradient.offsetLeft + gradient.offsetWidth / 2,
            y: section.clientTop + gradient.offsetTop + gradient.offsetHeight / 2 };
        }
        function aim(event) {
          pointer = { x: event.clientX, y: event.clientY };
          const nextSide = pointer.x < window.innerWidth / 2;
          if (nextSide !== leftSide) {
            leftSide = nextSide;
            gsap.to(layers.map(layer => layer.element), {
              backgroundColor: leftSide ? gradientMotion.colour.left : rightColour,
              duration: gradientMotion.colour.duration, ease: gradientMotion.colour.ease,
              overwrite: "auto",
            });
          }
          rect = section.getBoundingClientRect();
          target.x = Math.max(0, Math.min(rect.width, pointer.x - rect.left)) - origin.x;
          target.y = Math.max(0, Math.min(rect.height, pointer.y - rect.top)) - origin.y;
        }
        const mix = (seconds, delta) => 1 - Math.exp(-delta / Math.max(0.001, seconds));
        function stop() {
          cancelAnimationFrame(frame); frame = 0; lastTime = 0;
          layers.forEach(layer => layer.element.style.removeProperty("will-change"));
        }
        function wake() {
          if (frame || document.hidden) return;
          layers.forEach(layer => { layer.element.style.willChange = "transform, opacity"; });
          frame = requestAnimationFrame(render);
        }

        // 02 — Reach the pointer while invisible, then reveal over 0.3s.
        function enter(event) {
          if (event.pointerType === "touch" || document.hidden) return;
          measure(); aim(event); inside = true; phase = "arriving"; elapsed = 0;
          start.x = head.x; start.y = head.y;
          gsap.killTweensOf(opacity); opacity.value = 0;
          layers.forEach(layer => layer.setOpacity(0));
          trails.forEach(layer => { layer.x = head.x; layer.y = head.y; layer.alpha = 0; });
          wake();
        }
        function move(event) {
          if (event.pointerType === "touch") return;
          if (!inside) { enter(event); return; }
          aim(event); wake();
        }
        function leave(event) {
          if (!inside) return;
          if (event) aim(event);
          inside = false; phase = "leaving"; elapsed = 0;
          if (active === stroke) active = null;
          // Park at the exit point; the trail catches this stationary destination.
          head.x = target.x; head.y = target.y;
          gsap.killTweensOf(opacity); wake();
        }

        // 03 — Follow the cursor; delayed layers stretch into a fading painted trail.
        function render(time) {
          frame = 0;
          const delta = Math.min(gradientMotion.performance.maxFrameSeconds, lastTime ? (time - lastTime) / 1000 : 1 / 60);
          lastTime = time; elapsed += delta;
          if (phase === "arriving") {
            const progress = Math.min(1, elapsed / Math.max(0.001, gradientMotion.arrive.duration));
            head.x = start.x + (target.x - start.x) * arrivalEase(progress);
            head.y = start.y + (target.y - start.y) * arrivalEase(progress);
            if (progress === 1) {
              phase = "revealing";
              trails.forEach(layer => { layer.x = head.x; layer.y = head.y; });
              gsap.to(opacity, { value: gradientMotion.reveal.opacity,
                duration: gradientMotion.reveal.duration, ease: gradientMotion.reveal.ease,
                onComplete: () => { phase = "active"; } });
            }
          } else if (inside) {
            const blend = mix(gradientMotion.follow.responseSeconds, delta);
            head.x += (target.x - head.x) * blend; head.y += (target.y - head.y) * blend;
          }
          lead.setX(head.x); lead.setY(head.y); lead.setOpacity(opacity.value);
          let previous = head, maxDistance = 0, settling = false;
          trails.forEach((layer, index) => {
            const blend = mix(gradientMotion.trail.responseSeconds + index * gradientMotion.trail.responseStep, delta);
            layer.x += (previous.x - layer.x) * blend; layer.y += (previous.y - layer.y) * blend;
            const distance = Math.hypot(head.x - layer.x, head.y - layer.y);
            maxDistance = Math.max(maxDistance, distance);
            // Fade at rest instead of stacking several bright copies on the head.
            const alpha = opacity.value * gradientMotion.trail.opacity
              * Math.min(1, distance / gradientMotion.trail.spread);
            layer.alpha += (alpha - layer.alpha) * mix(gradientMotion.trail.fadeResponseSeconds, delta);
            layer.setX(layer.x); layer.setY(layer.y); layer.setOpacity(layer.alpha);
            settling ||= distance > gradientMotion.performance.positionEpsilon || layer.alpha > gradientMotion.performance.opacityEpsilon;
            previous = layer;
          });

          // 04 — Let the tail converge, then fade everything without returning home.
          if (phase === "leaving" && ((elapsed >= gradientMotion.leave.minCatchUp
            && maxDistance <= gradientMotion.leave.catchDistance) || elapsed >= gradientMotion.leave.maxCatchUp)) {
            phase = "fading";
            gsap.to(opacity, { value: 0, duration: gradientMotion.leave.duration,
              ease: gradientMotion.leave.ease, onComplete: () => { phase = "hidden"; } });
          }
          if (phase === "hidden") {
            hide(); return;
          }
          const moving = Math.hypot(target.x - head.x, target.y - head.y) > gradientMotion.performance.positionEpsilon;
          if (moving || settling || phase !== "active") wake();
          else stop();
        }

        // 05 — No background work offscreen, in hidden tabs, or after cleanup.
        function hide() {
          inside = false; phase = "hidden"; opacity.value = 0;
          gsap.killTweensOf(opacity); stop();
          gsap.killTweensOf(layers.map(layer => layer.element));
          layers.forEach(layer => layer.element.remove());
          strokes.delete(stroke);
        }
        function reposition() {
          if (!inside || !pointer) return;
          measure();
          if (pointer.x < rect.left || pointer.x > rect.right || pointer.y < rect.top || pointer.y > rect.bottom) leave();
          else { aim({ clientX: pointer.x, clientY: pointer.y }); wake(); }
        }
        const stroke = { enter, move, leave, reposition, hide };
        strokes.add(stroke);
        return stroke;
      }

      function enter(event) {
        if (event.pointerType === "touch" || document.hidden || active) return;
        active = createStroke();
        active.enter(event);
      }
      function move(event) {
        if (!active) enter(event);
        else active.move(event);
      }
      function leave(event) {
        if (!active) return;
        active.leave(event);
        active = null;
      }
      function hide() {
        active = null;
        strokes.forEach(stroke => stroke.hide());
      }
      const visibility = () => { if (document.hidden) hide(); };
      const reposition = () => { if (active) active.reposition(); };
      const observer = window.IntersectionObserver && new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) hide(); });
      if (observer) observer.observe(section);
      section.addEventListener("pointerenter", enter);
      section.addEventListener("pointermove", move, { passive: true });
      section.addEventListener("pointerleave", leave);
      window.addEventListener("resize", reposition);
      window.addEventListener("scroll", reposition, { passive: true });
      document.addEventListener("visibilitychange", visibility);
      cleanups.push(() => {
        hide(); if (observer) observer.disconnect();
        section.removeEventListener("pointerenter", enter);
        section.removeEventListener("pointermove", move);
        section.removeEventListener("pointerleave", leave);
        window.removeEventListener("resize", reposition); window.removeEventListener("scroll", reposition);
        document.removeEventListener("visibilitychange", visibility);
        restore();
      });
    });
    return () => cleanups.forEach(cleanup => cleanup());
  });
  return () => { media.revert(); restoreOriginals(); };
}

function testimonialEnvelopeAnimation() {
  if (!window.gsap || !window.ScrollTrigger) return null;
  // Begin before the envelope reaches mid-screen; finish with the cards centered.
  const motion = {
    scroll: { start: "top 70%", end: "center center", fromBelowViewport: 0.3 },
    lift: { start: 0, duration: 0.32, distance: 4, ease: "power1.in" },
    spread: { start: 0.22, duration: 0.78, ease: "power1.inOut" },
    swipe: { duration: 0.45, ease: "power1.inOut", edgeCards: 2,
      touchThresholdRem: 0.875, touchDirectionRatio: 1.35 },
    stack: { width: 0.76, top: [0.07, 0.21, 0.36], left: [0.13, 0.08, 0.14], rotation: [2, -2, 4] },
  };
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const cleanups = [];
  $("[testimonial-section]").each(function () {
    const section = this, $section = $(section);
    const carousel = section.querySelector("[testimonial-carousel]");
    const track = section.querySelector("[testimonial-track]");
    const cards = Array.from(section.querySelectorAll("[testimonial-slide]"));
    const envelope = section.querySelector("[testimonial-envelope]");
    const pocket = envelope?.querySelector("[testimonial-envelope-front]");
    const $buttons = $section.find("[testimonial-previous], [testimonial-next]");
    const $controls = $section.find("[testimonial-controls]");
    if (!carousel || !track || !cards.length || !envelope) return;
    const restore = rememberAttributes($(cards).add(envelope).add(pocket).add(carousel).add(track).add($controls).add($buttons),
      ["style", "class", "aria-hidden", "inert", "tabindex", "role", "aria-disabled"]);
    let timeline, trigger, visibilityTrigger, ready = false, drag = null, resizeFrame, disposed = false;
    let arrowTween = null, loopStep = 0, movingCards = false, openedOnce = false;
    let revealProgress = 0, entryDirection = 0;
    const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);

    function updateButtons() {
      $buttons.attr("aria-disabled", "false").prop("inert", false);
    }
    function stopArrow() {
      arrowTween?.kill(); arrowTween = null;
    }
    function restoreOrder() {
      stopArrow();
      const fragment = document.createDocumentFragment();
      cards.forEach(card => fragment.append(card)); track.append(fragment);
      carousel.scrollLeft = 0;
    }
    function rotateCards(prepend) {
      const count = Math.max(1, Math.floor(cards.length / 3));
      const anchor = prepend ? track.firstElementChild : track.children[count];
      const before = anchor.offsetLeft, scroll = carousel.scrollLeft;
      movingCards = true;
      if (prepend) {
        for (let i = 0; i < count; i++) track.prepend(track.lastElementChild);
      } else {
        for (let i = 0; i < count; i++) track.append(track.firstElementChild);
      }
      const shift = anchor.offsetLeft - before;
      carousel.scrollLeft = scroll + shift;
      if (drag) drag.scroll += shift;
      movingCards = false;
    }
    function keepLoopCentered() {
      if (!ready || movingCards || arrowTween || !loopStep) return;
      const edge = loopStep * motion.swipe.edgeCards;
      const maximum = carousel.scrollWidth - carousel.clientWidth;
      if (maximum <= edge * 2) return;
      if (carousel.scrollLeft < edge) rotateCards(true);
      else if (carousel.scrollLeft > maximum - edge) rotateCards(false);
    }
    function interactive(next) {
      if (ready === next) return;
      ready = next;
      carousel.classList.toggle("is-ready", ready);
      carousel.style.overflowX = ready ? "auto" : "hidden";
      carousel.style.overflowY = "hidden";
      carousel.style.scrollSnapType = "none";
      // Keep vertical scrolling native; horizontal touch dragging waits for clear intent.
      carousel.style.touchAction = "pan-y pinch-zoom";
      carousel.style.overflowAnchor = "none"; track.style.overflowAnchor = "none";
      carousel.style.cursor = ready ? "grab" : "default";
      cards.forEach((card, i) => {
        card.inert = !ready;
        card.setAttribute("aria-hidden", String(!ready && Number(card.getAttribute("testimonial-slide")) > 3));
      });
      if (ready) {
        loopStep = cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : 0;
        keepLoopCentered();
      } else {
        up(); restoreOrder();
      }
      updateButtons();
    }
    function finishOpening() {
      openedOnce = true;
      revealProgress = 1;
      timeline.progress(1).pause();
      // Finished cards no longer need a composited clip while Safari scrolls/recycles them.
      gsap.set(cards, { clearProps: "clipPath" });
      interactive(true);
    }
    function resetOpening() {
      if (reduced.matches || !timeline) return;
      entryDirection = 0;
      if (!openedOnce && revealProgress === 0) return;
      openedOnce = false; revealProgress = 0;
      stopArrow(); up(); interactive(false);
      timeline.pause(0);
    }
    function renderOpening() {
      if (!trigger || !visibilityTrigger?.isActive || openedOnce) return;
      const scroll = trigger.scroll();
      const start = entryDirection < 0
        ? visibilityTrigger.end - window.innerHeight * motion.scroll.fromBelowViewport
        : trigger.start;
      const progress = entryDirection < 0
        ? (start - scroll) / Math.max(1, start - trigger.end)
        : (scroll - start) / Math.max(1, trigger.end - start);
      // Scroll can advance the reveal, but cannot fold visible cards back into the letter.
      revealProgress = Math.max(revealProgress, gsap.utils.clamp(0, 1, progress));
      timeline.progress(revealProgress).pause();
      if (revealProgress >= 0.999) finishOpening();
    }
    function enterSection(direction) {
      if (!entryDirection) entryDirection = direction;
      renderOpening();
    }
    function build() {
      if (disposed) return;
      // Keep the authored left anchor; reveal cards up to the viewport's right edge.
      carousel.style.width = `${Math.max(0, document.documentElement.clientWidth - carousel.getBoundingClientRect().left)}px`;
      width = carousel.clientWidth;
      viewportWidth = document.documentElement.clientWidth;
      trigger?.kill(); visibilityTrigger?.kill(); timeline?.kill();
      trigger = null; visibilityTrigger = null;
      restoreOrder();
      gsap.set(cards, { clearProps: "transform,opacity,visibility,clipPath" });
      const unit = rem();
      gsap.set(envelope, { clearProps: "transform,opacity,visibility,left" });
      const envelopeRect = envelope.getBoundingClientRect();
      const starts = cards.map(card => {
        const number = Number(card.getAttribute("testimonial-slide")), index = (number - 1) % 3;
        const scale = envelope.offsetWidth * motion.stack.width / card.offsetWidth;
        const cardRect = card.getBoundingClientRect();
        return {
          x: envelopeRect.left + envelope.offsetWidth * (motion.stack.left[index] + motion.stack.width / 2)
            - cardRect.left - card.offsetWidth / 2,
          y: envelopeRect.top + envelope.offsetHeight * motion.stack.top[index] - cardRect.top
            - card.offsetHeight * (1 - scale) / 2,
          scale, rotation: motion.stack.rotation[index], visible: number <= 3, number,
          clippedBottom: Math.max(0, card.offsetHeight - envelope.offsetHeight * (0.92 - motion.stack.top[index]) / scale),
        };
      });
      gsap.set(envelope, { autoAlpha: 1 });
      if (pocket) gsap.set(pocket, { zIndex: 30 });
      gsap.set(cards, { x: i => starts[i].x, y: i => starts[i].y, scale: i => starts[i].scale,
        rotation: i => starts[i].rotation, autoAlpha: i => starts[i].visible ? 1 : 0,
        zIndex: i => 10 + (starts[i].number % 3 || 3), transformOrigin: "50% 50%",
        clipPath: i => `inset(0px 0px ${starts[i].clippedBottom}px 0px)` });
      gsap.set($controls, { autoAlpha: 1 });
      $controls.prop("inert", false);
      ready = true; interactive(false);
      timeline = gsap.timeline({ paused: true });
      timeline.to(cards, { y: i => starts[i].y - motion.lift.distance * unit,
        duration: motion.lift.duration, ease: motion.lift.ease }, motion.lift.start);
      timeline.to(cards, { x: 0, y: unit, scale: 1,
        rotation: i => starts[i].number === 3 ? 3 : starts[i].number % 3 === 0 ? 1.35 : 0, autoAlpha: 1,
        duration: motion.spread.duration, ease: motion.spread.ease }, motion.spread.start);
      timeline.to(cards, { clipPath: "inset(0px 0px 0px 0px)", duration: motion.spread.duration,
        ease: motion.spread.ease }, motion.spread.start);
      if (pocket) timeline.set(pocket, { zIndex: 1 }, motion.spread.start + motion.lift.duration);
      if (reduced.matches) { finishOpening(); return; }
      timeline.progress(revealProgress).pause();
      trigger = ScrollTrigger.create({ trigger: section, endTrigger: carousel,
        start: motion.scroll.start, end: motion.scroll.end, onUpdate: renderOpening, onRefresh: renderOpening });
      visibilityTrigger = ScrollTrigger.create({ trigger: section, start: "top bottom", end: "bottom top",
        onEnter: () => enterSection(1), onEnterBack: () => enterSection(-1),
        onLeave: resetOpening, onLeaveBack: resetOpening, onUpdate: renderOpening,
        onRefresh: self => { if (!self.isActive) resetOpening(); } });
      if (!visibilityTrigger.isActive) resetOpening();
      else if (openedOnce) finishOpening();
      else enterSection(visibilityTrigger.direction);
    }
    function stepCards(direction) {
      if (!ready) finishOpening();
      if (arrowTween) arrowTween.progress(1);
      stopArrow(); keepLoopCentered();
      const position = { value: carousel.scrollLeft };
      if (reduced.matches) {
        carousel.scrollLeft += direction * loopStep; keepLoopCentered(); return;
      }
      arrowTween = gsap.to(position, { value: position.value + direction * loopStep,
        duration: motion.swipe.duration, ease: motion.swipe.ease,
        onUpdate: () => { carousel.scrollLeft = position.value; },
        onComplete: () => { arrowTween = null; keepLoopCentered(); } });
    }
    const unbind = bindControlActivation($buttons, "testimonialSwiper", $button => {
      stepCards($button.is("[testimonial-next]") ? 1 : -1);
    });
    function down(event) {
      if (!ready || !event.isPrimary || event.button !== 0 || event.target.closest("a,button,input")) return;
      const touch = event.pointerType !== "mouse";
      if (!touch) { stopArrow(); keepLoopCentered(); }
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY,
        scroll: carousel.scrollLeft, pending: touch, touch };
      if (touch) return;
      carousel.setPointerCapture(event.pointerId);
      carousel.style.cursor = "grabbing";
      event.preventDefault();
    }
    function move(event) {
      if (!drag || event.pointerId !== drag.id) return;
      if (drag.pending) {
        const horizontal = Math.abs(event.clientX - drag.x);
        const vertical = Math.abs(event.clientY - drag.y);
        if (Math.max(horizontal, vertical) < motion.swipe.touchThresholdRem * rem()) return;
        if (horizontal < vertical * motion.swipe.touchDirectionRatio) { up(); return; }
        drag.pending = false;
        carousel.setPointerCapture(event.pointerId);
      }
      if (drag.touch) return;
      carousel.scrollLeft = drag.scroll + drag.x - event.clientX;
    }
    function up(event) {
      if (!drag || (event && event.pointerId !== drag.id)) return;
      const distance = event ? drag.x - event.clientX : 0;
      const swipe = event?.type === "pointerup" && drag.touch && !drag.pending &&
        Math.abs(distance) >= motion.swipe.touchThresholdRem * rem();
      if (carousel.hasPointerCapture(drag.id)) carousel.releasePointerCapture(drag.id);
      drag = null; carousel.style.cursor = "grab";
      if (swipe) stepCards(Math.sign(distance));
    }
    let width = carousel.clientWidth;
    let viewportWidth = document.documentElement.clientWidth;
    function scheduleBuild(event) {
      // iPhone browser chrome changes height during gestures; keep the current cards intact.
      if (event?.type === "resize" && width === carousel.clientWidth &&
          viewportWidth === document.documentElement.clientWidth) return;
      cancelAnimationFrame(resizeFrame); resizeFrame = requestAnimationFrame(build);
    }
    const observer = new ResizeObserver(() => {
      if (width === carousel.clientWidth) return;
      width = carousel.clientWidth;
      scheduleBuild();
    });
    observer.observe(carousel);
    window.addEventListener("resize", scheduleBuild);
    carousel.addEventListener("scroll", keepLoopCentered, { passive: true });
    carousel.addEventListener("wheel", stopArrow, { passive: true });
    carousel.addEventListener("pointerdown", down); carousel.addEventListener("pointermove", move);
    carousel.addEventListener("pointerup", up); carousel.addEventListener("pointercancel", up);
    reduced.addEventListener("change", build);
    build();
    document.fonts?.ready.then(() => { if (!disposed) build(); });
    cleanups.push(() => {
      disposed = true; up(); trigger?.kill(); visibilityTrigger?.kill(); timeline?.kill(); unbind(); observer.disconnect();
      window.removeEventListener("resize", scheduleBuild);
      cancelAnimationFrame(resizeFrame); reduced.removeEventListener("change", build);
      restoreOrder();
      carousel.removeEventListener("scroll", keepLoopCentered); carousel.removeEventListener("wheel", stopArrow);
      carousel.removeEventListener("pointerdown", down);
      carousel.removeEventListener("pointermove", move); carousel.removeEventListener("pointerup", up);
      carousel.removeEventListener("pointercancel", up); restore();
    });
  });
  return () => cleanups.forEach(cleanup => cleanup());
}


function homeBackgroundMotion() {
  if (!window.gsap || !$("[section-tiles]").length) return null;
  // BACKGROUND MOTION — seconds; native Webflow classes own artwork and layout.
  const backgroundMotion = {
    ribbon: { xPercent: 5, yPercent: 2, rotation: 1.5, duration: 18, ease: "sine.inOut" },
  };
  const media = gsap.matchMedia();
  media.add("(prefers-reduced-motion: no-preference)", () => {
    const cleanups = [];
    // Repeat only while the artwork is near the viewport and the tab is visible.
    function animateVisible(section, targets, motion, name) {
      if (!section || !targets.length) return;
      const restore = rememberAttributes($(targets), ["style"]);
      const timeline = gsap.timeline({ id: name, paused: true, repeat: -1, yoyo: true });
      targets.forEach((target, index) => {
        const direction = index % 2 ? -1 : 1;
        timeline.to(target, { ...motion, xPercent: motion.xPercent * direction,
          yPercent: motion.yPercent * direction }, 0);
      });
      let visible = false;
      const sync = () => visible && !document.hidden ? timeline.play() : timeline.pause();
      const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); },
        { rootMargin: "300px 0px" });
      observer.observe(section);
      document.addEventListener("visibilitychange", sync);
      cleanups.push(() => { observer.disconnect(); document.removeEventListener("visibilitychange", sync); timeline.kill(); restore(); });
    }

    // AUDIENCE — the oversized original lined artwork sways behind the cards.
    $("[section-tiles]").each(function () {
      animateVisible(this, $(this).find("[home-dna-ribbon]").toArray(), backgroundMotion.ribbon, "home-dna-sway");
    });

    return () => cleanups.forEach(cleanup => cleanup());
  });
  return () => media.revert();
}

function homeFaqAnimation() {
  const $sections = $("[home-faq]");
  if (!$sections.length) return null;
  const faqPagination = { initial: 5, increment: 5 };
  // HOME FAQ — seconds; Webflow owns the layout, borders and gradient backgrounds.
  const faqMotion = { toggle: { duration: 0.3, ease: "power1.in" } };
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const cleanups = [];
  $sections.each(function (sectionIndex) {
    const $section = $(this);
    const $categoryWrap = $section.find("[faq-categories], .faq-categories").first();
    const categoryMode = $categoryWrap.length && !$categoryWrap.closest(".w-condition-invisible").length;
    const $allSource = $section.find("[faq-cms-all]").first();
    const $selectedSource = $section.find("[faq-cms-questions]").not("[faq-cms-all]").first();
    const $source = categoryMode ? $allSource : $selectedSource;
    let $items = ($source.length ? $source : $section).find("[home-faq-item]");
    const addedCategoryHooks = [];
    $(this).find(".faq-categories > .filter1-tabs-item").each(function (index) {
      if (!this.hasAttribute("faq-category")) {
        this.setAttribute("faq-category", String(index));
        addedCategoryHooks.push(this);
      }
    });
    const $categories = $section.find("[faq-category]");
    const $more = $section.find("[faq-more]");
    const hasMore = $more.length && !$more.closest(".w-condition-invisible").length;
    let shown = hasMore ? faqPagination.initial : Infinity;
    let category = "";
    const restoreCategories = rememberAttributes($categories, ["class", "aria-pressed", "hidden"]);
    const restoreItemVisibility = rememberAttributes($items, ["hidden"]);
    const restoreMore = rememberAttributes($more, ["aria-disabled", "hidden"]);
    const categoryKey = value => String(value || "").trim().toLowerCase().replace(/\s+/g, "-");
    function tabCategory($tab) {
      const key = $tab.attr("faq-category") || "";
      if (key === "0" || key === "all") return "";
      return categoryKey(/^\d*$/.test(key) ? $tab.text() : key);
    }
    function itemCategories(item) {
      return ($(item).attr("faq-item-category") || "").split(",").map(categoryKey).filter(Boolean);
    }
    const selectedCategories = new Set();
    const seenCategories = new Set();
    $categories.each(function () {
      const key = tabCategory($(this));
      this.hidden = !$(this).text().trim() || seenCategories.has(key);
      if (!this.hidden) {
        seenCategories.add(key);
        if (key) selectedCategories.add(key);
      }
    });
    const matchesSelection = item => !categoryMode || !$allSource.length ||
      itemCategories(item).some(key => selectedCategories.has(key));
    const controller = new AbortController();
    let destroyed = false, loading = false, nextPage = "";
    const loadedItems = [];
    const itemCleanups = [];
    const restoreBusy = rememberAttributes($source, ["aria-busy"]);
    const nextLink = source => source?.querySelector(".w-pagination-next[href]")?.getAttribute("href") || "";
    if (categoryMode && $allSource.length && selectedCategories.size) nextPage = nextLink($allSource[0]);
    function filterQuestions() {
      let matched = 0;
      $items.each(function () {
        if ($(this).hasClass("w-condition-invisible")) return;
        const assigned = itemCategories(this);
        const matches = matchesSelection(this) && (!categoryMode || !category || assigned.includes(category));
        if (matches) matched++;
        this.hidden = !matches || matched > shown;
      });
      $more.attr("aria-disabled", String(matched <= shown && !nextPage));
      $more.prop("hidden", matched <= shown && !nextPage);
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    }
    const unbindCategories = bindControlActivation($categories, "faqCategories", ($category) => {
      category = tabCategory($category);
      shown = hasMore ? faqPagination.initial : Infinity;
      $categories.removeClass("is-active").attr("aria-pressed", "false");
      $category.addClass("is-active").attr("aria-pressed", "true");
      filterQuestions();
    });
    const unbindMore = bindControlActivation($more, "faqMore", ($button) => {
      if ($button.attr("aria-disabled") === "true") return;
      shown += faqPagination.increment;
      filterQuestions();
      loadCategoryPages();
    });
    $categories.removeClass("is-active").attr("aria-pressed", "false").filter(function () {
      return !this.hidden && tabCategory($(this)) === "";
    }).first().addClass("is-active").attr("aria-pressed", "true");
    filterQuestions();
    let transition;
    function toggleQuestion($button) {
      const opening = $button.attr("aria-expanded") !== "true";
      if (transition) transition.kill();
      // Refresh downstream scroll positions once, after all panel heights settle.
      transition = window.gsap ? gsap.timeline({
        onComplete: () => window.ScrollTrigger && ScrollTrigger.refresh(),
      }) : null;
      $items.each(function () {
        const $current = $(this).find("[home-faq-button]").first();
        const $panel = $(this).find("[home-faq-panel]").first();
        const open = opening && $current[0] === $button[0];
        $current.attr("aria-expanded", String(open));
        $panel.attr("aria-hidden", String(!open));
        if (open) $panel.removeAttr("inert"); else $panel.attr("inert", "");
        if (transition) {
          transition.to($panel, { height: open ? "auto" : 0,
            duration: reducedMotion.matches ? 0 : faqMotion.toggle.duration,
            ease: faqMotion.toggle.ease, overwrite: true,
          }, 0);
        } else $panel.css("height", open ? "auto" : 0);
      });
    }
    function prepareItems($newItems) {
      const $buttons = $newItems.find("[home-faq-button]");
      const $panels = $newItems.find("[home-faq-panel]");
      const restoreButtons = rememberAttributes($buttons, ["aria-expanded", "aria-controls"]);
      const restorePanels = rememberAttributes($panels, ["id", "style", "aria-hidden", "inert"]);
      $newItems.each(function () {
        const $button = $(this).find("[home-faq-button]").first();
        const $panel = $(this).find("[home-faq-panel]").first();
        if (!$button.length || !$panel.length) return;
        if (!$panel[0].id) $panel[0].id = uniqueElementId("home-faq-answer");
        $button.attr({ "aria-expanded": "false", "aria-controls": $panel[0].id });
        $panel.attr({ "aria-hidden": "true", inert: "" }).css("height", 0);
      });
      const unbind = bindControlActivation($buttons, "homeFaq", toggleQuestion);
      itemCleanups.push(() => {
        unbind();
        if (window.gsap) gsap.killTweensOf($panels);
        restoreButtons(); restorePanels();
      });
    }
    // Read published CMS pagination, keeping only this instance's chosen categories.
    // No API credentials or copied CMS content are stored in the custom code.
    async function loadCategoryPages() {
      if (loading || !nextPage || destroyed) return;
      loading = true;
      $source.attr("aria-busy", "true");
      try {
        while (nextPage && !destroyed) {
          const url = new URL(nextPage, window.location.href);
          if (url.origin !== window.location.origin) throw new Error("Invalid FAQ pagination URL");
          const response = await fetch(url.href, { signal: controller.signal });
          if (!response.ok) throw new Error(`FAQ page returned ${response.status}`);
          const page = new DOMParser().parseFromString(await response.text(), "text/html");
          if (destroyed) return;
          const source = page.querySelectorAll("[home-faq]")[sectionIndex]?.querySelector("[faq-cms-all]");
          if (!source) throw new Error("FAQ CMS source missing from pagination response");
          const following = nextLink(source);
          if (following && new URL(following, url).href === url.href) throw new Error("Repeated FAQ pagination URL");
          const added = [...source.querySelectorAll("[home-faq-item]")].filter(matchesSelection);
          added.forEach(item => {
            item.hidden = true;
            $source.find(".w-dyn-items").first().append(item);
            loadedItems.push(item);
          });
          const $added = $(added);
          $items = $items.add($added);
          prepareItems($added);
          nextPage = following;
          filterQuestions();
        }
      } catch (error) {
        if (!destroyed && error.name !== "AbortError") console.warn("FAQ CMS loading failed; Load More retries.", error);
      } finally {
        loading = false;
        if (!destroyed) $source.attr("aria-busy", "false");
      }
    }
    prepareItems($items);
    loadCategoryPages();
    cleanups.push(() => {
      destroyed = true; controller.abort();
      itemCleanups.forEach(cleanup => cleanup());
      loadedItems.forEach(item => item.remove());
      restoreBusy();
      unbindCategories(); unbindMore(); restoreCategories(); restoreItemVisibility(); restoreMore();
      addedCategoryHooks.forEach(item => item.removeAttribute("faq-category"));
      if (transition) transition.kill();
    });
  });
  return () => cleanups.forEach(cleanup => cleanup());
}

function accordionLabels() {
  const cleanups = [];
  $("[accord-wrap]").each(function () {
    const wrap = this, $wrap = $(wrap);
    if (!$wrap.find("[accord-label]").length) return;
    const $items = $wrap.find("[accord-item]").filter((_, element) => $(element).closest("[accord-wrap]")[0] === wrap);
    const $panels = $wrap.find("[accord-reveal]").filter((_, element) => $(element).closest("[accord-wrap]")[0] === wrap);
    cleanups.push(rememberAttributes($items.add($panels), ["hidden"]));
    $items.each(function () {
      const item = this.getAttribute("accord-item");
      const $label = $(this).find("[accord-label]");
      if (!$label.length) return;
      const blank = !$label.text().trim();
      this.hidden = blank;
      $panels.filter((_, panel) => panel.getAttribute("accord-reveal") === item).prop("hidden", blank);
    });
  });
  return () => cleanups.forEach((cleanup) => cleanup());
}

function accordionSplitCards() {
  const $panels = $("[accord-split-panel]");
  if (!$panels.length) return null;
  const cleanups = [];
  $panels.each(function () {
    const $panel = $(this);
    const $grid = $panel.children("[ac-1-split-6-grid]");
    const $cards = $grid.find("[accord-split-card]");
    if (!$grid.length) return;
    const restore = rememberAttributes($grid.add($cards), ["hidden", "data-card-count"]);
    // Native Webflow visibility is bound to this item's Use Single Image prop.
    const image = $panel.children("[ac-1-img-single]")[0];
    const singleImage = image && !image.classList.contains("w-condition-invisible") && !image.hidden;
    let count = 0;
    $cards.each(function () {
      const filled = Boolean($(this).find("[accord-split-heading]").text().trim());
      this.hidden = !filled;
      if (filled) count += 1;
    });
    $grid.attr("data-card-count", count).prop("hidden", Boolean(singleImage) || count === 0);
    cleanups.push(restore);
  });
  return () => cleanups.forEach((cleanup) => cleanup());
}

function accordionImageCards() {
  const $panels = $("[accord-gallery-panel]");
  if (!$panels.length) return null;
  const cleanups = [];
  $panels.each(function () {
    const $panel = $(this);
    const $gallery = $panel.children("[accord-gallery]");
    const $single = $panel.children("[accord-gallery-override]");
    const $cards = $gallery.children("[accord-gallery-card]");
    if (!$gallery.length || !$single.length || !$cards.length) return;
    // This wrapper always uses Single Image; card images never supply the single layout.
    const singleOverride = String($single.attr("accord-use-single")).toLowerCase() === "true";
    const restore = rememberAttributes($gallery.add($single).add($cards), ["hidden"]);
    let count = 0;
    $cards.each(function (index) {
      // The first image is always available; optional cards are enabled by their heading.
      const filled = index === 0 || Boolean($(this).find("[accord-gallery-heading]").text().trim());
      this.hidden = !filled;
      if (filled) count += 1;
    });
    const showSingle = singleOverride || count < 2;
    $gallery.prop("hidden", showSingle);
    $single.prop("hidden", !showSingle);
    cleanups.push(restore);
  });
  return () => cleanups.forEach((cleanup) => cleanup());
}

function accordionOne() {
  const $wraps = $("[accord-wrap]");
  if (!$wraps.length || !window.gsap) return null;
  if (window.Flip) gsap.registerPlugin(Flip);

  // ACCORDION CONTROLS — seconds; marker movement and content reveal are independent.
  const accordionMotion = {
    marker: { start: 0, duration: 0.3, ease: "power1.in" },
    reveal: { start: 0, duration: 0, ease: "power1.in" }, // Instant content switch.
  };
  const cleanups = [];
  const addedHooks = [];
  // These native content groups sit inside the permanent divider/background shells.
  ["ac-1-top-flex", "ac-1-btn", "ac-1-card-flex", "ac-1-card-img", "ac-1-img-single"].forEach((name) => {
    $wraps.find(`.${name}`).each(function () {
      if (!this.hasAttribute(name)) { this.setAttribute(name, ""); addedHooks.push([this, name]); }
    });
  });
  $wraps.each(function (wrapIndex) {
    const wrap = this, $wrap = $(wrap);
    const $allItems = $wrap.find("[accord-item]").filter((_, element) => $(element).closest("[accord-wrap]")[0] === wrap);
    const $items = $allItems.filter((_, element) => !element.hidden);
    const $panels = $wrap.find("[accord-reveal]").filter((_, element) => $(element).closest("[accord-wrap]")[0] === wrap && !element.hidden);
    if (!$items.length) return;
    const $labels = $items.find("[accord-1-title]");
    const restoreLabels = rememberAttributes($labels, ["class"]);
    const $marker = $allItems.find("[active-marker]").first();
    const marker = $marker[0], markerParent = marker && marker.parentNode, markerNext = marker && marker.nextSibling;
    const restoreItems = rememberAttributes($items, ["class", "aria-expanded", "aria-controls"]);
    const restorePanels = rememberAttributes($panels, ["id", "class", "style", "aria-hidden", "inert"]);
    const contentByPanel = new Map($panels.toArray().map((panel) => {
      const $content = $(panel).find("[ac-1-top-flex], [ac-1-btn], [ac-1-card-flex]")
        .add($(panel).find("[ac-1-card-img], [ac-1-img-single]").children().not("[h-line], [v-line], script, style"));
      return [panel, $content.length ? $content : $(panel).children().not("[h-line], [v-line], script, style")];
    }));
    const $content = $([...contentByPanel.values()].flatMap(($targets) => $targets.toArray()));
    const restoreContent = rememberAttributes($content, ["style"]);
    const restoreMarker = rememberAttributes($marker, ["style"]);
    const panelFor = ($item) => $panels.filter((_, element) => element.getAttribute("accord-reveal") === $item.attr("accord-item")).first();
    $panels.each(function (index) {
      if (!this.id) this.id = uniqueElementId(`accordion-${wrapIndex + 1}-panel-${index + 1}`);
    });
    $items.each(function () {
      const panel = panelFor($(this))[0];
      if (panel) $(this).attr("aria-controls", panel.id);
    });

    function activate($item, immediate = false) {
      if (!immediate && $item.hasClass("active")) return;
      const $panel = panelFor($item);
      if ($panels.length && !$panel.length) return;
      let markerState;
      if (window.Flip && marker && !immediate) {
        Flip.killFlipsOf(marker);
        markerState = Flip.getState(marker);
      }
      $items.removeClass("active").attr("aria-expanded", "false");
      $item.addClass("active").attr("aria-expanded", "true");
      // Webflow owns the active label's gradient; mirror the selected row state.
      $labels.removeClass("active");
      $item.find("[accord-1-title]").addClass("active");
      if (marker) $item.append(marker);
      if (markerState) Flip.from(markerState, {
        duration: accordionMotion.marker.duration, delay: accordionMotion.marker.start,
        ease: accordionMotion.marker.ease, absolute: true,
      });
      if (!$panels.length) return;
      // Kill every old reveal, so interrupted clicks cannot revive hidden panels.
      gsap.killTweensOf($panels.add($content));
      $panels.removeClass("active").attr({ "aria-hidden": "true", inert: "" });
      gsap.set($panels, { autoAlpha: 0, pointerEvents: "none" });
      $panel.addClass("active").attr("aria-hidden", "false").removeAttr("inert");
      // Show the panel's lines immediately; animate only the content inside it.
      gsap.set($panel, { autoAlpha: 1, pointerEvents: "auto" });
      gsap.fromTo(contentByPanel.get($panel[0]), { autoAlpha: 0 }, { autoAlpha: 1,
        duration: immediate ? 0 : accordionMotion.reveal.duration,
        delay: immediate ? 0 : accordionMotion.reveal.start,
        ease: accordionMotion.reveal.ease, overwrite: true });
    }
    const $initial = $items.filter(".active").first();
    activate($initial.length ? $initial : $items.first(), true);
    const unbind = bindControlActivation($items, "accordionOne", activate);
    cleanups.push(() => {
      unbind(); gsap.killTweensOf($panels.add($content));
      if (window.Flip && marker) Flip.killFlipsOf(marker);
      if (markerParent) markerParent.insertBefore(marker, markerNext && markerNext.parentNode === markerParent ? markerNext : null);
      restoreMarker(); restoreItems(); restorePanels(); restoreLabels(); restoreContent();
    });
  });
  return () => {
    cleanups.forEach((cleanup) => cleanup());
    addedHooks.forEach(([element, name]) => element.removeAttribute(name));
  };
}

function footerEnginePixels() {
  const $svg = $("[footer-svg-engine]").first();
  if (!$svg.length || !window.gsap || !window.Path2D || !window.IntersectionObserver) return null;

  // FOOTER CONTROLS — sizes use the existing SVG viewBox, timings use seconds.
  const footerMotion = {
    pixels: { gap: 9, radius: 1.6, maxScale: 4, levels: 10 },
    light: { radius: 150, solidCore: 0.55, falloff: 0.78 },
    ink: { color: "#000000", opacity: 0.3, spread: 0.5 },
    glow: { color: "#ffffff", opacity: 0.1, spread: 6, blur: 0.95 },
    reveal: { start: 0, duration: 0, ease: "power1.in" },
    hide: { start: 0, duration: 0.15, ease: "power1.in" },
    performance: { maxPixelRatio: 1, maxCachePixels: 8000000 },
  };
  const svg = $svg[0];
  const view = svg.viewBox.baseVal;
  const paths = $svg.children("path").toArray();
  if (!paths.length || !view.width || !view.height) return null;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const namespace = "http://www.w3.org/2000/svg";
  const padding = footerMotion.pixels.radius * footerMotion.pixels.maxScale * footerMotion.glow.spread + footerMotion.glow.blur * 3;
  const width = view.width + padding * 2;
  const height = view.height + padding * 2;
  let layer, canvas, context, outline, inverseMatrix, scratch, scratchContext;
  let renderScale = 0;
  let columns = [], levels = [];
  let frame = null;
  let bakeFrame = null, nextLevel = 0;
  let visible = false;
  let listening = false;
  let hovering = false;
  let geometryDirty = true;
  let destroyed = false;
  let pointer = { x: 0, y: 0 };

  // BAKE THE PIXEL FIELDS ONCE — the pointer only reveals cached image regions.
  function circleField(radius) {
    const path = new Path2D();
    columns.forEach((column) => column.points.forEach(({ x, y }) => {
      path.moveTo(x + radius, y);
      path.arc(x, y, radius, 0, Math.PI * 2);
    }));
    return path;
  }
  function bakeField(kind, radius) {
    const image = document.createElement("canvas");
    image.width = canvas.width; image.height = canvas.height;
    const paint = image.getContext("2d");
    paint.setTransform(renderScale, 0, 0, renderScale,
      (padding - view.x) * renderScale, (padding - view.y) * renderScale);
    paint.fillStyle = footerMotion[kind].color;
    if (kind === "ink") {
      paint.fill(outline);
      paint.strokeStyle = footerMotion.ink.color;
      paint.lineWidth = footerMotion.ink.spread;
      paint.stroke(outline);
      paint.globalCompositeOperation = "source-in";
      paint.fill(circleField(radius));
    } else {
      const dots = circleField(radius * footerMotion.glow.spread);
      paint.filter = `blur(${footerMotion.glow.blur * renderScale}px)`;
      paint.fill(dots);
      paint.filter = "none";
      paint.fill(dots);
    }
    return image;
  }

  // Prepare one size per frame so first entry does not stall scrolling.
  function bakeNext() {
    bakeFrame = null;
    if (!listening || destroyed || nextLevel >= levels.length) return;
    const level = levels[nextLevel++];
    level.ink = bakeField("ink", level.pixelRadius);
    level.glow = bakeField("glow", level.pixelRadius);
    scheduleFrame();
    if (nextLevel < levels.length) bakeFrame = requestAnimationFrame(bakeNext);
  }
  function scheduleBake() {
    if (bakeFrame === null && nextLevel < levels.length) bakeFrame = requestAnimationFrame(bakeNext);
  }

  function buildArtwork() {
    if (canvas) return;
    outline = new Path2D();
    paths.forEach((path) => outline.addPath(new Path2D(path.getAttribute("d"))));
    const sample = document.createElement("canvas").getContext("2d");
    const gap = footerMotion.pixels.gap;
    for (let x = view.x + gap / 2; x < view.x + view.width; x += gap) {
      const points = [];
      for (let y = view.y + gap / 2; y < view.y + view.height; y += gap) {
        if (sample.isPointInPath(outline, x, y)) points.push({ x, y });
      }
      columns.push({ x, points });
    }
    for (let index = 0; index < footerMotion.pixels.levels; index++) {
      const fraction = index / Math.max(1, footerMotion.pixels.levels - 1);
      const radius = footerMotion.pixels.radius * (1 + fraction * (footerMotion.pixels.maxScale - 1));
      levels.push({
        radius: footerMotion.light.radius * (1 - fraction * footerMotion.light.falloff),
        pixelRadius: radius,
      });
    }
    layer = document.createElementNS(namespace, "foreignObject");
    Object.entries({ x: view.x - padding, y: view.y - padding, width, height,
      "footer-svg-pixel-layer": "", "aria-hidden": "true" }).forEach(([name, value]) => layer.setAttribute(name, value));
    canvas = document.createElement("canvas");
    canvas.setAttribute("footer-pixel-canvas", "");
    canvas.style.cssText = "display:block;width:100%;height:100%;pointer-events:none";
    context = canvas.getContext("2d");
    scratch = document.createElement("canvas");
    scratchContext = scratch.getContext("2d");
    layer.appendChild(canvas);
    svg.appendChild(layer);
  }

  // MEASURE ONLY ON ENTRY / RESIZE / SCROLL — pointer events just store coordinates.
  function measure() {
    const matrix = svg.getScreenCTM();
    if (!matrix || !matrix.a || !matrix.d) return false;
    inverseMatrix = matrix.inverse();
    const ratio = Math.min(window.devicePixelRatio || 1, footerMotion.performance.maxPixelRatio);
    const scale = Math.min(Math.hypot(matrix.a, matrix.b) * ratio,
      Math.sqrt(footerMotion.performance.maxCachePixels / (width * height * 2 * levels.length)));
    const pixelWidth = Math.ceil(width * scale), pixelHeight = Math.ceil(height * scale);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      renderScale = scale;
      canvas.width = pixelWidth; canvas.height = pixelHeight;
      context.setTransform(scale, 0, 0, scale, (padding - view.x) * scale, (padding - view.y) * scale);
      scratch.width = scratch.height = Math.ceil(footerMotion.light.radius * 2 * scale);
      nextLevel = 0;
      levels.forEach((level) => {
        level.ink = level.glow = null;
        const centre = footerMotion.light.radius * scale;
        level.mask = scratchContext.createRadialGradient(centre, centre, 0, centre, centre, level.radius * scale);
        level.mask.addColorStop(0, "#fff");
        level.mask.addColorStop(footerMotion.light.solidCore, "#fff");
        level.mask.addColorStop(1, "rgba(255,255,255,0)");
      });
    }
    scheduleBake();
    geometryDirty = false;
    return true;
  }

  // POINTER REVEAL — one scheduled frame, small cached image crops, no cursor tween.
  function render() {
    frame = null;
    if (!visible || !hovering || document.hidden || destroyed) return;
    if (geometryDirty && !measure()) return;
    const x = pointer.x * inverseMatrix.a + pointer.y * inverseMatrix.c + inverseMatrix.e;
    const y = pointer.x * inverseMatrix.b + pointer.y * inverseMatrix.d + inverseMatrix.f;
    const radius = footerMotion.light.radius;
    const left = x - radius, top = y - radius;
    context.clearRect(view.x - padding, view.y - padding, width, height);
    ["glow", "ink"].forEach((kind) => {
      context.globalAlpha = footerMotion[kind].opacity;
      levels.forEach((level) => {
        if (!level[kind]) return;
        scratchContext.clearRect(0, 0, scratch.width, scratch.height);
        scratchContext.globalCompositeOperation = "source-over";
        scratchContext.drawImage(level[kind], -(left - view.x + padding) * renderScale, -(top - view.y + padding) * renderScale);
        scratchContext.globalCompositeOperation = "destination-in";
        scratchContext.fillStyle = level.mask;
        scratchContext.fillRect(0, 0, scratch.width, scratch.height);
        context.drawImage(scratch, left, top, scratch.width / renderScale, scratch.height / renderScale);
      });
    });
    context.globalAlpha = 1;
  }

  function scheduleFrame() {
    if (frame === null && hovering && visible && !document.hidden) frame = requestAnimationFrame(render);
  }
  function move(event) {
    pointer = { x: event.clientX, y: event.clientY };
    if (!hovering) {
      hovering = true;
      geometryDirty = true;
      const motion = footerMotion.reveal;
      gsap.to(layer, { opacity: 1, delay: motion.start, duration: motion.duration, ease: motion.ease, overwrite: true });
    }
    scheduleFrame();
  }
  function leave() {
    hovering = false;
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    if (layer) {
      const motion = footerMotion.hide;
      gsap.to(layer, { opacity: 0, delay: motion.start, duration: motion.duration, ease: motion.ease, overwrite: true });
    }
  }
  function invalidateGeometry() {
    geometryDirty = true;
    scheduleFrame();
  }

  // VISIBILITY LIFECYCLE — attach work only while the footer is on screen.
  function syncActivity() {
    const active = visible && !document.hidden && !reducedMotion.matches && !destroyed;
    if (active === listening) return;
    listening = active;
    if (active) {
      buildArtwork();
      geometryDirty = true;
      measure();
      $svg.on("pointerenter.footerEnginePixels pointermove.footerEnginePixels", move)
        .on("pointerleave.footerEnginePixels", leave);
      window.addEventListener("resize", invalidateGeometry, { passive: true });
      window.addEventListener("scroll", invalidateGeometry, { passive: true });
    } else {
      if (bakeFrame !== null) cancelAnimationFrame(bakeFrame);
      bakeFrame = null;
      $svg.off(".footerEnginePixels");
      window.removeEventListener("resize", invalidateGeometry);
      window.removeEventListener("scroll", invalidateGeometry);
      leave();
      if (layer) { gsap.killTweensOf(layer); layer.style.opacity = "0"; }
    }
  }
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; syncActivity(); });
  observer.observe(svg);
  document.addEventListener("visibilitychange", syncActivity);
  reducedMotion.addEventListener("change", syncActivity);

  return () => {
    destroyed = true;
    syncActivity();
    observer.disconnect();
    document.removeEventListener("visibilitychange", syncActivity);
    reducedMotion.removeEventListener("change", syncActivity);
    if (layer) { gsap.killTweensOf(layer); layer.remove(); }
    columns = levels = [];
  };
}

function rememberAttributes($elements, names) {
  const originals = $elements.toArray().map((element) => ({ element,
    values: names.map((name) => [name, element.getAttribute(name)]) }));
  return () => originals.forEach(({ element, values }) => values.forEach(([name, value]) => {
    if (value === null) element.removeAttribute(name);
    else element.setAttribute(name, value);
  }));
}

function uniqueElementId(prefix) {
  let id = prefix, suffix = 1;
  while (document.getElementById(id)) id = `${prefix}-${suffix++}`;
  return id;
}

function bindControlActivation($controls, namespace, activate) {
  const restore = rememberAttributes($controls, ["role", "tabindex"]);
  $controls.each(function () {
    if (!this.matches("button,input,select,textarea")) $(this).attr({ role: "button", tabindex: "0" });
  });
  $controls.on(`click.${namespace}`, function (event) { event.preventDefault(); activate($(this)); })
    .on(`keydown.${namespace}`, function (event) {
      if (event.target !== this || (event.key !== "Enter" && event.key !== " ")) return;
      if (this.matches("button,input,select,textarea") || (this.matches("a[href]") && event.key === "Enter")) return;
      event.preventDefault(); activate($(this));
    });
  return () => { $controls.off(`.${namespace}`); restore(); };
}
