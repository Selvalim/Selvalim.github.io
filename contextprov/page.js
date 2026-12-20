const $ = (selector) => document.querySelector(selector);
const cover = $(".player img");
const poster = $(".poster");
const chapterButtons = [...document.querySelectorAll(".chapters button")];
const scrollToPlayer = () => $(".player").scrollIntoView({ block: "center" });
const videoId = new URL($(".youtube").href).pathname.slice(1);
let frame, youtube, clock;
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
  // The iframe also works when the optional chapter tracking API is blocked.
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
function highlightChapter(time) {
  chapterButtons.forEach((button, i) => {
    const isHere =
      time >= Math.floor(+button.dataset.time) &&
      time < Math.floor(+(chapterButtons[i + 1]?.dataset.time || 142.75));
    button.classList.toggle("active", isHere);
    button.setAttribute("aria-current", String(isHere));
  });
}
document.querySelectorAll("[data-time]").forEach(
  (button) =>
    (button.onclick = () => {
      if (!button.closest(".chapters") || matchMedia("(max-width:850px)").matches) scrollToPlayer();
      playYouTube(Number(button.dataset.time));
    }),
);
const guide = $(".guide"),
  legend = $("#legend");

const roles = {
  Goal: "#CE5555",
  Instruction: "#7EA278",
  Tools: "#9A86BE",
  Knowledge: "#6582B8",
  Artifact: "#D0A64B",
  State: "#E49BC5",
  Memory: "#AD9888",
};
for (const target of [$("#roles"), $(".role-key")]) {
  for (const [name, color] of Object.entries(roles)) {
    const label = document.createElement("span");
    const swatch = document.createElement("i");
    swatch.style.backgroundColor = color;
    label.append(swatch, name);
    target.append(label);
  }
}
const tabs = [...document.querySelectorAll(".views [role=tab]")];
function selectView(button) {
  for (const tab of tabs) {
    const active = tab === button;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    const panel = document.getElementById(tab.getAttribute("aria-controls"));
    panel.hidden = !active;
    // Load each view on first display and keep its selection when switching tabs.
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
$(".restore").onclick = () => {
  const frame = $("#trace iframe");
  frame.src = frame.src;
};

function explain(show) {
  legend.hidden = !show;
  guide.setAttribute("aria-expanded", String(show));
  guide.textContent = show ? "×" : "?";
}
guide.onclick = () => explain(legend.hidden);
document.addEventListener("click", (e) => {
  if (e.target !== guide && !legend.contains(e.target)) explain(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") explain(false);
});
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

for (const trigger of document.querySelectorAll(".paper-figure, .evidence")) {
  trigger.onclick = (event) => {
    if (trigger.tagName === "A" && (event.metaKey || event.ctrlKey || event.shiftKey || !dialog.showModal))
      return;
    event.preventDefault();
    const article = trigger.closest("article");
    const link = article.querySelector(".paper-figure");
    const image = link.querySelector("img");
    figureTitle = article.querySelector("h3").textContent;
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
