const CONTACT_EMAIL = "ciao@borgoconnesso.it";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const menu = document.querySelector("#menu");
const menuOpeners = [...document.querySelectorAll(".menu-open")];
const menuClose = document.querySelector(".menu-close");
const waveSvg = document.querySelector("[data-nav-wave]");
const menuCanvas = document.querySelector("[data-menu-waves]");
const wavePaths = waveSvg
  ? [...waveSvg.querySelectorAll(".menu-wave-anim__path")]
  : [];

let menuOpened = false;
let menuAnimating = false;
let lockedScrollY = 0;

const waveCfg = {
  numPoints: 2,
  duration: 650,
  delayPointsMax: 0,
  delayPerPath: 150,
};

let pointsDelay = [];
let allRange = 0;
let timeStart = 0;
let rafMorph = 0;

let wavesRaf = 0;
let wavesRunning = false;
let wavesTime = 0;
let wavesCtx = null;

const menuWaves = [
  { baseAmplitude: 18, amplitude: 18, wavelength: 140, speed: 2, phase: 0, verticalOffset: -40 },
  { baseAmplitude: 26, amplitude: 26, wavelength: 260, speed: 1, phase: Math.PI / 2, verticalOffset: 0 },
  { baseAmplitude: 14, amplitude: 14, wavelength: 190, speed: 1.5, phase: Math.PI, verticalOffset: 45 },
  { baseAmplitude: 22, amplitude: 22, wavelength: 230, speed: 1.2, phase: Math.PI / 4, verticalOffset: 90 },
];

function isMenuOpen() {
  return menuOpened || menu?.getAttribute("data-wave-menu") === "open";
}

function lockPageScroll() {
  lockedScrollY = window.scrollY || document.documentElement.scrollTop || 0;
  document.body.style.top = `-${lockedScrollY}px`;
  document.body.style.position = "fixed";
  document.body.style.width = "100%";
}

function unlockPageScroll() {
  document.body.style.position = "";
  document.body.style.top = "";
  document.body.style.width = "";
  window.scrollTo(0, lockedScrollY);
}

function cubicInOut(t) {
  return t < 0.5 ? 4 * t * t * t : 0.5 * Math.pow(2 * t - 2, 3) + 1;
}

function cubicOut(t) {
  const u = t - 1;
  return u * u * u + 1;
}

function easePoint(t, pointIndex) {
  if (menuOpened) {
    return pointIndex === 1 ? cubicOut(t) : cubicInOut(t);
  }
  return pointIndex === 1 ? cubicInOut(t) : cubicOut(t);
}

function updatePath(elapsed) {
  const n = [];
  for (let o = 0; o < waveCfg.numPoints; o++) {
    n[o] =
      easePoint(
        Math.min(Math.max(elapsed - pointsDelay[o], 0) / waveCfg.duration, 1),
        o
      ) * 100;
  }

  let d = menuOpened ? `M 0 0 V ${n[0]} ` : `M 0 ${n[0]} `;
  for (let o = 0; o < waveCfg.numPoints - 1; o++) {
    const p = ((o + 1) / (waveCfg.numPoints - 1)) * 100;
    const c = p - ((1 / (waveCfg.numPoints - 1)) * 100) / 2;
    d += `C ${c} ${n[o]} ${c} ${n[o + 1]} ${p} ${n[o + 1]} `;
  }
  d += menuOpened ? "V 0 H 0" : "V 100 H 0";
  return d;
}

function resizeMenuCanvas() {
  if (!menuCanvas || !wavesCtx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = menuCanvas.clientWidth || window.innerWidth;
  const height = menuCanvas.clientHeight || 280;
  menuCanvas.width = Math.max(1, Math.floor(width * dpr));
  menuCanvas.height = Math.max(1, Math.floor(height * dpr));
  wavesCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function drawMenuWave(wave, cssWidth, cssHeight) {
  wavesCtx.beginPath();
  wavesCtx.moveTo(0, cssHeight / 2 + wave.verticalOffset);
  for (let x = 0; x < cssWidth; x++) {
    const y =
      Math.sin(x / wave.wavelength + wavesTime * wave.speed + wave.phase) *
      wave.amplitude;
    wavesCtx.lineTo(x, cssHeight / 2 + wave.verticalOffset + y);
  }
  wavesCtx.strokeStyle = "white";
  wavesCtx.lineWidth = 2.25;
  wavesCtx.lineCap = "round";
  wavesCtx.lineJoin = "round";
  wavesCtx.globalAlpha = 0.7;
  wavesCtx.stroke();
  wavesCtx.globalAlpha = 1;
}

function animateMenuWaves() {
  if (!wavesRunning || !wavesCtx || !menuCanvas) return;
  const cssWidth = menuCanvas.clientWidth || window.innerWidth;
  const cssHeight = menuCanvas.clientHeight || 280;
  wavesCtx.clearRect(0, 0, cssWidth, cssHeight);
  menuWaves.forEach((wave, index) => {
    wave.amplitude =
      wave.baseAmplitude + 4 * Math.sin(wavesTime * (0.5 + 0.2 * index));
    drawMenuWave(wave, cssWidth, cssHeight);
  });
  wavesTime += 0.012;
  wavesRaf = requestAnimationFrame(animateMenuWaves);
}

function startMenuWaves() {
  if (!menuCanvas || reducedMotion) return;
  if (!wavesCtx) wavesCtx = menuCanvas.getContext("2d");
  if (!wavesCtx) return;
  if (wavesRunning) return;
  wavesRunning = true;
  resizeMenuCanvas();
  animateMenuWaves();
}

function stopMenuWaves() {
  wavesRunning = false;
  if (wavesRaf) cancelAnimationFrame(wavesRaf);
}

function setMenuChrome(open) {
  menuOpeners.forEach((btn) => btn.setAttribute("aria-expanded", String(open)));
  document.body.classList.toggle("menu-open", open);
  document.body.classList.toggle("menu-opening", false);
  document.body.classList.toggle("menu-closing", false);
}

function finishOpen() {
  const fullCover = "M 0 0 V 100 C 50 100 50 100 100 100 V 0 H 0";
  wavePaths.forEach((path) => path.setAttribute("d", fullCover));
  waveSvg?.classList.add("is-active", "is-open");
  menu?.setAttribute("data-wave-menu", "open");
  menu.hidden = false;
  setMenuChrome(true);
  startMenuWaves();
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (!menuOpened) return;
      waveSvg?.classList.remove("is-active");
      waveSvg?.classList.add("is-open");
    });
  });
  menuClose?.focus();
}

function finishClose() {
  waveSvg?.classList.remove("is-active", "is-open");
  menu?.setAttribute("data-wave-menu", "closed");
  menu.hidden = true;
  setMenuChrome(false);
  stopMenuWaves();
  unlockPageScroll();
  menuOpeners[0]?.focus();
}

function renderWave() {
  if (!menuAnimating || !wavePaths.length) return;
  const elapsed = Date.now() - timeStart;
  wavePaths.forEach((path, index) => {
    const pathDelay = menuOpened
      ? waveCfg.delayPerPath * index
      : waveCfg.delayPerPath * (wavePaths.length - index - 1);
    path.setAttribute("d", updatePath(elapsed - pathDelay));
  });
  if (elapsed < waveCfg.duration + waveCfg.delayPerPath * (wavePaths.length - 1) + allRange) {
    rafMorph = requestAnimationFrame(renderWave);
  } else {
    menuAnimating = false;
    if (menuOpened) finishOpen();
    else finishClose();
  }
}

function toggleWaveMenu(open) {
  if (!menu || !waveSvg || !wavePaths.length) return false;
  if (menuAnimating) return true;
  if (open === menuOpened) return true;

  menuAnimating = true;
  menuOpened = open;
  timeStart = Date.now();
  pointsDelay = Array.from(
    { length: waveCfg.numPoints },
    () => Math.random() * waveCfg.delayPointsMax
  );
  allRange = Math.max(...pointsDelay, 0);

  if (open) {
    wavePaths.forEach((path) =>
      path.setAttribute("d", "M 0 0 V 0 C 50 0 50 0 100 0 V 0 H 0")
    );
    waveSvg.classList.add("is-active");
    waveSvg.classList.remove("is-open");
    menu.hidden = false;
    menu.setAttribute("data-wave-menu", "opening");
    document.body.classList.add("menu-opening");
    lockPageScroll();
  } else {
    const fullCover = "M 0 0 V 100 C 50 100 50 100 100 100 V 0 H 0";
    wavePaths.forEach((path) => path.setAttribute("d", fullCover));
    waveSvg.classList.add("is-active");
    waveSvg.classList.remove("is-open");
    stopMenuWaves();
    menu.setAttribute("data-wave-menu", "closing");
    document.body.classList.add("menu-closing");
    document.body.classList.remove("menu-open");
    void waveSvg.getBoundingClientRect();
  }

  renderWave();
  return true;
}

function setMenu(open) {
  if (!menu || !menuOpeners.length) return;
  if (reducedMotion || !waveSvg || !wavePaths.length) {
    menuOpened = open;
    menu.hidden = !open;
    menu.setAttribute("data-wave-menu", open ? "open" : "closed");
    setMenuChrome(open);
    if (open) {
      lockPageScroll();
      menuClose?.focus();
    } else {
      unlockPageScroll();
    }
    return;
  }
  toggleWaveMenu(open);
}

window.addEventListener("resize", () => {
  if (wavesRunning) resizeMenuCanvas();
});

menuOpeners.forEach((btn) => {
  btn.addEventListener("click", () => setMenu(!isMenuOpen()));
});

const rail = document.querySelector(".rail");
const railShow = document.querySelector(".rail-show");
const railHide = document.querySelector(".rail-hide");

function setRailOpen(open) {
  if (!rail) return;
  document.body.classList.toggle("is-rail-open", open);
  rail.setAttribute("aria-hidden", String(!open));
  rail.inert = !open;
  railShow?.setAttribute("aria-expanded", String(open));
}

railShow?.addEventListener("click", () => {
  setRailOpen(true);
  railHide?.focus();
});
railHide?.addEventListener("click", () => {
  setRailOpen(false);
  railShow?.focus();
});
menuClose?.addEventListener("click", () => {
  setMenu(false);
});

menu?.addEventListener("click", (event) => {
  const link = event.target.closest("a");
  if (link) setMenu(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && document.body.classList.contains("is-rail-open") && !isMenuOpen()) {
    setRailOpen(false);
    railShow?.focus();
  }
  if (event.key === "Escape" && menu && isMenuOpen()) {
    setMenu(false);
  }
  if (event.key !== "Tab" || !menu || !isMenuOpen()) return;
  const focusable = [...menu.querySelectorAll("a, button")];
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

document.querySelectorAll("[data-faq]").forEach((root) => {
  root.querySelectorAll(".faq-item").forEach((item) => {
    const button = item.querySelector(".faq-question");
    if (!button) return;
    button.addEventListener("click", () => {
      const willOpen = !item.classList.contains("is-open");
      item.classList.toggle("is-open", willOpen);
      button.setAttribute("aria-expanded", String(willOpen));
    });
  });
});

document.querySelectorAll("[data-block-fold]").forEach((root) => {
  const openBtn = root.querySelector(".block-fold-trigger");
  const closeBtn = root.querySelector(".block-fold-close");
  const panel = root.querySelector(".block-fold-panel");
  if (!openBtn || !panel) return;

  const setOpen = (willOpen) => {
    root.classList.toggle("is-open", willOpen);
    openBtn.setAttribute("aria-expanded", String(willOpen));
    panel.hidden = !willOpen;
  };

  openBtn.addEventListener("click", () => setOpen(!root.classList.contains("is-open")));
  closeBtn?.addEventListener("click", () => setOpen(false));
});

const place = document.querySelector(".place");
if (place) {
  const track = place.querySelector(".place-slides");
  let slides = [...place.querySelectorAll(".place-slide")];
  const status = place.querySelector(".place-status");
  let index = 0;
  let timer = 0;

  if (track && slides.length > 1) {
    for (let i = slides.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [slides[i], slides[j]] = [slides[j], slides[i]];
    }
    slides.forEach((slide) => track.appendChild(slide));
  }

  slides.forEach((slide) => {
    const word = slide.querySelector(".place-word");
    if (!word) return;
    const label = word.textContent?.trim() || "";
    word.classList.toggle("is-long", label.length >= 7);
    word.style.fontSize = "";
  });

  function fitPlaceWords() {
    slides.forEach((slide) => {
      const word = slide.querySelector(".place-word");
      if (!word || !word.classList.contains("is-long")) return;
      word.style.fontSize = "";
      const maxWidth = Math.max(0, slide.clientWidth - 32);
      if (!maxWidth) return;
      let size = parseFloat(getComputedStyle(word).fontSize);
      while (word.scrollWidth > maxWidth && size > 22) {
        size -= 1;
        word.style.fontSize = `${size}px`;
      }
    });
  }

  fitPlaceWords();
  window.addEventListener("resize", fitPlaceWords);

  function show(next) {
    index = (next + slides.length) % slides.length;
    slides.forEach((slide, slideIndex) => {
      const active = slideIndex === index;
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", String(!active));
    });
    if (status) {
      const word = slides[index].querySelector(".place-word")?.textContent?.trim() || "";
      status.textContent = word;
    }
  }

  function stop() {
    window.clearInterval(timer);
    timer = 0;
  }

  function play() {
    if (reducedMotion || timer) return;
    timer = window.setInterval(() => show(index + 1), 5200);
  }

  place.querySelectorAll("[data-dir]").forEach((button) => {
    button.addEventListener("click", () => {
      stop();
      show(index + Number(button.getAttribute("data-dir")));
      play();
    });
  });

  place.addEventListener("mouseenter", stop);
  place.addEventListener("mouseleave", play);
  place.addEventListener("focusin", stop);
  place.addEventListener("focusout", play);
  show(0);
  play();
}

const heroVisual = document.querySelector(".hero-visual");
if (heroVisual) {
  const heroSlides = [...heroVisual.querySelectorAll(".hero-slide")];
  const heroVideo = heroVisual.querySelector(".hero-video");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let heroIndex = 0;

  function tryPlayHeroVideo() {
    if (!heroVideo || reduceMotion || heroIndex !== 0) return;
    heroVideo.muted = true;
    heroVideo.defaultMuted = true;
    heroVideo.playsInline = true;
    const play = heroVideo.play();
    if (play?.catch) play.catch(() => {});
  }

  function syncHeroVideo(activeIndex) {
    if (!heroVideo) return;
    if (reduceMotion || activeIndex !== 0) {
      heroVideo.pause();
      return;
    }
    // Mobile Safari: un solo play() a DOMContentLoaded spesso fallisce
    // (preload metadata / Low Power). Riprova su ready + gesture.
    tryPlayHeroVideo();
    if (heroVideo.readyState < 2) {
      heroVideo.addEventListener("loadeddata", tryPlayHeroVideo, { once: true });
      heroVideo.addEventListener("canplay", tryPlayHeroVideo, { once: true });
    }
  }

  function showHero(next) {
    heroIndex = (next + heroSlides.length) % heroSlides.length;
    heroSlides.forEach((slide, slideIndex) => {
      const active = slideIndex === heroIndex;
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", String(!active));
    });
    syncHeroVideo(heroIndex);
  }

  heroVisual.querySelectorAll("[data-hero-dir]").forEach((button) => {
    button.addEventListener("click", () => {
      showHero(heroIndex + Number(button.dataset.heroDir));
    });
  });

  showHero(0);

  if (heroVideo && !reduceMotion) {
    const unlockHero = () => tryPlayHeroVideo();
    document.addEventListener("touchstart", unlockHero, { once: true, passive: true });
    document.addEventListener("click", unlockHero, { once: true });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") tryPlayHeroVideo();
    });
    window.addEventListener("pageshow", tryPlayHeroVideo);
  }
}

const chi = document.querySelector("#chi");

const form = document.querySelector("#proposta-form");
const formStatus = document.querySelector("#form-status");

function setInvalid(field, invalid) {
  if (!field) return;
  if (invalid) field.setAttribute("aria-invalid", "true");
  else field.removeAttribute("aria-invalid");
}

form?.addEventListener("submit", (event) => {
  event.preventDefault();
  const nome = form.querySelector("#nome");
  const email = form.querySelector("#email");
  const messaggio = form.querySelector("#messaggio");

  const nomeOk = nome.value.trim().length > 1;
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());
  const chiOk = Boolean(chi?.value);

  setInvalid(nome, !nomeOk);
  setInvalid(email, !emailOk);
  setInvalid(chi, !chiOk);

  if (!nomeOk || !emailOk || !chiOk) {
    formStatus.textContent = !nomeOk
      ? "Manca nome e cognome."
      : !emailOk
        ? "L'email non è completa."
        : "Scegli Aziende, Famiglia, Freelancer o Altro.";
    const firstInvalid = form.querySelector("[aria-invalid='true']");
    firstInvalid?.focus();
    return;
  }

  const chiLabel = chi.selectedOptions[0]?.textContent?.trim() || chi.value;
  const body = [
    `Nome e cognome: ${nome.value.trim()}`,
    `Email: ${email.value.trim()}`,
    `Chi: ${chiLabel}`,
    "",
    messaggio.value.trim() || "Nessun messaggio.",
  ].join("\n");

  const href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Informazioni Borgo Connesso — ${chiLabel}`)}&body=${encodeURIComponent(body)}`;
  formStatus.textContent = `Se il programma di posta non si apre, scrivi a ${CONTACT_EMAIL}.`;
  window.location.href = href;
});

form?.querySelectorAll("input, select, textarea").forEach((field) => {
  field.addEventListener("input", () => field.removeAttribute("aria-invalid"));
});

const pathRail = document.querySelector(".path-rail");
const pathSlides = pathRail ? [...pathRail.querySelectorAll(".path")] : [];
const pathCount = document.querySelector(".path-count");
const pathButtons = [...document.querySelectorAll("[data-path-dir]")];

function pathIndex() {
  if (!pathRail || !pathSlides.length) return 0;
  const step = pathSlides[0].offsetWidth + 14;
  if (!step) return 0;
  return Math.max(0, Math.min(pathSlides.length - 1, Math.round(pathRail.scrollLeft / step)));
}

function updatePathNav() {
  const index = pathIndex();
  if (pathCount) pathCount.textContent = `${index + 1} / ${pathSlides.length}`;
  pathButtons.forEach((button) => {
    const dir = Number(button.dataset.pathDir);
    button.disabled = index + dir < 0 || index + dir >= pathSlides.length;
  });
}

pathButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const target = pathSlides[pathIndex() + Number(button.dataset.pathDir)];
    if (!target || !pathRail) return;
    const left = target.getBoundingClientRect().left - pathRail.getBoundingClientRect().left + pathRail.scrollLeft;
    pathRail.scrollTo({ left, behavior: reducedMotion ? "auto" : "smooth" });
  });
});

pathRail?.addEventListener("scroll", updatePathNav, { passive: true });
pathRail?.addEventListener("scrollend", updatePathNav);
updatePathNav();

const seasonRoot = document.querySelector("#stagioni");
const seasonButton = seasonRoot?.querySelector(".season-switch");
if (seasonRoot && seasonButton) {
  const setSeason = (winter) => {
    seasonRoot.classList.toggle("is-inverno", winter);
    seasonButton.setAttribute("aria-pressed", String(winter));
    seasonButton.setAttribute("aria-label", winter ? "Passa all'estate" : "Passa all'inverno");
    const name = winter ? "inverno" : "estate";
    seasonRoot.querySelectorAll("[data-season]").forEach((el) => {
      const on = el.dataset.season === name;
      el.classList.toggle("is-on", on);
      if (el.classList.contains("season-panel")) {
        el.setAttribute("aria-hidden", String(!on));
      }
    });
  };

  seasonButton.addEventListener("click", () => {
    setSeason(!seasonRoot.classList.contains("is-inverno"));
  });
}

const whyList = document.querySelector(".why-list");
if (whyList) {
  if (reducedMotion) {
    whyList.classList.add("is-in");
  } else {
    const whyObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          whyList.classList.add("is-in");
          whyObserver.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    whyObserver.observe(whyList);
  }
}

const rebirthGrid = document.querySelector(".rebirth-grid");
const rebirthVideo = document.querySelector(".rebirth-video");
const rebirthSection = document.querySelector("#rinascita");
if (rebirthGrid) {
  if (reducedMotion) {
    rebirthGrid.classList.add("is-in");
  } else {
    const rebirthObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          rebirthGrid.classList.add("is-in");
          rebirthObserver.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    rebirthObserver.observe(rebirthGrid);
  }
}
if (rebirthVideo && rebirthSection && !reducedMotion) {
  const videoObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const play = rebirthVideo.play();
          if (play?.catch) play.catch(() => {});
        } else {
          rebirthVideo.pause();
        }
      });
    },
    { threshold: 0.2 },
  );
  videoObserver.observe(rebirthSection);
}

const offerList = document.querySelector(".offer-list");
if (offerList) {
  if (reducedMotion) {
    offerList.classList.add("is-in");
  } else {
    const offerObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          offerList.classList.add("is-in");
          offerObserver.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    offerObserver.observe(offerList);
  }
}

document.querySelectorAll(".tower-list--faro").forEach((list) => {
  if (reducedMotion) {
    list.classList.add("is-in");
    return;
  }
  const faroObserver = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        list.classList.add("is-in");
        faroObserver.disconnect();
      }
    },
    { threshold: 0.25 },
  );
  faroObserver.observe(list);
});

/* Hub / Outdoor accordion (M): entrambi chiusi su mobile/tablet */
(() => {
  const root = document.querySelector("[data-tower-acc]");
  if (!root) return;
  const items = [...root.querySelectorAll("[data-tower-acc-item]")];
  const mq = window.matchMedia("(max-width: 1040px)");

  function setOpen(item, open) {
    item.classList.toggle("is-open", open);
    const head = item.querySelector(".tower-acc-head");
    head?.setAttribute("aria-expanded", String(open));
    if (open) {
      const list = item.querySelector(".tower-list--faro");
      if (list) {
        list.classList.remove("is-in");
        void list.offsetWidth;
        list.classList.add("is-in");
      }
    }
  }

  function closeAll() {
    items.forEach((item) => setOpen(item, false));
  }

  items.forEach((item) => {
    const head = item.querySelector(".tower-acc-head");
    head?.addEventListener("click", () => {
      if (!mq.matches) return;
      const willOpen = !item.classList.contains("is-open");
      closeAll();
      if (willOpen) setOpen(item, true);
    });
  });

  mq.addEventListener("change", () => {
    if (!mq.matches) closeAll();
  });
})();

const tileBand = document.querySelector(".tile-band");
if (tileBand) {
  if (reducedMotion) {
    tileBand.classList.add("is-in");
  } else {
    const bandObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          tileBand.classList.add("is-in");
          bandObserver.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    bandObserver.observe(tileBand);
  }
}

const steps = document.querySelector(".steps");
if (steps) {
  const stepItems = [...steps.querySelectorAll(".step")];

  function revealSteps() {
    steps.classList.add("is-drawn");
    stepItems.forEach((item) => item.classList.add("is-in"));
  }

  if (reducedMotion) {
    revealSteps();
  } else {
    const stepObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          steps.classList.add("is-drawn");
          entry.target.classList.add("is-in");
          stepObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.35, rootMargin: "0px 0px -8% 0px" },
    );
    stepItems.forEach((item) => stepObserver.observe(item));
  }
}

const newsRotator = document.querySelector("[data-news-rotator]");
if (newsRotator) {
  const NEWS_MS = 5000;
  const feature = newsRotator.querySelector(".news-feature");
  const items = [...newsRotator.querySelectorAll(".news-list > li")];
  const dateEl = feature?.querySelector("[data-news-date]");
  const tagsEl = feature?.querySelector("[data-news-tags]");
  const mediaEl = feature?.querySelector("[data-news-media]");
  const imgEl = feature?.querySelector("[data-news-img]");
  const linkEl = feature?.querySelector("[data-news-link]");
  let index = Math.max(0, items.findIndex((item) => item.classList.contains("is-active")));
  let timer = 0;

  function paintNews(next) {
    if (!feature || !items.length) return;
    let cursor = ((next % items.length) + items.length) % items.length;
    let guard = 0;
    while (getComputedStyle(items[cursor]).display === "none" && guard < items.length) {
      cursor = (cursor + 1) % items.length;
      guard += 1;
    }
    index = cursor;
    const item = items[index];

    items.forEach((li, i) => {
      const on = i === index;
      li.classList.toggle("is-active", on);
      li.setAttribute("aria-selected", String(on));
      li.tabIndex = on ? 0 : -1;
    });

    const apply = () => {
      if (dateEl) {
        dateEl.textContent = item.dataset.date || "";
        dateEl.setAttribute("datetime", item.dataset.datetime || "");
      }
      if (tagsEl) {
        const tags = (item.dataset.tags || "").split("|").map((tag) => tag.trim()).filter(Boolean);
        tagsEl.replaceChildren(...tags.map((tag) => {
          const chip = document.createElement("span");
          chip.textContent = tag;
          return chip;
        }));
      }
      if (imgEl) {
        imgEl.src = item.dataset.img || imgEl.src;
        imgEl.alt = item.dataset.alt || "";
      }
      if (mediaEl) mediaEl.setAttribute("href", item.dataset.href || "#");
      if (linkEl) {
        linkEl.textContent = item.dataset.title || "";
        linkEl.setAttribute("href", item.dataset.href || "#");
      }
      feature.classList.remove("is-swap");
    };

    if (reducedMotion) {
      apply();
      return;
    }

    feature.classList.add("is-swap");
    window.setTimeout(apply, 220);
  }

  function stopNews() {
    window.clearInterval(timer);
    timer = 0;
  }

  function playNews() {
    stopNews();
    if (reducedMotion || items.length < 2) return;
    timer = window.setInterval(() => paintNews(index + 1), NEWS_MS);
  }

  items.forEach((item, itemIndex) => {
    item.addEventListener("click", () => {
      paintNews(itemIndex);
      playNews();
    });
    item.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      paintNews(itemIndex);
      playNews();
    });
  });

  newsRotator.addEventListener("mouseenter", stopNews);
  newsRotator.addEventListener("mouseleave", playNews);
  newsRotator.addEventListener("focusin", stopNews);
  newsRotator.addEventListener("focusout", (event) => {
    if (!newsRotator.contains(event.relatedTarget)) playNews();
  });

  const newsList = newsRotator.querySelector(".news-list");
  if (newsList && "ResizeObserver" in window) {
    const newsResize = new ResizeObserver(() => {
      if (getComputedStyle(items[index]).display === "none") paintNews(0);
    });
    newsResize.observe(newsList);
  }

  paintNews(index);
  playNews();
}

function initReteRails() {
  const rail = document.querySelector("[data-rete-rail]");
  if (!rail) return;
  const tones = ["#f5f5f5", "#bcbcbc", "#e0e0e0", "#c8c8c8", "#ededed", "#d0d0d0"];
  rail.querySelectorAll("[data-rete-set] .rete-card").forEach((card, index) => {
    card.style.setProperty("--tone", tones[index] || "#ffffff");
  });
  initReteRail(rail, 0);
}

function initReteRail(rail, start) {
  const set = rail?.querySelector("[data-rete-set]");
  if (!rail || !set) return;

  const clone = set.cloneNode(true);
  clone.setAttribute("aria-hidden", "true");
  clone.removeAttribute("data-rete-set");
  set.parentElement.append(clone);

  let held = false;
  let offscreen = false;
  let dragging = false;
  let lastX = 0;
  let wheelTimer = 0;
  let releaseTimer = 0;
  let x = start || 0;
  const speed = reducedMotion ? 0 : 0.72;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const resting = () => held || offscreen || dragging;

  const loopWidth = () => set.offsetWidth;

  const apply = () => {
    const width = loopWidth();
    if (width > 0) x = ((x % width) + width) % width;
    rail.scrollLeft = x;
  };

  const syncFromRail = () => {
    x = rail.scrollLeft;
  };

  const scheduleRelease = (delay) => {
    window.clearTimeout(releaseTimer);
    releaseTimer = window.setTimeout(() => {
      syncFromRail();
      held = (finePointer && rail.matches(":hover")) || rail.matches(":focus-within");
    }, delay);
  };

  const tick = () => {
    if (!resting() && speed) {
      x += speed;
      apply();
    }
    requestAnimationFrame(tick);
  };

  rail.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse") {
      held = true;
      return;
    }
    if (event.button !== 0) return;
    dragging = true;
    syncFromRail();
    lastX = event.clientX;
    rail.classList.add("is-dragging");
    if (rail.setPointerCapture) rail.setPointerCapture(event.pointerId);
  });

  rail.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const dx = event.clientX - lastX;
    lastX = event.clientX;
    x -= dx;
    apply();
  });

  const endDrag = () => {
    dragging = false;
    rail.classList.remove("is-dragging");
  };

  rail.addEventListener("pointerup", endDrag);
  rail.addEventListener("pointercancel", endDrag);

  rail.addEventListener("touchstart", () => {
    held = true;
  }, { passive: true });
  rail.addEventListener("touchend", () => scheduleRelease(80), { passive: true });
  rail.addEventListener("touchcancel", () => scheduleRelease(80), { passive: true });
  rail.addEventListener("scroll", () => {
    if (!held || dragging) return;
    scheduleRelease(180);
  }, { passive: true });

  if (finePointer) {
    rail.addEventListener("mouseenter", () => {
      held = true;
    });
    rail.addEventListener("mouseleave", () => {
      held = rail.matches(":focus-within");
    });
  }
  rail.addEventListener("focusin", () => {
    held = true;
  });
  rail.addEventListener("focusout", (event) => {
    if (!rail.contains(event.relatedTarget)) held = rail.matches(":hover");
  });

  rail.addEventListener(
    "wheel",
    (event) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      held = true;
      window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => {
        syncFromRail();
        held = rail.matches(":hover") || rail.matches(":focus-within");
      }, 900);
    },
    { passive: true }
  );

  rail.addEventListener("keydown", (event) => {
    const step = 320;
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    syncFromRail();
    x += event.key === "ArrowRight" ? step : -step;
    apply();
    event.preventDefault();
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      ([entry]) => {
        offscreen = !entry.isIntersecting;
      },
      { threshold: 0.15 }
    );
    observer.observe(rail);
  }

  requestAnimationFrame(tick);
}

if (document.querySelector("[data-rete-rail]")) initReteRails();


/* --------------------------------------------------------------------------
   NEL SOGGIORNO · card impilate (sezione id="soggiorno")
   - Dove si fermano le card: --sog-top nel CSS (sotto la foresta).
   - Mentre scorri, la card coperta dalla successiva si rimpicciolisce (fino
     al 6%), si inclina di 1,5° e si scurisce un poco.
   - Con "riduci movimento" attivo le card si impilano lo stesso, senza effetti.
   -------------------------------------------------------------------------- */
function initSoggiornoStack() {
  const room = document.querySelector("[data-sog-stack]");
  if (!room) return;
  const cards = [...room.querySelectorAll(".sog-card")];
  // --sog-top resta quello del CSS (sotto la foresta).
  room.style.removeProperty("--sog-top");

  if (reducedMotion) return;

  let ticking = false;
  const update = () => {
    ticking = false;
    cards.forEach((card, i) => {
      const next = cards[i + 1];
      if (!next) return;
      const a = card.getBoundingClientRect();
      const b = next.getBoundingClientRect();
      // 0 = la successiva è ancora lontana, 1 = la copre del tutto
      const cover = Math.min(1, Math.max(0, 1 - (b.top - a.top) / a.height));
      if (cover > 0) {
        const tilt = i % 2 ? 1.5 : -1.5;
        card.style.transform = `scale(${1 - cover * 0.06}) rotate(${cover * tilt}deg)`;
        card.style.filter = `brightness(${1 - cover * 0.12})`;
      } else {
        card.style.transform = "";
        card.style.filter = "";
      }
    });
  };
  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  update();
}

initSoggiornoStack();

/* Foresta fissa: sale intera allo scroll (niente parallax tra layer → niente riga) */
function initHeroForest() {
  const scene = document.querySelector(".forest-dock-scene");
  const fill = document.querySelector(".forest-dock-fill");
  if (!scene || !fill) return;

  const root = document.documentElement;
  // Testo nella fascia verde: quando la foresta si ferma le scivola sotto
  // sfumando (maschera in CSS su --fg-cut) e non rispunta tra gli alberi.
  const underText = document.querySelector(".forest-green__inner");
  const band = document.querySelector(".forest-green");
  const firstCard = document.querySelector(".sog-card");
  const after = document.querySelector("#borgo");
  // Altezza del disegno (base → cima alberi) dalla larghezza, senza
  // parallax: così lo stop non salta mentre scorri.
  // 610/2000 ≈ silhouette fino alle cime dei pini laterali.
  const artWidthNatural = () => {
    const img = scene.querySelector(".hero-bottom__svg") || scene.querySelector("img");
    const w = img ? img.getBoundingClientRect().width : window.innerWidth;
    const fitNow = parseFloat(root.style.getPropertyValue("--forest-fit") || "1") || 1;
    return w / fitNow;
  };
  // 650/2000: dalle radici alle cime dei pini laterali (con un filo di aria)
  const forestSpanNatural = () => Math.round(artWidthNatural() * 650 / 2000);

  let lastFit = null;

  // Stop come immagine 1: alberi INTERI + testo TUTTO. Se non ci stanno,
  // --forest-fit riduce il disegno tenendo la stessa inquadratura.
  const forestRestTop = () => {
    const vh = window.innerHeight;
    const bandH = (band && band.offsetHeight) || Math.round(vh * 0.35);
    const maxRest = Math.max(0, vh - bandH - 12);
    const budget = Math.max(Math.round(vh * 0.4), maxRest);
    const span1 = forestSpanNatural();
    const pad = 16;
    let fit = 1;
    if (span1 + pad > budget) fit = Math.max(0.72, budget / (span1 + pad));
    const fitStr = fit.toFixed(3);
    if (fitStr !== lastFit) {
      lastFit = fitStr;
      root.style.setProperty("--forest-fit", fitStr);
    }
    const span = span1 * fit;
    const minRest = Math.ceil(span) + pad;
    if (minRest <= maxRest) {
      const preferred = Math.round(vh * 0.48);
      return Math.max(minRest, Math.min(maxRest, preferred));
    }
    return maxRest;
  };
  // Titolo sul video: sparisce dietro gli alberi mentre la foresta sale
  const copy = document.querySelector(".hero-copy");
  const art = scene.querySelector(".layer-2 img");
  const COPY_FADE = 72; // altezza della sfumatura, come nel CSS di .hero-copy
  let lastCut = null;
  let lastRest = null;
  let lastBandCut = null;
  let lastCopyCut = null;
  let lastCovered = null;
  let lastDone = null;
  let lastAtRest = null;
  let lastExtra = -1;
  let cachedRest = 0;
  let cachedMaxExtra = 0;
  // Cielo a pila chiusa: scende con html.forest-done (CSS), sale insieme
  // alle card e si blocca con la cresta in cima allo schermo. L'ultima card
  // non viene mai inclinata né scalata, quindi la sua posizione dice di
  // quanto la pila si è sganciata.
  const sky = document.querySelector(".sky-dock");
  const skyRidge = sky && sky.querySelector(".sky-dock__ridge");
  const stackCards = document.querySelectorAll(".sog-card");
  const lastCard = stackCards[stackCards.length - 1];
  // Cielo pieno sopra le cime: almeno sotto il bordo basso del «+»,
  // così il cerchio resta nell'azzurro su ogni layout/device.
  const skyLockTop = () => {
    const plus = document.querySelector(".rail-show");
    if (plus) {
      const r = plus.getBoundingClientRect();
      // Aria di cielo pieno sotto il «+», sopra qualsiasi cima
      return Math.ceil(r.bottom + 20);
    }
    return 56;
  };
  let lastCardStuckTop = 0;
  let skyMaxRise = 0;
  let lastSkyFollow = null;
  let phonePortrait = window.matchMedia("(max-width: 720px) and (orientation: portrait)").matches;
  let fillH = 0;
  let artWCached = 0;
  /* Mobile: lerp leggero + secondari throttled → meno scatti su iOS */
  let displayExtra = 0;
  let targetExtra = 0;
  let liftRaf = 0;
  let secondaryAcc = 0;
  const LERP = 0.42;
  const SECONDARY_MS = 32;

  // rest/fit solo al resize: ricalcolarli a ogni scroll faceva scattare i livelli
  const recomputeLayout = () => {
    phonePortrait = window.matchMedia("(max-width: 720px) and (orientation: portrait)").matches;
    lastFit = null;
    cachedRest = forestRestTop();
    if (cachedRest !== lastRest) {
      lastRest = cachedRest;
      root.style.setProperty("--forest-rest-top", `${cachedRest}px`);
    }
    cachedMaxExtra = Math.max(0, window.innerHeight - cachedRest);
    fillH = fill.offsetHeight || window.innerHeight;
    artWCached = (art && art.offsetWidth) || 0;
    if (lastCard) {
      // Dove si ferma l'ultima card (il suo top sticky, in px)
      const stuck = parseFloat(getComputedStyle(lastCard).top);
      lastCardStuckTop = Number.isFinite(stuck)
        ? stuck
        : cachedRest + 8 + (stackCards.length - 1) * 12;
    }
    if (sky && skyRidge) {
      // Di quanto può salire il cielo prima di bloccarsi: resta in vista
      // la cresta, con un filo di cielo sopra le cime.
      const ridgeH = skyRidge.getBoundingClientRect().height;
      skyMaxRise = Math.max(0, sky.offsetHeight - ridgeH - skyLockTop());
    }
    // Con il prato in vista il clearance lo dà il CSS (html.forest-done).
    // Prima, mentre c'è ancora la foresta, basta un filo sopra il bordo.
    if (!document.documentElement.classList.contains("forest-done")) {
      const forestH = scene.offsetHeight || 320;
      root.style.setProperty(
        "--float-dock-clearance",
        `${Math.round(Math.max(16, forestH * 0.22))}px`
      );
    } else {
      root.style.removeProperty("--float-dock-clearance");
    }
  };

  /* Solo compositor: niente getBoundingClientRect, niente var su :root */
  const applyLift = (extra) => {
    if (extra === lastExtra) return;
    lastExtra = extra;
    const y = -extra;
    scene.style.transform = `translate3d(0, ${y}px, 0)`;
    /* Pixel fissi (no calc%): su Safari il mix %/px scattava */
    const fillY = Math.max(0, fillH - extra);
    fill.style.transform = `translate3d(0, ${fillY}px, 0)`;
  };

  const updateSecondary = (extra, y) => {
    const vh = window.innerHeight;
    const sceneBottom = vh - extra;
    const rest = cachedRest;

    let bandTop = 0;
    let underTop = 0;
    let firstCardTop = 0;
    let copyBox = null;
    let afterTop = Infinity;
    let lastCardTop = 0;
    if (band) bandTop = band.getBoundingClientRect().top;
    if (underText && !phonePortrait) underTop = underText.getBoundingClientRect().top;
    if (firstCard) firstCardTop = firstCard.getBoundingClientRect().top;
    if (copy) copyBox = copy.getBoundingClientRect();
    if (after) afterTop = after.getBoundingClientRect().top;
    if (sky && lastCard) lastCardTop = lastCard.getBoundingClientRect().top;

    const atRest = extra >= cachedMaxExtra && cachedMaxExtra > 0;
    if (atRest !== lastAtRest) {
      lastAtRest = atRest;
      root.classList.toggle("forest-at-rest", atRest);
    }
    if (band) {
      if (band.dataset.fgPad) {
        delete band.dataset.fgPad;
        band.style.paddingTop = "";
      }
      const bandCut = Math.max(0, Math.ceil(sceneBottom - bandTop));
      if (bandCut !== lastBandCut) {
        lastBandCut = bandCut;
        band.style.setProperty("--fg-band-cut", `${bandCut}px`);
      }
      if (firstCard) {
        const covered = firstCardTop <= rest + 24;
        if (covered !== lastCovered) {
          lastCovered = covered;
          band.classList.toggle("is-covered", covered);
        }
      }
    }
    if (underText) {
      if (phonePortrait) {
        if (lastCut !== "off") {
          lastCut = "off";
          underText.style.removeProperty("--fg-cut");
          underText.style.removeProperty("--fg-fade");
        }
      } else {
        const cut = Math.max(-40, Math.ceil(sceneBottom - underTop));
        if (cut !== lastCut) {
          lastCut = cut;
          underText.style.setProperty("--fg-cut", `${cut}px`);
          underText.style.setProperty("--fg-fade", `36px`);
        }
      }
    }
    if (copy && copyBox) {
      const treeLine = artWCached * 0.21;
      const clearAtStart = vh - copyBox.bottom - COPY_FADE - 8;
      const lineHeight = Math.max(0, Math.min(treeLine, clearAtStart));
      const copyCut = Math.round(
        Math.min(copyBox.height + COPY_FADE + 8, Math.max(-8, sceneBottom - lineHeight - copyBox.top))
      );
      if (copyCut !== lastCopyCut) {
        lastCopyCut = copyCut;
        copy.style.setProperty("--copy-cut", `${copyCut}px`);
      }
    }

    if (after) {
      const done = y >= cachedMaxExtra && afterTop < vh - 4;
      if (done !== lastDone) {
        lastDone = done;
        document.documentElement.classList.toggle("forest-done", done);
        if (done) root.style.removeProperty("--float-dock-clearance");
        else {
          const forestH = scene.offsetHeight || 320;
          root.style.setProperty(
            "--float-dock-clearance",
            `${Math.round(Math.max(16, forestH * 0.22))}px`
          );
        }
      }
    }

    if (sky && lastCard) {
      const follow = Math.round(
        Math.max(-skyMaxRise, Math.min(0, lastCardTop - lastCardStuckTop))
      );
      if (follow !== lastSkyFollow) {
        lastSkyFollow = follow;
        sky.style.transform = follow ? `translate3d(0, ${follow}px, 0)` : "";
      }
    }
  };

  const tickLift = (now) => {
    liftRaf = 0;
    const y = Math.max(0, window.scrollY || window.pageYOffset || 0);
    targetExtra = Math.min(y, cachedMaxExtra);

    if (!reducedMotion && (phonePortrait || window.innerWidth <= 1040)) {
      const delta = targetExtra - displayExtra;
      if (Math.abs(delta) < 0.35) displayExtra = targetExtra;
      else displayExtra += delta * LERP;
    } else {
      displayExtra = targetExtra;
    }

    applyLift(displayExtra);

    secondaryAcc += 16;
    const needSecondary =
      secondaryAcc >= SECONDARY_MS || Math.abs(targetExtra - displayExtra) < 0.35;
    if (needSecondary) {
      secondaryAcc = 0;
      updateSecondary(displayExtra, y);
    }

    if (Math.abs(targetExtra - displayExtra) >= 0.35) {
      liftRaf = requestAnimationFrame(tickLift);
    }
  };

  const onScroll = () => {
    if (!liftRaf) liftRaf = requestAnimationFrame(tickLift);
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => {
    recomputeLayout();
    displayExtra = Math.min(
      Math.max(0, window.scrollY || 0),
      cachedMaxExtra
    );
    targetExtra = displayExtra;
    lastExtra = -1;
    applyLift(displayExtra);
    updateSecondary(displayExtra, window.scrollY || 0);
  });
  recomputeLayout();
  displayExtra = Math.min(Math.max(0, window.scrollY || 0), cachedMaxExtra);
  targetExtra = displayExtra;
  applyLift(displayExtra);
  updateSecondary(displayExtra, window.scrollY || 0);
}

initHeroForest();

/* Hero fermo dietro la foresta: misura quanto deve durare lo sticky e dove
   si aggancia. Il video resta fermo per tutta la pila di card, così tra gli
   alberi si vede sempre lui; si sgancia quando la sezione dopo la pila
   arriva alla base della foresta. */
function initHeroHold() {
  const wrap = document.querySelector(".hero-wrap");
  const hero = wrap && wrap.querySelector(".hero");
  const next = wrap && wrap.nextElementSibling;
  if (!wrap || !hero || !next) return;
  const stage = next.classList.contains("forest-stage") ? next : null;

  const measure = () => {
    const wrapTop = wrap.getBoundingClientRect().top;
    // Allineato a --forest-rest-top calcolato da initHeroForest
    const raw = getComputedStyle(document.documentElement).getPropertyValue("--forest-rest-top");
    const forestRest = Math.round(parseFloat(raw) || window.innerHeight * 0.48);
    const hold = stage
      ? Math.round(stage.getBoundingClientRect().bottom - wrapTop - forestRest)
      : Math.round(next.getBoundingClientRect().top - wrapTop);
    const stickTop = Math.round(wrapTop + (window.scrollY || 0));
    if (hold > 0) wrap.style.setProperty("--hero-hold", `${hold}px`);
    wrap.style.setProperty("--hero-stick-top", `${Math.max(0, stickTop)}px`);
  };

  measure();
  window.addEventListener("resize", measure);
  window.addEventListener("load", measure);
  if ("ResizeObserver" in window) {
    const watch = new ResizeObserver(measure);
    watch.observe(hero);
    if (stage) watch.observe(stage);
  }
}

initHeroHold();

/* Float-dock: compare solo quando inizia l’area «Perché» (#borgo) */
function initFloatDockReveal() {
  const dock = document.querySelector(".float-dock");
  const plus = document.querySelector(".rail-show");
  const trigger = document.querySelector("#borgo");
  if (!dock || !trigger) return;

  const setVisible = (show) => {
    dock.classList.toggle("is-on", show);
    dock.toggleAttribute("inert", !show);
    dock.setAttribute("aria-hidden", show ? "false" : "true");
    // Il «+» in alto compare insieme alla barra in fondo
    if (plus) {
      plus.classList.toggle("is-on", show);
      plus.toggleAttribute("inert", !show);
      plus.setAttribute("aria-hidden", show ? "false" : "true");
    }
  };

  const update = () => {
    setVisible(trigger.getBoundingClientRect().top <= window.innerHeight * 0.92);
  };

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.some((e) => e.isIntersecting);
        if (hit) setVisible(true);
        else update();
      },
      { root: null, threshold: 0, rootMargin: "0px 0px 0px 0px" }
    );
    io.observe(trigger);
  }

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      update();
    });
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("scroll", onScroll, { passive: true, capture: true });
  window.addEventListener("resize", onScroll);
  update();
}

initFloatDockReveal();

/* --------------------------------------------------------------------------
   Cast stage — gallery a espansione (pattern MoonArt) su #team-gallery
   -------------------------------------------------------------------------- */
function initCastStage() {
  const root = document.querySelector("[data-cast-stage]");
  if (!root) return;

  const cards = [...root.querySelectorAll(".cast-stage__card")];
  const dotsWrap = root.querySelector("[data-cast-dots]");
  const elNo = root.querySelector("[data-cast-no]");
  const elTitle = root.querySelector("[data-cast-title]");
  const elBlurb = root.querySelector("[data-cast-blurb]");
  const elWho = root.querySelector("[data-cast-who]");
  const cta = root.querySelector("[data-cast-cta]");
  if (!cards.length || !dotsWrap) return;

  const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
  const HOLD = 4200;
  const fine = window.matchMedia("(pointer: fine)").matches;
  const desktop = window.matchMedia("(min-width: 821px)").matches;
  let active = 0;
  let timer = null;
  let inView = false;

  const dots = cards.map((card, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cast-stage__dot" + (i === 0 ? " is-on" : "");
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-label", `Mostra ${card.dataset.who}: ${card.dataset.title}`);
    btn.setAttribute("aria-selected", i === 0 ? "true" : "false");
    btn.addEventListener("click", () => {
      stop();
      activate(i, true);
      play();
    });
    dotsWrap.appendChild(btn);
    return btn;
  });

  const splitWords = (node) => {
    const text = node.textContent;
    node.textContent = "";
    const words = [];
    text.split(" ").forEach((w, i, arr) => {
      const wm = document.createElement("span");
      wm.className = "wm";
      wm.style.display = "inline-block";
      wm.style.overflow = "hidden";
      wm.style.verticalAlign = "top";
      const ww = document.createElement("span");
      ww.className = "ww";
      ww.style.display = "inline-block";
      ww.textContent = w;
      wm.appendChild(ww);
      node.appendChild(wm);
      if (i < arr.length - 1) node.appendChild(document.createTextNode(" "));
      words.push(ww);
    });
    return words;
  };

  const animateScene = () => {
    if (reducedMotion) return;
    if (elNo?.parentElement) {
      elNo.parentElement.animate(
        [
          { opacity: 0, transform: "translateY(8px) scale(0.94)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 420, easing: EASE, fill: "both" }
      );
    }
    if (elTitle) {
      splitWords(elTitle).forEach((w, i) =>
        w.animate(
          [{ transform: "translateY(115%)" }, { transform: "translateY(0)" }],
          { duration: 620, delay: 80 + i * 90, easing: EASE, fill: "both" }
        )
      );
    }
    if (elBlurb) {
      elBlurb.animate(
        [
          { opacity: 0, transform: "translateY(12px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 520, delay: 220, easing: EASE, fill: "both" }
      );
    }
  };

  const activate = (index, animate) => {
    active = (index + cards.length) % cards.length;
    cards.forEach((card, i) => card.classList.toggle("is-active", i === active));
    dots.forEach((dot, i) => {
      const on = i === active;
      dot.classList.toggle("is-on", on);
      dot.setAttribute("aria-selected", on ? "true" : "false");
    });
    const card = cards[active];
    const accent = card.dataset.accent || "#ff6f66";
    root.style.setProperty("--cast-accent", accent);
    if (elNo) elNo.textContent = String(active + 1).padStart(2, "0");
    if (elTitle) elTitle.textContent = card.dataset.title || "";
    if (elBlurb) elBlurb.textContent = card.dataset.blurb || "";
    if (elWho) elWho.textContent = card.dataset.who || "";
    if (cta && card.dataset.percorso) {
      cta.href = `#percorsi`;
      cta.dataset.percorso = card.dataset.percorso;
    }
    if (animate) animateScene();

    if (!desktop) {
      card.scrollIntoView({ inline: "center", block: "nearest", behavior: reducedMotion ? "auto" : "smooth" });
    }
  };

  const next = () => activate(active + 1, true);
  const stop = () => {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  };
  const play = () => {
    if (reducedMotion || !desktop || !inView) return;
    stop();
    timer = setInterval(next, HOLD);
  };

  cards.forEach((card, i) => {
    if (fine) {
      card.addEventListener("mouseenter", () => {
        stop();
        activate(i, true);
      });
      card.addEventListener("mouseleave", play);
    }
    card.addEventListener("click", () => {
      stop();
      activate(i, true);
      play();
    });
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        stop();
        activate(i, true);
        play();
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        stop();
        activate(active + 1, true);
        cards[active].focus();
        play();
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        stop();
        activate(active - 1, true);
        cards[active].focus();
        play();
      }
    });
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else play();
  });

  new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        inView = entry.isIntersecting;
        if (entry.isIntersecting) play();
        else stop();
      });
    },
    { threshold: 0.28 }
  ).observe(root);

  activate(0, false);
}

initCastStage();
