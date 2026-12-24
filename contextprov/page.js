const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

// 1. SEVEN CONTEXT UNIT ROLE SWATCHES
const roles = {
  Goal: "#CE5555",
  Instruction: "#7EA278",
  Tools: "#9A86BE",
  Knowledge: "#6582B8",
  Artifact: "#D0A64B",
  State: "#E49BC5",
  Memory: "#AD9888",
};
for (const target of $$("#roles, .role-key")) {
  for (const [name, color] of Object.entries(roles)) {
    const label = document.createElement("span");
    const swatch = document.createElement("i");
    swatch.style.backgroundColor = color;
    label.append(swatch, name);
    target.append(label);
  }
}

// 2. HELPER: ENSURE LAZY IFRAME IS LOADED & POST PRESET MESSAGE
function sendDemoPreset(frame, payload) {
  if (!frame) return;
  if (frame.dataset.src) {
    const url = new URL(frame.dataset.src, location.href);
    if (payload.units) url.searchParams.set("units", payload.units);
    if (payload.op) url.searchParams.set("op", payload.op);
    if (payload.rule) url.searchParams.set("rule", payload.rule);
    frame.src = url.href;
    frame.removeAttribute("data-src");
    return;
  }
  if (frame.contentWindow) {
    frame.contentWindow.postMessage({ type: "contextprov:preset", ...payload }, "*");
  }
}

function activateChip(clicked, groupSelector) {
  const container = clicked.closest(groupSelector);
  if (!container) return;
  container.querySelectorAll(".chip").forEach((btn) => btn.classList.toggle("active", btn === clicked));
}

// 3. HERO STAGE SWITCHER (ANNOTATED OVERVIEW <-> LIVE RADIAL SNAPSHOT)
const heroTabs = $$(".stage-switch [role=tab]");
const heroDesc = $("#hero-stage-desc");
function selectHeroMode(button) {
  for (const tab of heroTabs) {
    const active = tab === button;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    const panel = document.getElementById(tab.getAttribute("aria-controls"));
    panel.hidden = !active;
    const frame = panel.querySelector("iframe[data-src]");
    if (active && frame) {
      frame.src = frame.dataset.src;
      frame.removeAttribute("data-src");
    }
  }
  if (heroDesc) {
    heroDesc.textContent =
      button.id === "hero-tab-live"
        ? "Interactive radial snapshot: hover or click any context unit to trace how Global and Local contexts enter an operation."
        : "Three linked views connect automated rule screening (C) with cross-agent timeline provenance (A) and per-operation radial context mapping (B).";
  }
}
heroTabs.forEach((tab) => {
  tab.onclick = () => selectHeroMode(tab);
});

$$("[data-hero-op]").forEach((btn) => {
  btn.onclick = () => {
    activateChip(btn, ".preset-group");
    const op = btn.dataset.heroOp;
    const kicker = $("#hero-op-kicker");
    if (kicker) kicker.textContent = "Interactive Preview · Operation " + op;
    sendDemoPreset($("#hero-snapshot-frame"), { op });
  };
});

// 4. SYSTEM TABS & CALLOUT JUMPS
const tabs = $$(".views [role=tab]");
function selectView(button) {
  for (const tab of tabs) {
    const active = tab === button;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    const panel = document.getElementById(tab.getAttribute("aria-controls"));
    panel.hidden = !active;
    const frame = panel.querySelector("iframe[data-src]");
    if (active && frame) {
      frame.src = frame.dataset.src;
      frame.removeAttribute("data-src");
    }
  }
}
tabs.forEach((tab, index) => {
  tab.onclick = () => selectView(tab);
  tab.onkeydown = (e) => {
    const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const button = tabs[(next + tabs.length) % tabs.length];
    button.focus();
    selectView(button);
  };
});

$$("[data-jump-view]").forEach((card) => {
  card.onclick = () => {
    const targetTab = document.getElementById(card.dataset.jumpView);
    if (targetTab) selectView(targetTab);
  };
});

// 5. GUIDED INTERACTIVE PRESETS FOR PROVENANCE, SNAPSHOT, AND DIAGNOSIS VIEWS
let currentProvUnits = "A0:S0:A0U5";
$$("[data-prov-units]").forEach((btn) => {
  btn.onclick = () => {
    activateChip(btn, ".preset-row");
    currentProvUnits = btn.dataset.provUnits;
    $("#prov-caption").textContent = btn.dataset.provCaption;
    $("#prov-deep-link").href = "./demo/index.html?units=" + encodeURIComponent(currentProvUnits);
    sendDemoPreset($("#prov-frame"), { units: currentProvUnits });
  };
});

$(".restore").onclick = () => {
  const firstChip = $("[data-prov-units]");
  if (firstChip) firstChip.click();
  const frame = $("#prov-frame");
  frame.src = "./demo/index.html?view=provenance&units=" + encodeURIComponent(currentProvUnits);
};

$$("[data-snap-op]").forEach((btn) => {
  btn.onclick = () => {
    activateChip(btn, ".preset-row");
    const op = btn.dataset.snapOp;
    $("#snap-title").textContent = btn.dataset.snapTitle;
    $("#snap-desc").textContent = btn.dataset.snapDesc;
    $("#snap-deep-link").href = "./demo/index.html?op=" + encodeURIComponent(op);
    sendDemoPreset($("#snap-frame"), { op });
  };
});

$$("[data-diag-rule]").forEach((btn) => {
  btn.onclick = () => {
    activateChip(btn, ".preset-row");
    const rule = btn.dataset.diagRule;
    $("#diag-caption").textContent = btn.dataset.diagCaption;
    $("#diag-deep-link").href = "./demo/index.html?rule=" + encodeURIComponent(rule);
    sendDemoPreset($("#diag-frame"), { rule });
  };
});

// 6. YOUTUBE VIDEO PLAYER & FULL-DURATION CHAPTER HIGHLIGHTING (4:56 = 296s)
const cover = $(".player img");
const poster = $(".poster");
const chapterButtons = $$(".chapters button");
const VIDEO_DURATION_SEC = 297;
const scrollToPlayer = () => $(".player").scrollIntoView({ block: "center" });
const videoId = new URL($(".youtube").href).pathname.slice(1);
let frame, youtube, clock;

function highlightChapter(time) {
  chapterButtons.forEach((button, i) => {
    const start = Number(button.dataset.time);
    const end = Number(chapterButtons[i + 1]?.dataset.time ?? VIDEO_DURATION_SEC);
    const isHere = time >= Math.floor(start) && time < Math.floor(end);
    button.classList.toggle("active", isHere);
    button.setAttribute("aria-current", String(isHere));
  });
}

function playYouTube(time) {
  if (youtube) {
    if (time !== undefined) youtube.seekTo(time, true);
    youtube.playVideo();
    return;
  }
  if (frame && time === undefined) return;
  const start = Math.floor(time || 0);
  const query = new URLSearchParams({
    autoplay: 1,
    playsinline: 1,
    enablejsapi: 1,
    origin: location.origin,
    start,
  });
  const src = "https://www.youtube-nocookie.com/embed/" + videoId + "?" + query;
  highlightChapter(time || 0);
  if (frame) {
    frame.src = src;
    return;
  }
  frame = document.createElement("iframe");
  frame.title = cover.alt;
  frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.src = src;
  poster.hidden = true;
  cover.replaceWith(frame);
  window.onYouTubeIframeAPIReady = () => {
    new YT.Player(frame, {
      events: {
        onReady: ({ target }) => {
          youtube = target;
        },
        onStateChange: ({ target, data }) => {
          clearInterval(clock);
          const update = () => highlightChapter(target.getCurrentTime());
          update();
          if (data === YT.PlayerState.PLAYING) clock = setInterval(update, 400);
        },
      },
    });
  };
  const api = document.createElement("script");
  api.src = "https://www.youtube.com/iframe_api";
  document.head.append(api);
}

$("#watch").onclick = (event) => {
  event.preventDefault();
  scrollToPlayer();
  playYouTube();
};
poster.onclick = () => playYouTube();
$$("[data-time]").forEach((button) => {
  button.onclick = () => {
    if (!button.closest(".chapters") || matchMedia("(max-width:930px)").matches) scrollToPlayer();
    playYouTube(Number(button.dataset.time));
  };
});

// 7. HIGH-RES FIGURE LIGHTBOX & EVIDENCE REGION CROPPING
const dialog = $("dialog");
const viewport = $(".frame");
const figureImage = $(".frame img");
const zoomButton = $(".zoom-figure");
const sheet = $(".sheet");
let figureTitle;

function zoomFigure(zoomed, x = 0.5, y = 0.5) {
  $("#figure-title").textContent = figureTitle;
  dialog.style.maxWidth = "";
  sheet.removeAttribute("style");
  figureImage.removeAttribute("style");
  viewport.classList.toggle("zoomed", zoomed);
  zoomButton.setAttribute("aria-pressed", String(zoomed));
  zoomButton.textContent = zoomed ? "Fit to window" : "Zoom in";
  viewport.scrollLeft = zoomed ? x * viewport.scrollWidth - viewport.clientWidth / 2 : 0;
  viewport.scrollTop = zoomed ? y * viewport.scrollHeight - viewport.clientHeight / 2 : 0;
}

// Coordinates use the paper figure scaled to 1000px wide.
function focusPanel(trigger, imageWidth) {
  const [left, top, width, height] = trigger.dataset.region.split(" ").map(Number);
  $("#figure-title").textContent = trigger.getAttribute("aria-label").replace("Enlarge ", "");
  dialog.style.maxWidth = Math.max(360, (imageWidth * width) / 1000) + "px";
  sheet.style.aspectRatio = width + "/" + height;
  sheet.style.width = "min(100%, " + (70 * width) / height + "dvh)";
  Object.assign(figureImage.style, {
    position: "absolute",
    left: (-100 * left) / width + "%",
    top: (-100 * top) / height + "%",
    width: 100000 / width + "%",
  });
  viewport.classList.add("zoomed");
  zoomButton.textContent = "Show full figure";
  zoomButton.setAttribute("aria-pressed", "true");
}

for (const trigger of $$(".paper-figure, .evidence")) {
  trigger.onclick = (event) => {
    if (trigger.tagName === "A" && (event.metaKey || event.ctrlKey || event.shiftKey || !dialog.showModal))
      return;
    event.preventDefault();
    const container = trigger.closest("article, section");
    const link = trigger.classList.contains("paper-figure")
      ? trigger
      : container.querySelector(".paper-figure");
    const image = link.querySelector("img");
    const heading = container.querySelector("h4, h3, h2");
    figureTitle = heading ? heading.textContent : "ContextProv Figure";
    figureImage.alt = image.alt;
    figureImage.src = link.href;
    figureImage.width = Number(image.getAttribute("width"));
    figureImage.height = Number(image.getAttribute("height"));
    $(".figure-tools a").href = link.href;
    dialog.showModal();
    zoomFigure(false);
    if (trigger.dataset.region) focusPanel(trigger, Number(image.getAttribute("width")));
  };
}

figureImage.onclick = (event) => {
  const bounds = figureImage.getBoundingClientRect();
  zoomFigure(
    !viewport.classList.contains("zoomed"),
    (event.clientX - bounds.left) / bounds.width,
    (event.clientY - bounds.top) / bounds.height,
  );
};
zoomButton.onclick = () => zoomFigure(!viewport.classList.contains("zoomed"));
$(".dialogHead button").onclick = () => dialog.close();
dialog.onclick = (event) => {
  if (event.target === dialog) dialog.close();
};

// 8. ONE-CLICK BIBTEX COPY
const copyBtn = $("#copy-bib");
if (copyBtn) {
  copyBtn.onclick = async () => {
    const text = $("#bibtex-code").textContent.trim();
    const label = copyBtn.querySelector("span");
    try {
      await navigator.clipboard.writeText(text);
      label.textContent = "Copied ✓";
      setTimeout(() => {
        label.textContent = "Copy BibTeX";
      }, 2000);
    } catch {
      const range = document.createRange();
      range.selectNodeContents($("#bibtex-code"));
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      label.textContent = "Selected ✓";
    }
  };
}
