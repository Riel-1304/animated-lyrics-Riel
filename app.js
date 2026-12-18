// Animated Lyrics Studio
// Uses LRCLIB public API (https://lrclib.net/api/search) for live synced lyrics search
// Supports local audio + .lrc/.txt uploads and a Spacebar live-sync tool.

const state = {
  lyrics: [],
  activeIndex: -1,
  isPlaying: false,
  hasAudio: false,
  timerTime: 0,
  duration: 24,
  offset: 0,
  rafId: null,
  lastTick: 0,
  syncLines: [],
  syncStamped: [],
  syncCursor: 0,
  isSyncing: false,
};

// Brief demo lines (2-line excerpt + helper prompts, no full copyrighted lyrics bundled)
const DEMO_LYRICS = [
  { time: 0.0, text: "♪ In another life, I would be your girl" },
  { time: 4.0, text: "We'd keep all our promises, be us against the world" },
  { time: 8.5, text: "Click 'Load Lyrics' on the left to fetch full synced timing" },
  { time: 13.0, text: "Or search any song using the Search Song tab" },
  { time: 17.5, text: "You can also upload your own MP3 + .lrc file anytime" },
];

// DOM
const $ = (id) => document.getElementById(id);
const audioPlayer = $("audioPlayer");
const lyricsTrack = $("lyricsTrack");
const lyricsViewport = $("lyricsViewport");
const seekBar = $("seekBar");
const currentTimeEl = $("currentTime");
const totalTimeEl = $("totalTime");
const playPauseBtn = $("playPauseBtn");
const audioModePill = $("audioModePill");

// Tabs
document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    $(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

// Appearance
$("themeSelect").addEventListener("change", (e) => {
  document.body.dataset.theme = e.target.value;
});

$("fontSizeRange").addEventListener("input", (e) => {
  document.documentElement.style.setProperty("--lyric-size", `${e.target.value}rem`);
});

$("offsetInput").addEventListener("input", (e) => {
  state.offset = parseFloat(e.target.value) || 0;
  updateActiveLine(true);
});

$("fullscreenBtn").addEventListener("click", () => {
  const stage = document.querySelector(".stage");
  if (!document.fullscreenElement) {
    stage.requestFullscreen?.();
  } else {
    document.exitFullscreen?.();
  }
});

// Format seconds to m:ss
function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

// Format seconds to [mm:ss.xx]
function formatLrcTag(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const cs = Math.floor((sec % 1) * 100);
  return `[${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}]`;
}

// Parse .lrc or plain text into [{ time, text }]
function parseLyrics(raw, fallbackDuration = 180) {
  const lines = raw.replace(/\r/g, "").split("\n");
  const parsed = [];
  const timeRegex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const matches = [...trimmed.matchAll(timeRegex)];
    if (matches.length > 0) {
      const text = trimmed.replace(timeRegex, "").trim();
      for (const m of matches) {
        const min = parseInt(m[1], 10);
        const sec = parseInt(m[2], 10);
        const frac = m[3] ? parseInt(m[3].padEnd(3, "0"), 10) / 1000 : 0;
        parsed.push({ time: min * 60 + sec + frac, text: text || "♪" });
      }
    }
  }

  if (parsed.length > 0) {
    return parsed.sort((a, b) => a.time - b.time);
  }

  // Plain text fallback: evenly distribute lines
  const plain = lines.map((l) => l.trim()).filter(Boolean);
  const step = Math.max(2.5, fallbackDuration / Math.max(plain.length, 1));
  return plain.map((text, idx) => ({ time: idx * step, text }));
}

function setTrack({ title, artist, lyrics, duration }) {
  $("trackTitle").textContent = title || "Untitled Track";
  $("trackArtist").textContent = artist || "Unknown Artist";
  state.lyrics = lyrics.length ? lyrics : DEMO_LYRICS;
  state.activeIndex = -1;

  if (!state.hasAudio) {
    const lastTime = state.lyrics[state.lyrics.length - 1]?.time || 20;
    state.duration = duration || lastTime + 5;
    state.timerTime = 0;
    seekBar.max = state.duration;
    seekBar.value = 0;
    totalTimeEl.textContent = formatTime(state.duration);
    currentTimeEl.textContent = "0:00";
  }

  renderLyrics();
  updateActiveLine(true);
}

function renderLyrics() {
  lyricsTrack.innerHTML = "";
  state.lyrics.forEach((item, index) => {
    const el = document.createElement("div");
    el.className = "lyric-line";
    el.textContent = item.text;
    el.dataset.index = index;
    el.addEventListener("click", () => {
      seekTo(item.time);
    });
    lyricsTrack.appendChild(el);
  });
}

function getCurrentTime() {
  return state.hasAudio ? audioPlayer.currentTime : state.timerTime;
}

function seekTo(timeSec) {
  const clamped = Math.max(0, Math.min(state.duration, timeSec));
  if (state.hasAudio) {
    audioPlayer.currentTime = clamped;
  } else {
    state.timerTime = clamped;
  }
  seekBar.value = clamped;
  currentTimeEl.textContent = formatTime(clamped);
  updateActiveLine(true);
}

function updateActiveLine(forceScroll = false) {
  const t = getCurrentTime() + state.offset;
  let idx = -1;
  for (let i = 0; i < state.lyrics.length; i++) {
    if (t >= state.lyrics[i].time) {
      idx = i;
    } else {
      break;
    }
  }

  if (idx === state.activeIndex && !forceScroll) return;
  state.activeIndex = idx;

  const nodes = lyricsTrack.querySelectorAll(".lyric-line");
  nodes.forEach((node, i) => {
    node.classList.remove("active", "past");
    if (i < idx) node.classList.add("past");
    if (i === idx) node.classList.add("active");
  });

  if (idx >= 0 && nodes[idx]) {
    const activeEl = nodes[idx];
    const targetTop =
      activeEl.offsetTop - lyricsViewport.clientHeight / 2 + activeEl.clientHeight / 2;
    lyricsViewport.scrollTo({ top: targetTop, behavior: "smooth" });
  }
}

// Playback Loop
function tick(now) {
  if (!state.isPlaying) return;
  if (!state.hasAudio) {
    const dt = (now - state.lastTick) / 1000;
    state.lastTick = now;
    state.timerTime += dt;
    if (state.timerTime >= state.duration) {
      state.timerTime = state.duration;
      pause();
      return;
    }
    seekBar.value = state.timerTime;
    currentTimeEl.textContent = formatTime(state.timerTime);
  }
  updateActiveLine(false);
  state.rafId = requestAnimationFrame(tick);
}

function play() {
  state.isPlaying = true;
  playPauseBtn.textContent = "❚❚";
  if (state.hasAudio) {
    audioPlayer.play().catch(() => {});
  }
  state.lastTick = performance.now();
  cancelAnimationFrame(state.rafId);
  state.rafId = requestAnimationFrame(tick);
}

function pause() {
  state.isPlaying = false;
  playPauseBtn.textContent = "▶";
  if (state.hasAudio) {
    audioPlayer.pause();
  }
  cancelAnimationFrame(state.rafId);
}

playPauseBtn.addEventListener("click", () => {
  if (state.isPlaying) pause();
  else play();
});

$("restartBtn").addEventListener("click", () => seekTo(0));
$("prevBtn").addEventListener("click", () => {
  const target = Math.max(0, state.activeIndex - 1);
  if (state.lyrics[target]) seekTo(state.lyrics[target].time);
});
$("nextBtn").addEventListener("click", () => {
  const target = Math.min(state.lyrics.length - 1, state.activeIndex + 1);
  if (state.lyrics[target]) seekTo(state.lyrics[target].time);
});

seekBar.addEventListener("input", (e) => {
  seekTo(parseFloat(e.target.value));
});

audioPlayer.addEventListener("timeupdate", () => {
  if (!state.hasAudio) return;
  seekBar.value = audioPlayer.currentTime;
  currentTimeEl.textContent = formatTime(audioPlayer.currentTime);
  updateActiveLine(false);
});

audioPlayer.addEventListener("loadedmetadata", () => {
  state.duration = audioPlayer.duration;
  seekBar.max = state.duration;
  totalTimeEl.textContent = formatTime(state.duration);
});

audioPlayer.addEventListener("ended", pause);

// LRCLIB Search
async function searchSongs(query) {
  const statusEl = $("searchStatus");
  const resultsEl = $("searchResults");
  statusEl.textContent = "Searching LRCLIB...";
  resultsEl.innerHTML = "";

  try {
    const res = await fetch(
      `https://lrclib.net/api/search?q=${encodeURIComponent(query)}`
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    if (!Array.isArray(data) || data.length === 0) {
      statusEl.textContent = "No matches found. Try another title or artist.";
      return [];
    }

    statusEl.textContent = `Found ${data.length} result(s). Click one to animate.`;
    data.forEach((item) => {
      const btn = document.createElement("button");
      btn.className = "result-item";
      const hasSynced = Boolean(item.syncedLyrics);
      btn.innerHTML = `
        <div class="result-title">
          ${escapeHtml(item.trackName || "Unknown")}
          ${hasSynced ? '<span class="sync-tag">Synced</span>' : ""}
        </div>
        <div class="result-meta">
          ${escapeHtml(item.artistName || "Unknown")} &middot; ${formatTime(item.duration || 0)}
        </div>
      `;
      btn.addEventListener("click", () => {
        const raw = item.syncedLyrics || item.plainLyrics || "";
        const parsed = parseLyrics(raw, item.duration || 180);
        setTrack({
          title: item.trackName,
          artist: item.artistName,
          lyrics: parsed,
          duration: item.duration || 180,
        });
        seekTo(0);
        play();
      });
      resultsEl.appendChild(btn);
    });
    return data;
  } catch (err) {
    statusEl.textContent = "Could not reach LRCLIB. Check your connection or upload lyrics manually.";
    return [];
  }
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

$("searchForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const q = $("searchInput").value.trim();
  if (q) searchSongs(q);
});

$("presetBtn").addEventListener("click", async () => {
  $("searchInput").value = "The One That Got Away Katy Perry";
  const results = await searchSongs("The One That Got Away Katy Perry");
  const best = results.find((r) => r.syncedLyrics) || results[0];
  if (best) {
    const raw = best.syncedLyrics || best.plainLyrics || "";
    setTrack({
      title: best.trackName,
      artist: best.artistName,
      lyrics: parseLyrics(raw, best.duration || 227),
      duration: best.duration || 227,
    });
    seekTo(0);
    play();
  }
});

// Upload Audio + Lyrics
$("audioUpload").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  audioPlayer.src = url;
  state.hasAudio = true;
  audioModePill.textContent = "Local Audio";
  if (!$("customTitle").value) {
    $("customTitle").value = file.name.replace(/\.[^.]+$/, "");
  }
});

$("lrcUpload").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  $("pasteLyrics").value = await file.text();
});

$("applyUploadBtn").addEventListener("click", () => {
  const title = $("customTitle").value.trim() || "Custom Track";
  const artist = $("customArtist").value.trim() || "Local Upload";
  const raw = $("pasteLyrics").value.trim();
  const parsed = raw ? parseLyrics(raw, state.duration || 180) : state.lyrics;
  setTrack({ title, artist, lyrics: parsed, duration: state.duration });
  seekTo(0);
  play();
});

// Sync Tool
$("startSyncBtn").addEventListener("click", () => {
  const lines = $("syncInput")
    .value.replace(/\r/g, "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    $("syncStatus").textContent = "Paste at least one line of lyrics first.";
    return;
  }

  state.syncLines = lines;
  state.syncStamped = [];
  state.syncCursor = 0;
  state.isSyncing = true;
  $("stampBtn").disabled = false;
  $("exportLrcBtn").disabled = true;
  $("syncStatus").textContent = `Ready! Next line: "${lines[0]}" (tap Stamp or press Space)`;

  setTrack({
    title: $("customTitle").value.trim() || "Sync Session",
    artist: $("customArtist").value.trim() || "Tap Spacebar to sync",
    lyrics: lines.map((text, i) => ({ time: i * 999, text })),
    duration: state.duration,
  });
  seekTo(0);
  play();
});

function stampNextLine() {
  if (!state.isSyncing || state.syncCursor >= state.syncLines.length) return;
  const time = getCurrentTime();
  const text = state.syncLines[state.syncCursor];
  state.syncStamped.push({ time, text });
  state.lyrics[state.syncCursor].time = time;
  state.syncCursor += 1;
  updateActiveLine(true);

  if (state.syncCursor < state.syncLines.length) {
    $("syncStatus").textContent = `Stamped ${state.syncCursor}/${state.syncLines.length}. Next: "${state.syncLines[state.syncCursor]}"`;
  } else {
    state.isSyncing = false;
    $("stampBtn").disabled = true;
    $("exportLrcBtn").disabled = false;
    $("syncStatus").textContent = "All lines synced! Click Download .lrc File to save.";
  }
}

$("stampBtn").addEventListener("click", stampNextLine);

window.addEventListener("keydown", (e) => {
  if (e.code === "Space" && state.isSyncing) {
    const tag = document.activeElement?.tagName;
    if (tag !== "INPUT" && tag !== "TEXTAREA") {
      e.preventDefault();
      stampNextLine();
    }
  }
});

$("exportLrcBtn").addEventListener("click", () => {
  const content = state.syncStamped
    .map((l) => `${formatLrcTag(l.time)} ${l.text}`)
    .join("\n");
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${($("customTitle").value.trim() || "synced-lyrics").replace(/\s+/g, "-")}.lrc`;
  a.click();
});

// Initialize Demo
setTrack({
  title: "The One That Got Away",
  artist: "Katy Perry · Demo Preview (click Load Lyrics for full synced timing)",
  lyrics: DEMO_LYRICS,
  duration: 24,
});
