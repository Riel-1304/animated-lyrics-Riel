# Animated Lyrics Studio — Kinetic Edition v6

A zero-build, static web app for **kinetic, moving music lyrics** with **14 unique emotional visuals** — ready for **GitHub** and **Vercel**.

## What's New in v3
- **14 Distinct Emotional Visuals (Never Repeats Back-to-Back):** Every single sentence automatically switches to a different SVG visual:
  - 💔 Heartbreak, 💖 Devotion, 🥀 Letting Go, ⏳ Fading Memory, 🌙 Midnight Sky, 🌧️ Quiet Rain, 🪶 Weightless, ✈️ Unsent Letter, 📸 Torn Photograph, 🕯️ Fading Flame, 🦋 Moving On, 🌠 Wishing Star, 🌅 Open Road, 🌊 Tides of Time.
- **Kinetic Position & Angle Choreography:** Each lyric line moves smoothly across the stage—top-left (tilted), center, bottom-right (tilted), top-right, middle-left, tilted center, bottom-left, and middle-right.
- **Multi-Font Special Words:** Highlights emotional words automatically using expressive fonts:
  - *Caveat* cursive script for romantic words (`love`, `heart`, `girl`, `kiss`, `hold`)
  - *Cinzel* cinematic serif for poetic words (`life`, `promise`, `world`, `forever`, `memory`)
  - *Syne* bold gradient for dramatic emphasis (`another`, `never`, `someday`, `away`)
  - Wavy underlined *Playfair Display* italic for heartbreak words (`lost`, `gone`, `broken`, `tears`, `goodbye`)

## Deploy to GitHub & Vercel
1. Unzip `animated-lyrics-studio-v3.zip` and replace the 5 files in your GitHub repository.
2. Push to GitHub — Vercel will automatically redeploy.

## What's New in v6
- **Rotating Night City Backgrounds:** Your 3 uploaded photos are bundled in `backgrounds/` (`bg-1.jpg`, `bg-2.jpg`, `bg-3.jpg`) and automatically crossfade every **10 seconds** with a subtle Ken Burns zoom.
- **Adjustable Interval:** Use the **BG Switch** dropdown in the sidebar to change the speed (`Every 6s`, `Every 10s`, `Every 15s`, or `Off`).

## What's Fixed in v6
- **Crystal-Clear Visible Backgrounds:** Removed the heavy 22px frosted blur and dark overlay from the main lyric stage, and raised active slide opacity to `1.0` so your 3 night city photos show sharply behind the lyrics.

## What's New in v6
- **New Backgrounds (Previous Ones Replaced):** Replaced all previous background images with your 3 new photos (`backgrounds/bg-1.jpg`, `backgrounds/bg-2.jpg`, `backgrounds/bg-3.jpg`).
- **Background Controls in Sidebar:**
  - **BG Mode:** Switch between `Changing (Slideshow)` and `Static (Single)`.
  - **BG Speed:** Choose rotation timing (`Every 6s`, `Every 10s`, `Every 15s`, `Every 20s`).
  - **Thumbnail Picker:** Click any background thumbnail to switch to it immediately.
  - **+ Upload:** Upload your own background image(s) directly in the browser (with a `×` button to remove uploaded ones).
