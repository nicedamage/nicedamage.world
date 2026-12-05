// =========================
// SHARED WINDOW FOCUS
// =========================

const focusableWindows = [
  "about-window",
  "booking-window",
  "zines-window",
  "flash-window"
];

function focusWindow(target) {
  if (!target || target.classList.contains("subscription-return")) return;

  for (const id of focusableWindows) {
    document.getElementById(id)?.classList.remove("window-active");
  }

  target.classList.add("window-active");
}

window.addEventListener("DOMContentLoaded", () => {
  for (const id of focusableWindows) {
    const element = document.getElementById(id);

    element?.addEventListener("pointerdown", () => focusWindow(element));
    element?.addEventListener("focusin", () => focusWindow(element));
  }
});

// =========================
// MESSAGE BOARD + MEDIA PLAYER + SPARKLE CURSOR
// =========================

window.addEventListener("DOMContentLoaded", () => {

  /* -------------------------
     MESSAGE BOARD
     DESKTOP + MOBILE UI ONLY
     NO STORAGE / NO FIREBASE
  ------------------------- */

  const msgBoard = document.getElementById("message-board");
  const msgMini = document.getElementById("message-board-mini");
  const mbMin = document.getElementById("mb-minimize");
  const mbClose = document.getElementById("mb-close");
  const mbOpen = document.getElementById("mb-open");

  const isMobile = () =>
    window.matchMedia("(max-width: 1024px)").matches;

  if (msgBoard) {

    // INITIAL STATE

    if (isMobile()) {
      msgBoard.classList.add("closed");
      msgBoard.classList.remove("minimized", "full");
    } else {
      msgBoard.classList.add("minimized");
      msgBoard.classList.remove("closed", "full");
    }

    // OPEN FULL

    if (mbOpen) {
      mbOpen.addEventListener("click", () => {
        msgBoard.classList.remove("minimized", "closed");
        msgBoard.classList.add("full");

        if (mbMin) mbMin.textContent = "_";
      });
    }

    // MINIMIZE / MAXIMIZE

    if (mbMin) {
      mbMin.addEventListener("click", () => {

        if (msgBoard.classList.contains("minimized")) {
          msgBoard.classList.remove("minimized");
          msgBoard.classList.add("full");
          mbMin.textContent = "_";
        } else {
          msgBoard.classList.remove("full");
          msgBoard.classList.add("minimized");
          mbMin.textContent = "▢";
        }

      });
    }

    // CLOSE

    if (mbClose) {
      mbClose.addEventListener("click", () => {
        msgBoard.classList.add("closed");
        msgBoard.classList.remove("minimized", "full");
      });
    }

    // MINI BUTTON

    if (msgMini) {
      msgMini.addEventListener("click", () => {
        if (
          !isMobile() &&
          msgBoard.classList.contains("compact-desktop")
        ) {
          msgBoard.classList.remove("closed", "minimized");
          msgBoard.classList.add("full");
        
          if (mbMin) mbMin.textContent = "_";
        
          return;
        }

        // MOBILE → OPEN FULL

        if (isMobile()) {
          msgBoard.classList.remove("closed");
          msgBoard.classList.add("full");

          if (mbMin) mbMin.textContent = "_";

          return;
        }

        // DESKTOP → MINIMIZED

        msgBoard.classList.remove("closed", "full");
        msgBoard.classList.add("minimized");

        if (mbMin) mbMin.textContent = "▢";

      });
    }

  }

  /* -------------------------
     MEDIA PLAYER
  ------------------------- */

  const player = document.getElementById("music-player");
  const audio = document.getElementById("audio");
  const playBtn = document.getElementById("play");
  const nextBtn = document.getElementById("next");
  const prevBtn = document.getElementById("prev");
  const volume = document.getElementById("volume");
  const trackTitle = document.getElementById("track-title");

  const canvas = document.getElementById("visualizer-canvas");
  const ctx = canvas.getContext("2d");

  if (canvas) {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
  }

  // =========================
  // PLAYLIST
  // =========================

  const playlist = [
    {
      title: "Aphex Twin – Windowlicker",
      src: "playlist/windowlicker.mp3"
    },
    {
      title: "Plush Managements Inc. - Mr. Mailman feat. Bea",
      src: "playlist/mr-mailman-feat-bea.mp3"
    },
    {
      title: "SEES00000 - T00STEP",
      src: "playlist/t00step.mp3"
    },
    {
      title: "smerz - feisty",
      src: "playlist/feisty.mp3"
    },
    {
      title: "ms ray & nourished by time - miss you",
      src: "playlist/miss-you.mp3"
    },
    {
      title: "yung lean - agony",
      src: "playlist/agony.mp3"
    },
    {
      title: "vegyn - debold",
      src: "playlist/debold.mp3"
    }
  ];

   // =========================
  // RADIO PLAYBACK
  // =========================

  let currentTrack = 0;

  // Only use the visualizer on desktop

  const useVisualizer = !isMobile();

  let audioCtx = null;
  let analyser = null;
  let bufferLength = 0;
  let dataArray = null;
  let visualizerStarted = false;

  // =========================
  // PLAYBACK MEMORY
  // =========================

  const radioStorageKey = "nice-damage-radio";

  let savedRadio = {};

  try {
    savedRadio = JSON.parse(
      localStorage.getItem(radioStorageKey) || "{}"
    ) || {};
  } catch (error) {
    console.warn("Could not restore radio:", error);
  }

  const savedTrackIndex = playlist.findIndex(
    track => track.src === savedRadio.src
  );

  if (savedTrackIndex >= 0) {
    currentTrack = savedTrackIndex;
  }

  const savedVolume =
    typeof savedRadio.volume === "number"
      ? Math.max(0, Math.min(1, savedRadio.volume))
      : 0.8;

  audio.volume = savedVolume;
  volume.value = savedVolume;

  function saveRadio() {

    try {

      localStorage.setItem(
        radioStorageKey,
        JSON.stringify({
          src: playlist[currentTrack].src,
          time: audio.currentTime,
          volume: audio.volume
        })
      );

    } catch (error) {
      console.warn("Could not save radio:", error);
    }

  }

  // =========================
  // LOCK SCREEN INFORMATION
  // =========================
  function updateMediaSession() {

    if (
      !("mediaSession" in navigator) ||
      !("MediaMetadata" in window)
    ) return;
  
    navigator.mediaSession.metadata =
      new MediaMetadata({
  
        title: playlist[currentTrack].title.toLowerCase(),
  
        artist: "nice damage radio",
  
        album: "nice damage radio",
  
        artwork: [
          {
            src: new URL(
              "music04.jpeg",
              document.baseURI
            ).href,
            type: "image/jpeg"
          }
        ]
  
      });
  
  }

  // =========================
  // LOAD TRACK
  // =========================

  function loadTrack(index) {

    audio.src = playlist[index].src;
    trackTitle.textContent = playlist[index].title.toLowerCase();

    updateMediaSession();

  }

  loadTrack(currentTrack);

  // Restore previous listening position

  audio.addEventListener("loadedmetadata", () => {

    if (
      savedRadio.src === playlist[currentTrack].src &&
      Number.isFinite(savedRadio.time) &&
      savedRadio.time > 0 &&
      savedRadio.time < audio.duration
    ) {

      audio.currentTime = savedRadio.time;

    }

  }, { once: true });

  // =========================
  // DESKTOP AUDIO VISUALIZER
  // =========================

  function initializeVisualizer() {

    if (!useVisualizer || audioCtx) return;

    const AudioContext =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContext) return;

    audioCtx = new AudioContext();

    const source =
      audioCtx.createMediaElementSource(audio);

    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 128;

    bufferLength = analyser.frequencyBinCount;
    dataArray = new Uint8Array(bufferLength);

    source.connect(analyser);
    analyser.connect(audioCtx.destination);

  }

  // =========================
  // PLAY / PAUSE
  // =========================

  async function playRadio() {

    try {

      initializeVisualizer();

      if (audioCtx && audioCtx.state !== "running") {
        await audioCtx.resume();
      }

      await audio.play();

    } catch (error) {

      console.warn("Radio playback interrupted:", error);

    }

  }

  function pauseRadio() {

    audio.pause();
    saveRadio();

  }

  playBtn.addEventListener("click", () => {

    if (audio.paused) {
      playRadio();
    } else {
      pauseRadio();
    }

  });

  // =========================
  // NEXT / PREVIOUS TRACK
  // =========================

  function changeTrack(direction) {

    currentTrack =
      (currentTrack + direction + playlist.length)
      % playlist.length;

    loadTrack(currentTrack);
    saveRadio();
    playRadio();

  }

  nextBtn.addEventListener("click", () => {
    changeTrack(1);
  });

  prevBtn.addEventListener("click", () => {
    changeTrack(-1);
  });

  audio.addEventListener("ended", () => {
    changeTrack(1);
  });

  // =========================
  // VOLUME
  // =========================

  volume.addEventListener("input", () => {

    audio.volume = Number(volume.value);
    saveRadio();

  });

  // =========================
  // SYNCHRONIZE PLAYBACK UI
  // =========================

  audio.addEventListener("playing", () => {

    playBtn.textContent = "❚❚";

    if ("mediaSession" in navigator) {
      navigator.mediaSession.playbackState = "playing";
    }

    if (analyser && !visualizerStarted) {

      visualizerStarted = true;
      renderVisualizer();

    }

  });

  audio.addEventListener("pause", () => {

    playBtn.textContent = "▶";

    if ("mediaSession" in navigator) {
      navigator.mediaSession.playbackState = "paused";
    }

    saveRadio();

  });

  // =========================
  // NATIVE MEDIA CONTROLS
  // =========================

  if ("mediaSession" in navigator) {

    const mediaActions = {

      play: playRadio,

      pause: pauseRadio,

      nexttrack: () => changeTrack(1),

      previoustrack: () => changeTrack(-1),

      seekto: details => {

        if (Number.isFinite(details.seekTime)) {
          audio.currentTime = details.seekTime;
          saveRadio();
        }

      }

    };

    for (const [action, handler] of
      Object.entries(mediaActions)) {

      try {

        navigator.mediaSession.setActionHandler(
          action,
          handler
        );

      } catch (error) {
        // Some browsers do not support every action
      }

    }

  }

  // =========================
  // SAVE LISTENING POSITION
  // =========================

  let lastRadioSave = 0;

  audio.addEventListener("timeupdate", () => {

    if (Date.now() - lastRadioSave > 3000) {

      saveRadio();
      lastRadioSave = Date.now();

    }

  });

  window.addEventListener("pagehide", saveRadio);

  document.addEventListener("visibilitychange", () => {

    if (document.hidden) {
      saveRadio();
    }

  });

  // =========================
  // AUDIO VISUALIZER
  // =========================

  let time = 0;
  let energySmoothed = 0;

  function renderVisualizer() {

    requestAnimationFrame(renderVisualizer);
    analyser.getByteFrequencyData(dataArray);

    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    let low = 0;
    let mid = 0;
    let high = 0;

    for (let i = 0; i < bufferLength; i++) {

      const v = dataArray[i];

      if (i < bufferLength * 0.25) {
        low += v;
      } else if (i < bufferLength * 0.6) {
        mid += v;
      } else {
        high += v;
      }

    }

    low /= bufferLength * 0.25;
    mid /= bufferLength * 0.35;
    high /= bufferLength * 0.4;

    const energy =
      (low * 0.5 + mid * 0.35 + high * 0.15) / 255;

    energySmoothed =
      energySmoothed * 0.9 + energy * 0.1;

    if (energySmoothed < 0.015) return;

    const turbulence = low * 0.004;
    const flowSpeed = mid * 0.0008;
    const shimmer = high * 0.002;

    time += 0.6 + flowSpeed * 120;

    const pointCount = 70;

    const baseRadius =
      Math.min(canvas.width, canvas.height) * 0.18;

    ctx.beginPath();

    for (let i = 0; i <= pointCount; i++) {

      const a = (i / pointCount) * Math.PI * 2;

      const field =
        Math.sin(a * 3 + time * 0.01) +
        Math.sin(a * 7 - time * 0.008) * 0.6 +
        Math.sin(time * 0.04 + i) * turbulence * 100;

      const r =
        baseRadius + field * 1 * energySmoothed;

      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }

    }

    const hue =
      220 + Math.sin(time * 0.0008) * 15;

    ctx.strokeStyle =
      `hsla(${hue}, 60%, 60%, ${0.35 + energySmoothed * 0.2})`;

    ctx.lineWidth =
      1.6 + energySmoothed * 2;

    ctx.shadowColor =
      `hsla(${hue}, 70%, 65%, 0.6)`;

    ctx.stroke();

    const thickness =
      1.4 + energySmoothed * 2.2;

    ctx.strokeStyle =
      `hsla(${hue}, 80%, 60%, ${0.35 + energySmoothed * 0.25})`;

    ctx.lineWidth = thickness;

    ctx.shadowColor =
      `hsla(${hue}, 80%, 60%, 0.5)`;

    ctx.stroke();

  }

  // =========================
  // MEDIA PLAYER WINDOW CONTROLS
  // =========================

  const mini =
    document.getElementById("music-player-mini");

  const minimizeBtn =
    document.getElementById("wmp-minimize");

  const closeBtn =
    document.getElementById("wmp-close");

  minimizeBtn.addEventListener("click", () => {

    const isMinimized =
      player.classList.toggle("minimized");

    minimizeBtn.textContent =
      isMinimized ? "▢" : "_";

  });

  closeBtn.addEventListener("click", () => {
    player.classList.add("closed");
  });

  mini.addEventListener("click", () => {

    player.classList.remove("closed");
    player.classList.remove("minimized");

    minimizeBtn.textContent = "_";

  });


  // AUTOMATIC DESKTOP WINDOW SPACING
// AUTOMATIC DESKTOP WINDOW SPACING

const desktopFooter = document.querySelector("footer");
const desktopHeader = document.querySelector("header");
const desktopCenter = document.querySelector(".page-center");
const desktopWelcome = document.querySelector(".text-block");

function positionMessageBoard() {
  if (isMobile()) return;

  const gap = 30;

  const anchor = player.classList.contains("closed")
    ? mini
    : player;

  const playerBottom = anchor.getBoundingClientRect().bottom;

  const footerTop = desktopFooter
    ? desktopFooter.getBoundingClientRect().top
    : window.innerHeight;

  const boardTop = playerBottom + gap;

  const centerBottom =
  desktopCenter.getBoundingClientRect().bottom;

const availableHeight = Math.max(
  0,
  centerBottom - boardTop
);

  // Temporarily collapse when vertical space is limited

  const wasCompact =
  msgBoard.classList.contains("compact-desktop");

const isCompact = availableHeight < 180;

msgBoard.classList.toggle(
  "compact-desktop",
  isCompact
);

// Restore the board when space becomes available

if (
  wasCompact &&
  !isCompact &&
  !msgBoard.classList.contains("full")
) {

  msgBoard.classList.remove("closed");
  msgBoard.classList.add("minimized");

  if (mbMin) mbMin.textContent = "▢";

}

  msgBoard.style.setProperty(
    "--message-board-top",
    `${boardTop}px`
  );

  msgBoard.style.setProperty(
    "--message-board-height",
    `${availableHeight}px`
  );

  document.documentElement.style.setProperty(
    "--desktop-footer-height",
    `${window.innerHeight - footerTop}px`
  );

  document.documentElement.style.setProperty(
    "--desktop-header-height",
    `${desktopHeader.offsetHeight}px`
  );

  document.documentElement.style.setProperty(
    "--desktop-welcome-bottom",
    `${desktopWelcome.getBoundingClientRect().bottom}px`
  );
}

// Observe changes in window dimensions

const playerSizeObserver = new ResizeObserver(
  positionMessageBoard
);

playerSizeObserver.observe(player);
playerSizeObserver.observe(mini);

if (desktopFooter) {
  playerSizeObserver.observe(desktopFooter);
}

playerSizeObserver.observe(desktopHeader);
playerSizeObserver.observe(desktopCenter);

playerSizeObserver.observe(desktopWelcome);

// Observe changes in window states

const windowStateObserver = new MutationObserver(
  positionMessageBoard
);

windowStateObserver.observe(player, {
  attributes: true,
  attributeFilter: ["class"]
});

windowStateObserver.observe(msgBoard, {
  attributes: true,
  attributeFilter: ["class"]
});

window.addEventListener("resize", positionMessageBoard);
window.addEventListener("load", positionMessageBoard);

positionMessageBoard();


  // =========================
  // RESPONSIVE PAGE POSITIONING
  // =========================

  function adjustLayoutForPlayer() {

    const player =
      document.getElementById("music-player");

    const pageLayout =
      document.querySelector(".page-layout");

    const textBlock =
      document.querySelector(".text-block");

    const header =
      document.querySelector("header");

    const messageMini =
      document.getElementById("message-board-mini");

    if (window.matchMedia("(max-width: 1024px)").matches) {

      const headerHeight = header.offsetHeight;

      textBlock.style.top =
        headerHeight - 10 + "px";

      requestAnimationFrame(() => {

        const textBlockHeight =
          textBlock.offsetHeight;

        const totalTopHeight =
          headerHeight + textBlockHeight;

        const playerHeight =
          player.offsetHeight;

        const miniHeight =
          messageMini.offsetHeight;

        pageLayout.style.paddingTop =
          totalTopHeight + "px";

        pageLayout.style.paddingBottom =
          playerHeight + miniHeight + "px";

        messageMini.style.bottom =
          playerHeight + "px";

      });

    } else {

      pageLayout.style.paddingTop = "";
      pageLayout.style.paddingBottom = "";
      messageMini.style.bottom = "";
      textBlock.style.top = "";

    }

  }

  window.addEventListener("load", adjustLayoutForPlayer);
  window.addEventListener("resize", adjustLayoutForPlayer);

  let resizeTimeout;

  window.addEventListener("resize", () => {

    cancelAnimationFrame(resizeTimeout);

    resizeTimeout =
      requestAnimationFrame(adjustLayoutForPlayer);

  });

  // =========================
  // ABOUT WINDOW
  // =========================

  const aboutLink =
    document.querySelector('nav a[href="#about"]');

  const aboutWindow =
    document.getElementById("about-window");

  const aboutClose =
    document.getElementById("about-close");

  if (aboutLink && aboutWindow && aboutClose) {

    let isDragging = false;
    let offsetX = 0;
    let offsetY = 0;

    const titleBar =
      aboutWindow.querySelector(".wmp-titlebar");

    // OPEN

    aboutLink.addEventListener("click", (e) => {

      e.preventDefault();

      aboutWindow.classList.add("visible");

      focusWindow(aboutWindow);

    });

    // CLOSE

    aboutClose.addEventListener("click", () => {
      aboutWindow.classList.remove("visible");
    });

  }

  // =========================
  // CONTACT / COPY EMAIL
  // =========================

  const emailButton =
    document.getElementById("email-copy");

  const copyText =
    document.getElementById("copy-text");

  emailButton.addEventListener("click", async () => {

    try {

      await navigator.clipboard.writeText(
        "niiice.damage@gmail.com"
      );

      copyText.textContent = "copied ⭑ .ᐟ";

      setTimeout(() => {
        copyText.textContent =
          "click to copy to clipboard!";
      }, 2000);

    } catch (err) {

      console.error("Failed to copy:", err);

      copyText.textContent = "Couldn't copy";

    }

  });

  // =========================
  // TATTOO BOOKING WINDOW
  // =========================

  const bookingLink =
    document.getElementById("booking-link");

  const aboutBookingLink =
    document.getElementById("about-booking-link");

  const bookingWindow =
    document.getElementById("booking-window");

  const bookingClose =
    document.getElementById("booking-close");

  function openBookingWindow(e) {

    e.preventDefault();

    if (bookingWindow) {

      bookingWindow.classList.remove("minimized");

      focusWindow(bookingWindow);

    }

  }

  // NAV BOOKING LINK

  if (bookingLink) {
    bookingLink.addEventListener(
      "click",
      openBookingWindow
    );
  }

  // ABOUT BOOKING LINK

  if (aboutBookingLink) {
    aboutBookingLink.addEventListener(
      "click",
      openBookingWindow
    );
  }

  // CLOSE BOOKING WINDOW

  if (bookingClose && bookingWindow) {

    bookingClose.addEventListener("click", () => {
      bookingWindow.classList.add("minimized");
    });

  }

  // =========================
  // ZINES WINDOW
  // =========================

  const zinesLink =
    document.getElementById("zines-link");

  const zinesWindow =
    document.getElementById("zines-window");

  const zinesClose =
    document.getElementById("zines-close");

  if (zinesLink && zinesWindow) {

    zinesLink.addEventListener("click", (e) => {

      e.preventDefault();

      zinesWindow.classList.remove("minimized");

      focusWindow(zinesWindow);

      // DEFAULT SPAWN POSITION

      zinesWindow.style.left = "45%";
      zinesWindow.style.top = "150px";
      zinesWindow.style.transform = "none";

    });

  }

  if (zinesClose && zinesWindow) {

    zinesClose.addEventListener("click", () => {
      zinesWindow.classList.add("minimized");
    });

  }

  // =========================
  // TATTOO FLASH WINDOW
  // =========================

  const flashLink =
    document.getElementById("flash-link");

  const flashWindow =
    document.getElementById("flash-window");

  const flashClose =
    document.getElementById("flash-close");

  if (flashLink && flashWindow) {

    flashLink.addEventListener("click", (e) => {

      e.preventDefault();

      flashWindow.classList.remove("minimized");

      focusWindow(flashWindow);

      flashWindow.style.transform = "none";

    });

  }

  if (flashClose && flashWindow) {

    flashClose.addEventListener("click", () => {
      flashWindow.classList.add("minimized");
    });

  }

  // FLASH BOOKING BUTTON

  const flashBook =
    document.getElementById("flash-book");

  if (flashBook && bookingWindow) {

    flashBook.addEventListener("click", (e) => {

      e.preventDefault();
      e.stopPropagation();

      // KEEP FLASH OPEN UNDERNEATH BOOKING

      bookingWindow.classList.remove("minimized");

      focusWindow(bookingWindow);

    });

  }

  /* -------------------------
     SPARKLE CURSOR
  ------------------------- */

  var colour = "white";
  var sparkles = 120;

  var x = ox = 400;
  var y = oy = 300;
  var swide = 800;
  var shigh = 600;
  var sleft = sdown = 0;

  var tiny = [];
  var star = [];
  var starv = [];
  var starx = [];
  var stary = [];
  var tinyx = [];
  var tinyy = [];
  var tinyv = [];

  function createDiv(height, width) {

    var div = document.createElement("div");

    div.style.position = "absolute";
    div.style.height = height + "px";
    div.style.width = width + "px";
    div.style.overflow = "hidden";
    div.style.backgroundColor = colour;

    div.style.zIndex = "var(--layer-sparkles)";

    div.style.pointerEvents = "none";

    return div;

  }

  function set_width() {

    if (typeof self.innerWidth == "number") {

      swide = self.innerWidth;
      shigh = self.innerHeight;

    } else if (
      document.documentElement &&
      document.documentElement.clientWidth
    ) {

      swide = document.documentElement.clientWidth;
      shigh = document.documentElement.clientHeight;

    } else if (
      document.body.clientWidth
    ) {

      swide = document.body.clientWidth;
      shigh = document.body.clientHeight;

    }

  }

  function set_scroll() {

    if (typeof self.pageYOffset == "number") {

      sdown = self.pageYOffset;
      sleft = self.pageXOffset;

    } else if (
      document.body.scrollTop ||
      document.body.scrollLeft
    ) {

      sdown = document.body.scrollTop;
      sleft = document.body.scrollLeft;

    } else if (
      document.documentElement &&
      (
        document.documentElement.scrollTop ||
        document.documentElement.scrollLeft
      )
    ) {

      sleft = document.documentElement.scrollLeft;
      sdown = document.documentElement.scrollTop;

    } else {

      sdown = 0;
      sleft = 0;

    }

  }

  function mouse(e) {

    set_scroll();

    y = e ? e.pageY : event.y + sdown;
    x = e ? e.pageX : event.x + sleft;

  }

  function sparkle() {

    var c;

    if (x != ox || y != oy) {

      ox = x;
      oy = y;

      for (c = 0; c < sparkles; c++) {

        if (!starv[c]) {

          star[c].style.left =
            (starx[c] = x) + "px";

          star[c].style.top =
            (stary[c] = y) + "px";

          star[c].style.clip =
            "rect(0px, 5px, 5px, 0px)";

          star[c].style.visibility = "visible";

          starv[c] = 50;

          break;

        }

      }

    }

    for (c = 0; c < sparkles; c++) {

      if (starv[c]) update_star(c);
      if (tinyv[c]) update_tiny(c);

    }

    setTimeout(sparkle, 40);

  }

  function update_star(i) {

    if (--starv[i] == 25) {

      star[i].style.clip =
        "rect(1px, 4px, 4px, 1px)";

    }

    if (starv[i]) {

      stary[i] += 1 + Math.random() * 3;

      if (stary[i] < shigh + sdown) {

        star[i].style.top = stary[i] + "px";

        starx[i] += (i % 5 - 2) / 5;

        star[i].style.left = starx[i] + "px";

      } else {

        star[i].style.visibility = "hidden";

        starv[i] = 0;

        return;

      }

    } else {

      tinyv[i] = 50;

      tiny[i].style.top =
        (tinyy[i] = stary[i]) + "px";

      tiny[i].style.left =
        (tinyx[i] = starx[i]) + "px";

      tiny[i].style.width = "2px";
      tiny[i].style.height = "2px";

      star[i].style.visibility = "hidden";
      tiny[i].style.visibility = "visible";

    }

  }

  function update_tiny(i) {

    if (--tinyv[i] == 25) {

      tiny[i].style.width = "1px";
      tiny[i].style.height = "1px";

    }

    if (tinyv[i]) {

      tinyy[i] += 1 + Math.random() * 3;

      if (tinyy[i] < shigh + sdown) {

        tiny[i].style.top =
          tinyy[i] + "px";

        tinyx[i] += (i % 5 - 2) / 5;

        tiny[i].style.left =
          tinyx[i] + "px";

      } else {

        tiny[i].style.visibility = "hidden";

        tinyv[i] = 0;

        return;

      }

    } else {

      tiny[i].style.visibility = "hidden";

    }

  }

  // INITIALIZE SPARKLES

  for (let i = 0; i < sparkles; i++) {

    let t = createDiv(3, 3);

    t.style.visibility = "hidden";

    document.body.appendChild(tiny[i] = t);

    starv[i] = 0;
    tinyv[i] = 0;

    let s = createDiv(5, 5);

    s.style.backgroundColor = "transparent";
    s.style.visibility = "hidden";

    let rlef = createDiv(1, 5);
    let rdow = createDiv(5, 1);

    s.appendChild(rlef);
    s.appendChild(rdow);

    rlef.style.top = "2px";
    rlef.style.left = "0px";

    rdow.style.top = "0px";
    rdow.style.left = "2px";

    document.body.appendChild(star[i] = s);

  }

  set_width();
  sparkle();

  document.onmousemove = mouse;
  window.onresize = set_width;

});

// =========================
// PRELOADER
// =========================

const preloader =
  document.getElementById("preloader");

function preloadImage(src) {

  return new Promise(resolve => {

    const image = new Image();

    image.onload = resolve;
    image.onerror = resolve;

    image.src = src;

  });

}

async function finishPreloading() {

  if (!preloader) return;

  // WAIT FOR ESSENTIAL VISUAL ASSETS

  const essentialAssets = Promise.allSettled([

    preloadImage("backgrounds/space-03.jpeg"),
    preloadImage("gifs/loading-05.gif"),
    preloadImage("gifs/loading-08.gif"),
    preloadImage("gifs/enter.gif"),
    preloadImage("gifs/star-banner.gif"),

    document.fonts
      ? document.fonts.ready
      : Promise.resolve()

  ]);

  // SAFETY TIMEOUT

  await Promise.race([

    essentialAssets,

    new Promise(resolve =>
      setTimeout(resolve, 6000)
    )

  ]);

  // UPDATE RESPONSIVE LAYOUT

  window.dispatchEvent(new Event("resize"));

  // ALLOW BROWSER TO SETTLE LAYOUT

  await new Promise(resolve => {

    requestAnimationFrame(() => {
      requestAnimationFrame(resolve);
    });

  });

  // FADE OUT PRELOADER

  preloader.classList.add("hidden");

  // REMOVE AFTER FADE

  setTimeout(() => {
    preloader.remove();
  }, 500);

}

if (document.readyState === "loading") {

  document.addEventListener(
    "DOMContentLoaded",
    finishPreloading,
    { once: true }
  );

} else {

  finishPreloading();

}

// =========================
// LANDING PAGE
// =========================

const enterButton =
  document.getElementById("enter-button");

const landing =
  document.getElementById("landing");

const site =
  document.getElementById("site-content");

// CHECK WHETHER VISITOR IS RETURNING FROM BUTTONDOWN

const subscriptionURL =
  new URL(window.location.href);

// HANDLE BUTTONDOWN'S ADDITIONAL EMAIL PARAMETER

const subscriptionStatus =
  subscriptionURL.searchParams
    .get("subscribed")
    ?.split("?")[0];

const returningSubscriber =
  subscriptionStatus === "pending" ||
  subscriptionStatus === "true";

if (enterButton && landing && site) {

  if (returningSubscriber) {

    // SKIP LANDING PAGE

    landing.remove();

    site.classList.add("visible");

  } else {

    // NORMAL LANDING PAGE ANIMATION

    enterButton.addEventListener("click", () => {

      landing.classList.add("hidden");

      setTimeout(() => {
        site.classList.add("visible");
      }, 400);

      setTimeout(() => {
        landing.remove();
      }, 1000);

    });

  }

}
// =========================
// NEWSLETTER CONFIRMATION WINDOW
// =========================

const newsletterWindow =
  document.getElementById("newsletter-window");

// =========================
// REMEMBER SUBSCRIPTION LOCATION
// =========================

const subscriptionAboutWindow =
  document.getElementById("about-window");

const subscriptionAboutBody =
  subscriptionAboutWindow?.querySelector(".about-body");

const subscriptionForms =
  document.querySelectorAll(".embeddable-buttondown-form");

subscriptionForms.forEach(form => {

  form.addEventListener("submit", () => {

    const fromAbout =
      !!form.closest("#about-window");

    try {

      if (fromAbout && subscriptionAboutBody) {

        sessionStorage.setItem(
          "dispatch-source",
          "about"
        );

        sessionStorage.setItem(
          "dispatch-about-scroll",
          subscriptionAboutBody.scrollTop.toString()
        );

      } else {

        sessionStorage.removeItem("dispatch-source");
        sessionStorage.removeItem("dispatch-about-scroll");

      }

    } catch (error) {

      console.warn(
        "Could not save window position:",
        error
      );

    }

  });

});

// =========================
// RESTORE ABOUT WINDOW
// =========================

if (returningSubscriber) {

  try {

    const source =
      sessionStorage.getItem("dispatch-source");

    const savedScroll =
      Number(
        sessionStorage.getItem("dispatch-about-scroll")
      ) || 0;

    if (
      source === "about" &&
      subscriptionAboutWindow &&
      subscriptionAboutBody
    ) {

      // REOPEN ABOUT WINDOW

      subscriptionAboutWindow.classList.add("visible");

      focusWindow(subscriptionAboutWindow);

      // RESTORE PREVIOUS SCROLL POSITION

      requestAnimationFrame(() => {
        subscriptionAboutBody.scrollTop = savedScroll;
      });

      // RESTORE AGAIN AFTER IMAGES FINISH LOADING

      if (document.readyState !== "complete") {

        window.addEventListener("load", () => {

          subscriptionAboutBody.scrollTop = savedScroll;

        }, { once: true });

      }

    }

    // CLEAR SAVED INFORMATION

    sessionStorage.removeItem("dispatch-source");
    sessionStorage.removeItem("dispatch-about-scroll");

  } catch (error) {

    console.warn(
      "Could not restore about window:",
      error
    );

  }

}

// =========================
// NEWSLETTER SUBSCRIPTION RETURN
// =========================
// =========================
// NEWSLETTER SUBSCRIPTION RETURN
// =========================

function showSubscriptionPopup(status) {

  if (!newsletterWindow) return;

  const content =
    newsletterWindow.querySelector(".newsletter-content");

  if (!content) return;

  if (status === "pending") {

    content.innerHTML = `
      <h3>check your inbox!</h3>

      <p>look out for a "confirm your subscription" message.
      if you can't find it, check your spam or junk
      folder and mark it as "not spam".</p>

      <p>click "confirm your subscription"</p>

      <button type="button" class="dispatch-ok">
        okay
      </button>
    `;

  } else if (status === "true") {

    content.innerHTML = `
      <h3>you're in!</h3>

      <p>thanks for your subscription.</p>

      <p>talk soon. xoxoxo</p>

      <button type="button" class="dispatch-ok">
        okay
      </button>
    `;

  } else {

    return;

  }

  newsletterWindow.classList.add("subscription-return");

  document.body.appendChild(newsletterWindow);

  newsletterWindow.hidden = false;

  content.querySelector(".dispatch-ok")
    .addEventListener("click", () => {

      newsletterWindow.hidden = true;

    });

}

// NORMAL SUBSCRIPTION RETURN

if (returningSubscriber) {

  showSubscriptionPopup(subscriptionStatus);

  subscriptionURL.searchParams.delete("subscribed");

  window.history.replaceState(
    window.history.state,
    "",
    subscriptionURL.href
  );

}

// BACKGROUND SUBSCRIPTION RETURN

window.addEventListener("message", event => {

  const frame =
    document.getElementById("dispatch-submit-frame");

  if (
    event.origin !== window.location.origin ||
    !frame ||
    event.source !== frame.contentWindow
  ) return;

  if (event.data?.type !== "dispatch-subscription") return;

  const status = event.data.status;

  if (status !== "pending" && status !== "true") return;

  showSubscriptionPopup(status);

  document.querySelectorAll(".embeddable-buttondown-form")
    .forEach(form => form.reset());

  try {

    sessionStorage.removeItem("dispatch-source");
    sessionStorage.removeItem("dispatch-about-scroll");

  } catch (error) {
    console.warn(error);
  }

});

// =========================
// SUBSCRIPTION REQUEST FEEDBACK
// =========================

let dispatchTimeout;
let dispatchSending = false;

const dispatchButtons = document.querySelectorAll(
  '.embeddable-buttondown-form button[type="submit"]'
);

function resetDispatchFeedback() {
  clearTimeout(dispatchTimeout);
  dispatchSending = false;

  dispatchButtons.forEach(button => {
    button.textContent = "subscribe";
    button.disabled = false;
  });
}

document.querySelectorAll(
  ".embeddable-buttondown-form"
).forEach(form => {

  form.addEventListener("submit", event => {

    if (dispatchSending) {
      event.preventDefault();
      return;
    }

    dispatchSending = true;

    dispatchButtons.forEach(button => {
      button.disabled = true;
    });

    const button = form.querySelector(
      'button[type="submit"]'
    );

    if (button) {
      button.textContent = "sending...";
    }

    dispatchTimeout = setTimeout(() => {

      resetDispatchFeedback();

      if (!newsletterWindow) return;

      const content = newsletterWindow.querySelector(
        ".newsletter-content"
      );

      if (!content) return;

      content.innerHTML = `
        <h3>transmission uncertain...</h3>
        <p>we couldn't confirm your subscription.</p>
        <p>check your inbox or spam folder.
        you may also already be subscribed!</p>
        <p>if nothing arrives, please try again later.</p>
        <button type="button" class="dispatch-ok">
          okay
        </button>
      `;

      newsletterWindow.classList.add("subscription-return");
      document.body.appendChild(newsletterWindow);
      newsletterWindow.hidden = false;

      content.querySelector(".dispatch-ok")
        .addEventListener("click", () => {
          newsletterWindow.hidden = true;
        });

    }, 15000);
  });
});

window.addEventListener("message", event => {

  const frame = document.getElementById(
    "dispatch-submit-frame"
  );

  if (
    event.origin !== window.location.origin ||
    !frame ||
    event.source !== frame.contentWindow
  ) return;

  if (
    event.data?.type === "dispatch-subscription" &&
    ["pending", "true"].includes(event.data.status)
  ) {
    resetDispatchFeedback();
  }
});