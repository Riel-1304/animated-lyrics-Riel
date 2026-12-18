// Animated Lyrics Studio — Kinetic Edition v3
// Features:
//  - 14 distinct emotional/romantic SVG visuals guaranteed to change EVERY sentence
//  - Kinetic moving choreography (top-left -> center -> bottom-right -> top-right -> mid-left -> etc.) with angles
//  - Multi-font styling for special emotional words (Caveat script, Cinzel serif, Syne bold, wavy heartbreak)
//  - LRCLIB search + local audio upload + Spacebar .lrc Sync Tool

const state = {
  lyrics: [],
  activeIndex: -1,
  isPlaying: false,
  hasAudio: false,
  timerTime: 0,
  duration: 26,
  offset: 0,
  stageMode: "kinetic",
  currentMood: "letting-go",
  lineMoods: [], // stores unique non-repeating mood key per lyric index
  rafId: null,
  lastTick: 0,
  syncLines: [],
  syncStamped: [],
  syncCursor: 0,
  isSyncing: false,
};

const DEMO_LYRICS = [
  { time: 0.0, text: "In another life, I would be your girl" },
  { time: 4.5, text: "We'd keep all our promises, be us against the world" },
  { time: 9.2, text: "Watch every sentence drift across the stage" },
  { time: 13.8, text: "With broken hearts, polaroids, roses, and fading memories" },
  { time: 18.4, text: "Upload your MP3 in the Upload tab to hear the music" },
  { time: 22.8, text: "Click Load Lyrics to pull the full synced timeline" },
];

// Kinetic position choreography (cycles every sentence)
const POSITIONS = [
  "pos-top-left",
  "pos-center",
  "pos-bottom-right",
  "pos-top-right",
  "pos-mid-left",
  "pos-tilt-center",
  "pos-bottom-left",
  "pos-mid-right",
];

// Special word font highlighters
const SPECIAL_WORDS = {
  script: new Set([
    "love", "loved", "loving", "heart", "hearts", "girl", "boy", "kiss", "kisses",
    "hold", "holding", "touch", "mine", "sweet", "beautiful", "darling", "baby",
    "arms", "closer", "feel", "feeling", "warm", "stay"
  ]),
  cinematic: new Set([
    "life", "promise", "promises", "world", "forever", "always", "dream", "dreams",
    "soul", "heaven", "angel", "stars", "star", "moon", "sky", "time", "memory",
    "memories", "remember", "destiny", "universe", "history", "story"
  ]),
  bold: new Set([
    "another", "us", "never", "ever", "without", "all", "everything", "nothing",
    "only", "someday", "maybe", "tomorrow", "yesterday", "away", "run", "fly", "free"
  ]),
  heartbreak: new Set([
    "lost", "lose", "gone", "goodbye", "bye", "broken", "break", "cry", "crying",
    "tears", "tear", "hurt", "hurts", "pain", "sorry", "regret", "miss", "missing",
    "apart", "fade", "fading", "alone", "empty", "cold", "died", "die", "ghost"
  ]),
};

function getSpecialWordClass(rawWord) {
  const clean = rawWord.toLowerCase().replace(/[^a-z']/g, "");
  if (SPECIAL_WORDS.heartbreak.has(clean)) return "special-heartbreak";
  if (SPECIAL_WORDS.script.has(clean)) return "special-script";
  if (SPECIAL_WORDS.cinematic.has(clean)) return "special-cinematic";
  if (SPECIAL_WORDS.bold.has(clean)) return "special-bold";
  return "";
}

// 14 distinct emotional / romantic / letting-go SVG visuals
const MOODS = {
  heartbreak: {
    label: "💔 Heartbreak",
    caption: "A love that slipped through our hands",
    icon: "💔",
    color: "#fb7185",
    particle: "heart-down",
    keywords: ["broken", "cry", "crying", "tears", "tear", "hurt", "pain", "goodbye", "bye", "apart", "die", "died", "bleed", "sorry", "regret", "shatter"],
    svg: `<svg viewBox="0 0 100 100" fill="none"><path d="M50 86C50 86 12 62 12 34C12 20 23 11 35 11C42.5 11 47.5 15 50 20L44 38L56 50L47 68L50 86Z" fill="url(#hb1)"/><path d="M52 20C54.5 15 59.5 11 67 11C79 11 90 20 90 34C90 62 52 86 52 86L49 68L58 50L46 38L52 20Z" fill="url(#hb2)" transform="translate(3,-1) rotate(3 70 48)"/><defs><linearGradient id="hb1" x1="12" y1="11" x2="50" y2="86" gradientUnits="userSpaceOnUse"><stop stop-color="#fda4af"/><stop offset="1" stop-color="#e11d48"/></linearGradient><linearGradient id="hb2" x1="50" y1="11" x2="90" y2="86" gradientUnits="userSpaceOnUse"><stop stop-color="#fb7185"/><stop offset="1" stop-color="#9f1239"/></linearGradient></defs></svg>`,
  },
  love: {
    label: "💖 Devotion",
    caption: "Holding onto the warmth while it lasts",
    icon: "💖",
    color: "#f472b6",
    particle: "heart-up",
    keywords: ["love", "heart", "girl", "boy", "kiss", "hold", "touch", "mine", "forever", "promise", "promises", "world", "sweet", "beautiful", "soul", "darling", "arms"],
    svg: `<svg viewBox="0 0 100 100" fill="none"><path d="M50 86C50 86 12 61 12 33C12 19 23 10 35 10C43 10 48 15 50 21C52 15 57 10 65 10C77 10 88 19 88 33C88 61 50 86 50 86Z" fill="url(#lv1)"/><circle cx="32" cy="28" r="5" fill="#fff" opacity="0.55"/><circle cx="72" cy="18" r="2.5" fill="#fbcfe8"/><circle cx="20" cy="60" r="2" fill="#f9a8d4"/><defs><linearGradient id="lv1" x1="12" y1="10" x2="88" y2="86" gradientUnits="userSpaceOnUse"><stop stop-color="#f9a8d4"/><stop offset="0.5" stop-color="#f472b6"/><stop offset="1" stop-color="#db2777"/></linearGradient></defs></svg>`,
  },
  "letting-go": {
    label: "🥀 Letting Go",
    caption: "Softly releasing what could have been",
    icon: "🥀",
    color: "#c084fc",
    particle: "petal",
    keywords: ["let go", "rose", "petal", "fade", "lost", "gone", "without", "never"],
    svg: `<svg viewBox="0 0 100 100" fill="none"><path d="M50 86V42" stroke="#a855f7" stroke-width="3.5" stroke-linecap="round"/><path d="M50 64C40 60 34 52 34 44C42 46 48 52 50 64Z" fill="#7e22ce"/><path d="M50 48C34 44 28 30 34 18C43 22 50 32 50 48Z" fill="url(#rs1)"/><path d="M50 48C66 44 72 30 66 18C57 22 50 32 50 48Z" fill="url(#rs2)"/><path d="M50 46C42 34 44 20 50 12C56 20 58 34 50 46Z" fill="#f9a8d4"/><path d="M68 58C74 56 79 60 80 65C74 66 69 63 68 58Z" fill="#f472b6" opacity="0.85"/><path d="M74 74C79 73 83 76 84 80C79 81 75 78 74 74Z" fill="#c084fc" opacity="0.75"/><defs><linearGradient id="rs1" x1="30" y1="18" x2="50" y2="48" gradientUnits="userSpaceOnUse"><stop stop-color="#f472b6"/><stop offset="1" stop-color="#9333ea"/></linearGradient><linearGradient id="rs2" x1="70" y1="18" x2="50" y2="48" gradientUnits="userSpaceOnUse"><stop stop-color="#e879f9"/><stop offset="1" stop-color="#7e22ce"/></linearGradient></defs></svg>`,
  },
  memory: {
    label: "⏳ Fading Memory",
    caption: "Echoes of another life",
    icon: "⏳",
    color: "#fbbf24",
    particle: "star",
    keywords: ["another life", "remember", "memory", "memories", "time", "used to", "young", "year", "years", "yesterday", "history", "story", "once"],
    svg: `<svg viewBox="0 0 100 100" fill="none"><rect x="26" y="14" width="48" height="6" rx="3" fill="#fde68a"/><rect x="26" y="80" width="48" height="6" rx="3" fill="#fde68a"/><path d="M32 20H68C68 38 56 46 50 50C56 54 68 62 68 80H32C32 62 44 54 50 50C44 46 32 38 32 20Z" stroke="#fde68a" stroke-width="3" fill="rgba(251,191,36,0.12)"/><path d="M39 28H61C58 38 53 42 50 44C47 42 42 38 39 28Z" fill="#fbbf24" opacity="0.85"/><path d="M50 56C56 64 62 70 63 77H37C38 70 44 64 50 56Z" fill="#f59e0b"/><line x1="50" y1="45" x2="50" y2="59" stroke="#fde68a" stroke-width="2" stroke-dasharray="2 3"/></svg>`,
  },
  night: {
    label: "🌙 Midnight Sky",
    caption: "Thinking of you under the stars",
    icon: "🌙",
    color: "#a5b4fc",
    particle: "star",
    keywords: ["night", "moon", "sky", "dark", "sleep", "heaven", "angel", "ghost", "midnight", "lights"],
    svg: `<svg viewBox="0 0 100 100" fill="none"><path d="M64 16C46 20 34 36 34 54C34 72 48 86 66 86C72 86 78 84 82 81C74 88 63 92 52 92C29 92 10 73 10 50C10 27 29 8 52 8C57 8 61 9 64 16Z" fill="url(#mn1)"/><path d="M74 20L76.5 27L83.5 29.5L76.5 32L74 39L71.5 32L64.5 29.5L71.5 27L74 20Z" fill="#e0e7ff"/><circle cx="84" cy="48" r="2.5" fill="#c7d2fe"/><defs><linearGradient id="mn1" x1="12" y1="10" x2="80" y2="90" gradientUnits="userSpaceOnUse"><stop stop-color="#e0e7ff"/><stop offset="1" stop-color="#6366f1"/></linearGradient></defs></svg>`,
  },
  rain: {
    label: "🌧️ Quiet Rain",
    caption: "Distance makes the silence louder",
    icon: "🌧️",
    color: "#38bdf8",
    particle: "rain",
    keywords: ["rain", "storm", "cold", "empty", "alone", "shadow", "window", "silence", "blue", "gray", "grey"],
    svg: `<svg viewBox="0 0 100 100" fill="none"><path d="M28 54H72C80 54 86 48 86 40C86 32.5 80.5 26.5 73 26C70.5 16.5 62 10 52 10C40 10 30.5 19.5 30 31.5C22.5 32.5 16 39 16 47C16 51 21 54 28 54Z" fill="url(#cl1)"/><path d="M34 62L29 76" stroke="#38bdf8" stroke-width="4" stroke-linecap="round"/><path d="M51 64L46 80" stroke="#7dd3fc" stroke-width="4" stroke-linecap="round"/><path d="M68 62L63 76" stroke="#38bdf8" stroke-width="4" stroke-linecap="round"/><defs><linearGradient id="cl1" x1="16" y1="10" x2="86" y2="54" gradientUnits="userSpaceOnUse"><stop stop-color="#bae6fd"/><stop offset="1" stop-color="#0284c7"/></linearGradient></defs></svg>`,
  },
  feather: {
    label: "🪶 Weightless",
    caption: "Drifting gently out of reach",
    icon: "🪶",
    color: "#e2e8f0",
    particle: "petal",
    keywords: ["drift", "soft", "gentle", "light", "float", "air", "breathe", "breath", "whisper"],
    svg: `<svg viewBox="0 0 100 100" fill="none"><path d="M22 82C26 52 46 24 82 16C74 48 52 68 28 74" fill="url(#ft1)"/><path d="M18 86L72 26" stroke="#f8fafc" stroke-width="3" stroke-linecap="round"/><path d="M40 58L48 56M48 48L58 46M56 38L66 36" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round"/><defs><linearGradient id="ft1" x1="22" y1="82" x2="82" y2="16" gradientUnits="userSpaceOnUse"><stop stop-color="#94a3b8"/><stop offset="1" stop-color="#f8fafc"/></linearGradient></defs></svg>`,
  },
  airplane: {
    label: "✈️ Unsent Letter",
    caption: "Words carried away by the wind",
    icon: "✈️",
    color: "#7dd3fc",
    particle: "star",
    keywords: ["leave", "leaving", "away", "far", "wind", "fly", "letter", "words", "say", "said", "call"],
    svg: `<svg viewBox="0 0 100 100" fill="none"><path d="M14 52L86 18L60 84L46 58L14 52Z" fill="url(#pa1)"/><path d="M86 18L46 58L52 76L60 84" stroke="#e0f2fe" stroke-width="2" stroke-linejoin="round"/><path d="M12 72C22 68 30 62 38 58" stroke="#7dd3fc" stroke-width="2.5" stroke-dasharray="4 4" stroke-linecap="round"/><defs><linearGradient id="pa1" x1="14" y1="18" x2="86" y2="84" gradientUnits="userSpaceOnUse"><stop stop-color="#bae6fd"/><stop offset="1" stop-color="#38bdf8"/></linearGradient></defs></svg>`,
  },
  polaroid: {
    label: "📸 Torn Photograph",
    caption: "Snapshots of a moment we can't revisit",
    icon: "📸",
    color: "#fdba74",
    particle: "petal",
    keywords: ["photo", "picture", "frame", "snapshot", "summer", "friday", "smile", "face", "eyes", "polaroid"],
    svg: `<svg viewBox="0 0 100 100" fill="none"><g transform="rotate(-6 50 50)"><rect x="20" y="14" width="60" height="72" rx="5" fill="#fef3c7" stroke="#fde68a" stroke-width="2"/><rect x="26" y="20" width="48" height="44" rx="2" fill="url(#pl1)"/><circle cx="60" cy="34" r="6" fill="#fef08a"/><path d="M26 56L40 42L52 52L62 44L74 56V64H26V56Z" fill="#7c2d12" opacity="0.65"/><path d="M44 74L48 70L52 74L56 70L60 74" stroke="#fb7185" stroke-width="2.5" stroke-linecap="round"/></g><defs><linearGradient id="pl1" x1="26" y1="20" x2="74" y2="64" gradientUnits="userSpaceOnUse"><stop stop-color="#fdba74"/><stop offset="1" stop-color="#be123c"/></linearGradient></defs></svg>`,
  },
  candle: {
    label: "🕯️ Fading Flame",
    caption: "Still burning softly in the dark",
    icon: "🕯️",
    color: "#fb923c",
    particle: "star",
    keywords: ["burn", "fire", "flame", "warm", "wait", "waiting", "hope", "candle", "still", "glow"],
    svg: `<svg viewBox="0 0 100 100" fill="none"><path d="M50 12C58 24 62 32 58 40C56 44 52 46 50 46C48 46 44 44 42 40C38 32 42 24 50 12Z" fill="url(#cd1)"/><circle cx="50" cy="34" r="6" fill="#fef9c3"/><rect x="36" y="48" width="28" height="38" rx="4" fill="#fde68a"/><rect x="36" y="48" width="28" height="8" rx="3" fill="#fef3c7"/><path d="M44 56V66" stroke="#f59e0b" stroke-width="3" stroke-linecap="round"/><defs><linearGradient id="cd1" x1="50" y1="12" x2="50" y2="46" gradientUnits="userSpaceOnUse"><stop stop-color="#fef08a"/><stop offset="1" stop-color="#ea580c"/></linearGradient></defs></svg>`,
  },
  butterfly: {
    label: "🦋 Moving On",
    caption: "Learning to grow beyond the goodbye",
    icon: "🦋",
    color: "#c4b5fd",
    particle: "petal",
    keywords: ["change", "free", "grow", "new", "tomorrow", "wings", "bloom", "become", "someday", "maybe"],
    svg: `<svg viewBox="0 0 100 100" fill="none"><path d="M48 48C32 22 12 24 14 44C16 60 32 62 48 54Z" fill="url(#bf1)"/><path d="M52 48C68 22 88 24 86 44C84 60 68 62 52 54Z" fill="url(#bf2)"/><path d="M48 56C34 62 24 76 34 82C42 86 48 74 48 56Z" fill="#a78bfa"/><path d="M52 56C66 62 76 76 66 82C58 86 52 74 52 56Z" fill="#c084fc"/><rect x="48" y="34" width="4" height="34" rx="2" fill="#f5f3ff"/><defs><linearGradient id="bf1" x1="14" y1="24" x2="48" y2="54" gradientUnits="userSpaceOnUse"><stop stop-color="#f472b6"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient><linearGradient id="bf2" x1="86" y1="24" x2="52" y2="54" gradientUnits="userSpaceOnUse"><stop stop-color="#c084fc"/><stop offset="1" stop-color="#ec4899"/></linearGradient></defs></svg>`,
  },
  shooting: {
    label: "🌠 Wishing Star",
    caption: "A quiet wish across the distance",
    icon: "🌠",
    color: "#a5b4fc",
    particle: "star",
    keywords: ["wish", "star", "stars", "shine", "dream", "dreams", "magic", "universe", "far away"],
    svg: `<svg viewBox="0 0 100 100" fill="none"><path d="M16 80L64 32" stroke="url(#ss1)" stroke-width="5" stroke-linecap="round"/><path d="M28 84L68 44" stroke="#818cf8" stroke-width="2" stroke-linecap="round" opacity="0.65"/><path d="M72 16L76 26L86 30L76 34L72 44L68 34L58 30L68 26L72 16Z" fill="#fef08a"/><defs><linearGradient id="ss1" x1="16" y1="80" x2="64" y2="32" gradientUnits="userSpaceOnUse"><stop stop-color="rgba(165,180,252,0)"/><stop offset="1" stop-color="#e0e7ff"/></linearGradient></defs></svg>`,
  },
  horizon: {
    label: "🌅 Open Road",
    caption: "Driving into a fading sunset",
    icon: "🌅",
    color: "#f472b6",
    particle: "petal",
    keywords: ["road", "drive", "mustang", "car", "radio", "music", "run", "highway", "sunset", "sun", "horizon"],
    svg: `<svg viewBox="0 0 100 100" fill="none"><circle cx="50" cy="54" r="24" fill="url(#hz1)"/><rect x="10" y="54" width="80" height="32" rx="6" fill="#1e1b4b"/><path d="M44 54L18 86H82L56 54Z" fill="#312e81"/><line x1="50" y1="58" x2="50" y2="82" stroke="#f9a8d4" stroke-width="3" stroke-dasharray="5 5"/><defs><linearGradient id="hz1" x1="50" y1="30" x2="50" y2="78" gradientUnits="userSpaceOnUse"><stop stop-color="#fde68a"/><stop offset="0.55" stop-color="#fb7185"/><stop offset="1" stop-color="#9333ea"/></linearGradient></defs></svg>`,
  },
  waves: {
    label: "🌊 Tides of Time",
    caption: "Feelings that come and go like waves",
    icon: "🌊",
    color: "#22d3ee",
    particle: "rain",
    keywords: ["ocean", "sea", "wave", "waves", "water", "drown", "deep", "tide", "wash"],
    svg: `<svg viewBox="0 0 100 100" fill="none"><path d="M10 56C22 42 36 42 50 56C64 70 78 70 90 56V84H10V56Z" fill="url(#wv1)"/><path d="M10 42C24 28 38 28 52 42C66 56 80 56 90 42" stroke="#a5f3fc" stroke-width="4" stroke-linecap="round"/><defs><linearGradient id="wv1" x1="10" y1="42" x2="90" y2="84" gradientUnits="userSpaceOnUse"><stop stop-color="#22d3ee"/><stop offset="1" stop-color="#1d4ed8"/></linearGradient></defs></svg>`,
  },
};

const MOOD_KEYS = Object.keys(MOODS);

// Compute a guaranteed non-repeating mood for every lyric line
function assignMoodsForLyrics(lyrics) {
  const assigned = [];
  let lastKey = "";
  let fallbackCursor = 0;

  for (let i = 0; i < lyrics.length; i++) {
    const lower = (lyrics[i].text || "").toLowerCase();
    // Collect all keyword-matching moods
    const matches = [];
    for (const key of MOOD_KEYS) {
      if (MOODS[key].keywords.some((kw) => lower.includes(kw))) {
        matches.push(key);
      }
    }

    let chosen = null;
    if (matches.length > 0) {
      chosen = matches.find((k) => k !== lastKey) || null;
    }

    if (!chosen) {
      // Pick next mood from the 14-visual library that is NOT equal to lastKey
      let attempts = 0;
      do {
        chosen = MOOD_KEYS[(fallbackCursor + attempts) % MOOD_KEYS.length];
        attempts++;
      } while (chosen === lastKey && attempts < MOOD_KEYS.length);
      fallbackCursor = (fallbackCursor + attempts + 2) % MOOD_KEYS.length;
    }

    assigned.push(chosen);
    lastKey = chosen;
  }
  return assigned;
}

// ---------- Ambient Particle Canvas ----------
const canvas = document.getElementById("particleCanvas");
const ctx = canvas.getContext("2d");
const particles = [];

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function createParticle() {
  return {
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    size: 4 + Math.random() * 10,
    speedY: 0.4 + Math.random() * 1.1,
    alpha: 0.16 + Math.random() * 0.45,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.03,
  };
}
for (let i = 0; i < 40; i++) particles.push(createParticle());

function drawHeart(x, y, s, color, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 14, s / 14);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.bezierCurveTo(-10, -4, -12, -14, 0, -7);
  ctx.bezierCurveTo(12, -14, 10, -4, 0, 4);
  ctx.fill();
  ctx.restore();
}

function drawPetal(x, y, s, angle, color, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.72, s * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function animateParticles() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const moodObj = MOODS[state.currentMood] || MOODS["letting-go"];
  const mode = moodObj.particle;
  const color = moodObj.color;

  for (const p of particles) {
    if (mode === "rain") {
      p.y += p.speedY * 5.2;
      p.x -= 0.7;
      ctx.save();
      ctx.globalAlpha = p.alpha * 0.7;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + 2, p.y + p.size * 1.4);
      ctx.stroke();
      ctx.restore();
      if (p.y > canvas.height + 20) {
        p.y = -20;
        p.x = Math.random() * canvas.width;
      }
    } else if (mode === "heart-up" || mode === "heart-down") {
      p.y += mode === "heart-up" ? -p.speedY * 0.9 : p.speedY * 0.8;
      p.x += Math.sin(p.angle) * 0.55;
      p.angle += 0.02;
      drawHeart(p.x, p.y, p.size * 1.25, color, p.alpha);
      if (mode === "heart-up" && p.y < -20) {
        p.y = canvas.height + 20;
        p.x = Math.random() * canvas.width;
      }
      if (mode === "heart-down" && p.y > canvas.height + 20) {
        p.y = -20;
        p.x = Math.random() * canvas.width;
      }
    } else if (mode === "petal") {
      p.y += p.speedY * 0.72;
      p.x += Math.sin(p.angle) * 0.95;
      p.angle += p.spin;
      drawPetal(p.x, p.y, p.size, p.angle, color, p.alpha);
      if (p.y > canvas.height + 20) {
        p.y = -20;
        p.x = Math.random() * canvas.width;
      }
    } else {
      p.y -= p.speedY * 0.35;
      p.angle += 0.03;
      const twinkle = p.alpha * (0.65 + 0.35 * Math.sin(p.angle));
      ctx.save();
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (p.y < -15) {
        p.y = canvas.height + 15;
        p.x = Math.random() * canvas.width;
      }
    }
  }
  requestAnimationFrame(animateParticles);
}
animateParticles();

// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const audioPlayer = $("audioPlayer");
const lyricsTrack = $("lyricsTrack");
const lyricsViewport = $("lyricsViewport");
const kineticStage = $("kineticStage");
const visualEmblem = $("visualEmblem");
const cinePrev = $("cinePrev");
const cineCurrent = $("cineCurrent");
const cineNext = $("cineNext");
const moodPill = $("moodPill");
const moodCaption = $("moodCaption");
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

// Appearance Controls
$("stageModeSelect").addEventListener("change", (e) => {
  state.stageMode = e.target.value;
  if (state.stageMode === "kinetic") {
    kineticStage.classList.remove("hidden");
    lyricsViewport.classList.add("hidden");
  } else {
    kineticStage.classList.add("hidden");
    lyricsViewport.classList.remove("hidden");
  }
  updateActiveLine(true);
});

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
  if (!document.fullscreenElement) stage.requestFullscreen?.();
  else document.exitFullscreen?.();
});

// Helpers
function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function formatLrcTag(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const cs = Math.floor((sec % 1) * 100);
  return `[${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}]`;
}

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

  if (parsed.length > 0) return parsed.sort((a, b) => a.time - b.time);

  const plain = lines.map((l) => l.trim()).filter(Boolean);
  const step = Math.max(2.8, fallbackDuration / Math.max(plain.length, 1));
  return plain.map((text, idx) => ({ time: idx * step, text }));
}

function setTrack({ title, artist, lyrics, duration }) {
  $("trackTitle").textContent = title || "Untitled Track";
  $("trackArtist").textContent = artist || "Unknown Artist";
  state.lyrics = lyrics.length ? lyrics : DEMO_LYRICS;
  state.lineMoods = assignMoodsForLyrics(state.lyrics);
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

  renderScrollLyrics();
  updateActiveLine(true);
}

function renderScrollLyrics() {
  lyricsTrack.innerHTML = "";
  state.lyrics.forEach((item, index) => {
    const moodKey = state.lineMoods[index] || "letting-go";
    const el = document.createElement("div");
    el.className = "lyric-line";
    el.dataset.index = index;
    el.innerHTML = `<span class="line-icon">${MOODS[moodKey].icon}</span><span>${escapeHtml(item.text)}</span>`;
    el.addEventListener("click", () => seekTo(item.time));
    lyricsTrack.appendChild(el);
  });
}

function renderKineticLine(idx) {
  const safeIdx = Math.max(0, idx);
  const current = state.lyrics[safeIdx];
  const prev = state.lyrics[safeIdx - 1];
  const next = state.lyrics[safeIdx + 1];
  if (!current) return;

  // Cycle position & angle choreography
  const posClass = POSITIONS[safeIdx % POSITIONS.length];
  kineticStage.className = `kinetic-stage ${posClass}${state.stageMode === "kinetic" ? "" : " hidden"}`;

  // Guaranteed different emotional visual every single sentence
  const moodKey = state.lineMoods[safeIdx] || "letting-go";
  const mood = MOODS[moodKey];
  state.currentMood = moodKey;
  document.body.dataset.mood = moodKey;

  moodPill.textContent = mood.label;
  moodCaption.textContent = mood.caption;
  // Re-trigger pop animation cleanly
  visualEmblem.innerHTML = "";
  void visualEmblem.offsetWidth;
  visualEmblem.innerHTML = mood.svg;

  cinePrev.textContent = prev ? prev.text : "";
  cineNext.textContent = next ? next.text : "";

  // Word-by-word reveal with special font treatments
  cineCurrent.innerHTML = "";
  const words = current.text.split(/\s+/);
  words.forEach((word, i) => {
    const span = document.createElement("span");
    const specialCls = getSpecialWordClass(word);
    span.className = specialCls ? `word ${specialCls}` : "word";
    span.textContent = word;
    span.style.animationDelay = `${Math.min(i * 0.085, 0.9)}s`;
    cineCurrent.appendChild(span);
  });
}

function getCurrentTime() {
  return state.hasAudio ? audioPlayer.currentTime : state.timerTime;
}

function seekTo(timeSec) {
  const clamped = Math.max(0, Math.min(state.duration, timeSec));
  if (state.hasAudio) audioPlayer.currentTime = clamped;
  else state.timerTime = clamped;
  seekBar.value = clamped;
  currentTimeEl.textContent = formatTime(clamped);
  updateActiveLine(true);
}

function updateActiveLine(force = false) {
  const t = getCurrentTime() + state.offset;
  let idx = -1;
  for (let i = 0; i < state.lyrics.length; i++) {
    if (t >= state.lyrics[i].time) idx = i;
    else break;
  }

  if (idx === state.activeIndex && !force) return;
  state.activeIndex = idx;

  renderKineticLine(idx >= 0 ? idx : 0);

  const nodes = lyricsTrack.querySelectorAll(".lyric-line");
  nodes.forEach((node, i) => {
    node.classList.remove("active", "past");
    if (i < idx) node.classList.add("past");
    if (i === idx) node.classList.add("active");
  });

  if (state.stageMode === "scroll" && idx >= 0 && nodes[idx]) {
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
  if (state.hasAudio) audioPlayer.play().catch(() => {});
  state.lastTick = performance.now();
  cancelAnimationFrame(state.rafId);
  state.rafId = requestAnimationFrame(tick);
}

function pause() {
  state.isPlaying = false;
  playPauseBtn.textContent = "▶";
  if (state.hasAudio) audioPlayer.pause();
  cancelAnimationFrame(state.rafId);
}

playPauseBtn.addEventListener("click", () => (state.isPlaying ? pause() : play()));
$("restartBtn").addEventListener("click", () => seekTo(0));
$("prevBtn").addEventListener("click", () => {
  const target = Math.max(0, state.activeIndex - 1);
  if (state.lyrics[target]) seekTo(state.lyrics[target].time);
});
$("nextBtn").addEventListener("click", () => {
  const target = Math.min(state.lyrics.length - 1, state.activeIndex + 1);
  if (state.lyrics[target]) seekTo(state.lyrics[target].time);
});

seekBar.addEventListener("input", (e) => seekTo(parseFloat(e.target.value)));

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
    const res = await fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(query)}`);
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
        setTrack({
          title: item.trackName,
          artist: item.artistName,
          lyrics: parseLyrics(raw, item.duration || 180),
          duration: item.duration || 180,
        });
        seekTo(0);
        play();
      });
      resultsEl.appendChild(btn);
    });
    return data;
  } catch (err) {
    statusEl.textContent = "Could not reach LRCLIB. Upload lyrics manually instead.";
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
  audioPlayer.src = URL.createObjectURL(file);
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
  $("syncStatus").textContent = `Ready! Next: "${lines[0]}" (tap Stamp or press Space)`;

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

// Initialize
setTrack({
  title: "The One That Got Away",
  artist: "Katy Perry · Demo Preview (upload audio for sound)",
  lyrics: DEMO_LYRICS,
  duration: 26,
});


// ---------- Background Manager (Upload, Choose, Changing / Static) ----------
const bgSlideshowEl = document.querySelector(".bg-slideshow");
const bgOverlayEl = bgSlideshowEl ? bgSlideshowEl.querySelector(".bg-overlay") : null;
const bgModeSelect = document.getElementById("bgModeSelect");
const bgIntervalRow = document.getElementById("bgIntervalRow");
const bgIntervalSelect = document.getElementById("bgIntervalSelect");
const bgUploadInput = document.getElementById("bgUpload");
const bgThumbsEl = document.getElementById("bgThumbs");

const bgState = {
  items: [
    { id: "preset-1", src: "backgrounds/bg-1.jpg", label: "Bench & Camcorder", removable: false },
    { id: "preset-2", src: "backgrounds/bg-2.jpg", label: "City Lights Couple", removable: false },
    { id: "preset-3", src: "backgrounds/bg-3.jpg", label: "Golden Field", removable: false },
  ],
  activeIndex: 0,
  mode: "changing", // "changing" | "static"
  intervalMs: 10000,
  timer: null,
};

function renderBgSlides() {
  if (!bgSlideshowEl) return;
  bgSlideshowEl.querySelectorAll(".bg-slide").forEach((el) => el.remove());

  bgState.items.forEach((item, idx) => {
    const slide = document.createElement("div");
    slide.className = idx === bgState.activeIndex ? "bg-slide active" : "bg-slide";
    slide.style.backgroundImage = `url('${item.src}')`;
    bgSlideshowEl.insertBefore(slide, bgOverlayEl);
  });
}

function renderBgThumbs() {
  if (!bgThumbsEl) return;
  bgThumbsEl.innerHTML = "";

  bgState.items.forEach((item, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = idx === bgState.activeIndex ? "bg-thumb active" : "bg-thumb";
    btn.title = item.label || `Background ${idx + 1}`;
    btn.style.backgroundImage = `url('${item.src}')`;
    btn.addEventListener("click", () => {
      setActiveBg(idx);
    });

    if (item.removable) {
      const rm = document.createElement("span");
      rm.className = "bg-thumb-remove";
      rm.textContent = "×";
      rm.title = "Remove background";
      rm.addEventListener("click", (e) => {
        e.stopPropagation();
        removeBgItem(idx);
      });
      btn.appendChild(rm);
    }

    bgThumbsEl.appendChild(btn);
  });
}

function setActiveBg(idx) {
  if (bgState.items.length === 0) return;
  bgState.activeIndex = ((idx % bgState.items.length) + bgState.items.length) % bgState.items.length;

  const slides = bgSlideshowEl ? bgSlideshowEl.querySelectorAll(".bg-slide") : [];
  slides.forEach((slide, i) => {
    if (i === bgState.activeIndex) {
      slide.classList.remove("active");
      void slide.offsetWidth;
      slide.classList.add("active");
    } else {
      slide.classList.remove("active");
    }
  });

  if (bgThumbsEl) {
    bgThumbsEl.querySelectorAll(".bg-thumb").forEach((thumb, i) => {
      thumb.classList.toggle("active", i === bgState.activeIndex);
    });
  }

  // Restart slideshow timer from the newly chosen image so it doesn't immediately jump away
  if (bgState.mode === "changing") restartBgTimer();
}

function removeBgItem(idx) {
  const item = bgState.items[idx];
  if (!item || !item.removable) return;
  if (item.src.startsWith("blob:")) URL.revokeObjectURL(item.src);
  bgState.items.splice(idx, 1);

  if (bgState.activeIndex >= bgState.items.length) {
    bgState.activeIndex = Math.max(0, bgState.items.length - 1);
  }
  renderBgSlides();
  renderBgThumbs();
  restartBgTimer();
}

function restartBgTimer() {
  clearInterval(bgState.timer);
  bgState.timer = null;

  if (bgState.mode === "changing" && bgState.intervalMs > 0 && bgState.items.length > 1) {
    bgState.timer = setInterval(() => {
      setActiveBg(bgState.activeIndex + 1);
    }, bgState.intervalMs);
  }
}

function updateBgModeUI() {
  if (bgIntervalRow) {
    bgIntervalRow.style.display = bgState.mode === "changing" ? "flex" : "none";
  }
}

if (bgModeSelect) {
  bgModeSelect.addEventListener("change", (e) => {
    bgState.mode = e.target.value;
    updateBgModeUI();
    restartBgTimer();
  });
}

if (bgIntervalSelect) {
  bgIntervalSelect.addEventListener("change", (e) => {
    bgState.intervalMs = parseInt(e.target.value, 10) || 10000;
    restartBgTimer();
  });
}

if (bgUploadInput) {
  bgUploadInput.addEventListener("change", (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    let lastAddedIdx = bgState.activeIndex;
    files.forEach((file) => {
      if (!file.type.startsWith("image/")) return;
      const url = URL.createObjectURL(file);
      bgState.items.push({
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        src: url,
        label: file.name,
        removable: true,
      });
      lastAddedIdx = bgState.items.length - 1;
    });

    bgUploadInput.value = "";
    renderBgSlides();
    renderBgThumbs();
    setActiveBg(lastAddedIdx);
  });
}

// Initialize Background Manager
renderBgSlides();
renderBgThumbs();
updateBgModeUI();
restartBgTimer();
