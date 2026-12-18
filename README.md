# Animated Lyrics Studio

A zero-build, static web app for **animated, time-synced music lyrics** — ready for **GitHub** and **Vercel**.

## Features
- **Search Song (LRCLIB API):** Search any song or artist and load time-synced `.lrc` lyrics live. Includes a one-click featured preset for **The One That Got Away** by Katy Perry (originally titled *"In Another Life"*).
- **Upload Audio & Lyrics:** Load your own local `.mp3`, `.wav`, `.ogg`, or `.m4a` file along with a `.lrc` or `.txt` file (or paste lyrics directly).
- **Sync Tool:** Paste plain lyrics, play your audio, and tap **Stamp Line** (or press `Space`) to record exact timestamps and export a `.lrc` file.
- **Smooth Animations & Themes:** Active-line glow, blur-to-focus scaling, auto-scroll, click-any-line to seek, 4 themes, font size slider, timing offset control, and Fullscreen mode.

## Deploy to GitHub & Vercel
1. Unzip this folder and push the files (`index.html`, `style.css`, `app.js`, `vercel.json`, `README.md`) to a new GitHub repository.
2. Go to [vercel.com](https://vercel.com), click **Add New → Project**, and import that GitHub repo.
3. Leave the Framework Preset as **Other** (no build command or output directory needed) and click **Deploy**.
