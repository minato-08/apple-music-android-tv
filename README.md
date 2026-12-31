<div align="center">

<img src="docs/icon.png" width="96" alt="AMTV icon">

# AMTV (Apple Music UI Fork) — Apple Music for Android TV & Google TV

**A fork of [megarohas/apple-music-android-tv](https://github.com/megarohas/apple-music-android-tv) featuring a redesigned Now Playing screen inspired by Apple Music's native full-screen player (macOS / iPadOS) with an ultra-lightweight liquid-marble fluid backdrop.**

[![Download APK](https://img.shields.io/github/v/release/minato-08/apple-music-android-tv?label=Download%20APK&color=fa233b&style=for-the-badge)](https://github.com/minato-08/apple-music-android-tv/releases/latest/download/amtv.apk)
&nbsp;
[![License: MIT](https://img.shields.io/badge/license-MIT-333?style=for-the-badge)](LICENSE)

**English** · [日本語](README.ja.md)  
<sub>Upstream-based translations: [Deutsch](README.de.md) · [Español](README.es.md) · [Français](README.fr.md) · [Português](README.pt-BR.md) · [Русский](README.ru.md) · [हिन्दी](README.hi.md) · [简体中文](README.zh-CN.md)</sub>

[What’s different in this fork](#whats-different-in-this-fork) · [Screenshots](#screenshots) · [Install in 5 minutes](#install) · [Remote controls](#using-it-with-the-remote) · [FAQ](#faq) · [How it works](#how-it-works)

<img src="docs/screenshots/now_lyrics.jpg" width="820" alt="AMTV Now Playing screen with synced lyrics and liquid-marble backdrop">

</div>

---

## What’s different in this fork

Built on top of upstream [megarohas/apple-music-android-tv](https://github.com/megarohas/apple-music-android-tv) (`v1.0.9`), this fork redesigns the **Now Playing** experience to closely mirror Apple Music’s native full-screen player while staying smooth on low-power Android TV boxes:

- **Ultra-lightweight liquid-marble fluid backdrop** — extracts true dominant colors via K-means clustering from the album artwork (preventing fake green blending on complementary covers) and renders a calm, swirling 2-vortex liquid-marble shader (`48×27` WebGL / `32×18` 2D Canvas fallback, hardware-upscaled, perceptual luminance cap & baked-in vignette so lyrics always stay legible). Uses an adaptive timer loop (~15 fps playing / ~9 fps paused, avoiding `page.js`’s `requestAnimationFrame` hook overhead) and 64-bit JS phase wrapping so playback stays smooth for hours even on Mali FP16 GPUs.
- **Native full-screen layout & GPU transitions** — large square cover that springs down gently when paused, left-aligned `Title` and `Artist — Album` with ★ / ••• actions, knobbed white scrubber with elapsed and remaining (`-M:SS`) times, single-row transport (`Shuffle · Prev · Play/Pause · Next · Repeat`), and bottom-right Lyrics / Up Next toggles. Smoothly transitions via GPU `transform` between centered, 2-column, and idle views.
- **Dedicated Up Next (Queue) panel** — toggleable queue panel with artwork thumbnails; press **→** to browse upcoming tracks and **OK** to jump straight to any song.
- **Improved Japanese typography & synced lyrics** — bundles **IBM Plex Sans JP** (Medium & Bold, SIL OFL 1.1, scoped via `unicode-range` so non-Japanese screens incur zero load) with proportional Japanese kerning (`font-feature-settings: "palt"`), explicit `lang` attribute to prevent CJK glyph mix-ups, natural Japanese/CJK line wrapping, and subtle interlude dots (`• • •`).
- **3-level visual effects setting** — **Settings → Now Playing visuals**: *Balanced (animated background)* (default, smooth on low-end boxes), *Full (animated background & lyric blur)*, or *Lightweight (static background)*.
- **Consistent signing & CI releases** — built automatically via GitHub Actions with a persistent signing key so future fork releases install right over the existing app without signing in again.

> **Note:** Because this fork is signed with its own release key, uninstall the upstream AMTV APK once before installing this fork. Subsequent updates from this fork can be installed right over the existing app while keeping your Apple ID session.

## What is this?

There is **no official Apple Music app for Android TV / Google TV**. Apple's Android phone app can be sideloaded, but it is built for touch screens and is painful with a remote. Casting from a phone works, but then your phone is the remote.

**AMTV** gives your TV a proper Apple Music app:

- you sign in **once** with your Apple ID, on Apple's own sign-in page;
- you browse **Home, Browse, Radio, Library and Search** with the arrows of your remote;
- you press OK and the music plays, with a full-screen **Now Playing** view.

It is free, open source and contains **no hacks**: under the hood it runs **Apple's official web player** ([music.apple.com](https://music.apple.com)) and only puts a TV-friendly interface on top of it. Playback, DRM and your account stay with Apple.

> You need an **Apple Music subscription**. AMTV is not affiliated with or endorsed by Apple.

## Screenshots

### Redesigned Now Playing & Settings (Fork)

| | |
|:---:|:---:|
| <img src="docs/screenshots/now_controls.jpg" alt="Now Playing: centered full-screen player with liquid-marble backdrop"> | <img src="docs/screenshots/now_calm.jpg" alt="Now Playing: calm idle view with floating cover and title"> |
| **Now Playing** — centered artwork, white knob scrubber, single-row transport | **Idle (Calm) view** — controls fade away after a few seconds |
| <img src="docs/screenshots/now_queue.jpg" alt="Now Playing with Up Next queue panel"> | <img src="docs/screenshots/settings.jpg" alt="Settings with 3-level Now Playing visuals option"> |
| **Up Next** — queue panel with artwork thumbnails; press **→** to pick a song | **Settings** — 3-level Now Playing visuals, language, website mode |

### Browsing & Navigation

| | |
|:---:|:---:|
| <img src="docs/screenshots/browse.jpg" alt="Browse: Apple Music editorial shelves on a TV"> | <img src="docs/screenshots/radio.jpg" alt="Radio: Apple Music 1, Hits and Country live stations"> |
| **Browse** — Apple's editorial picks, new music, charts | **Radio** — Apple Music 1, Hits, Country and shows |
| <img src="docs/screenshots/album.jpg" alt="Album page with track list and Play/Shuffle buttons"> | <img src="docs/screenshots/artist.jpg" alt="Artist page with bio and top songs"> |
| **Album** — popular tracks marked, Play / Shuffle | **Artist** — bio, top songs, albums, similar artists |
| <img src="docs/screenshots/search.jpg" alt="Search results for artists and songs"> | <img src="docs/screenshots/menu.jpg" alt="Hold OK menu: Play Next, Play Last, Add to Library"> |
| **Search** — with the TV's on-screen keyboard | **Hold OK** — Play Next, Play Last, Add to Library, Station |

## Features

- 🎛️ **Made for the remote** — arrows move between cards, OK plays or opens, Back goes back. Focus remembers where you were in every row.
- 🏠 **Home** — your personal recommendations: *Made for You* playlists, recently played, stations for you, new releases.
- 🧭 **Browse & Radio** — Apple's editorial shelves, charts, live radio (Apple Music 1, Hits, Country…) and radio shows.
- 📚 **Library** — recently added, playlists, albums, artists, songs.
- 🔍 **Search** — artists, songs, albums, playlists and stations, with search history.
- 💿 **Album, playlist and artist pages** — Play, Shuffle, Add to Library; popular tracks are marked like in Apple Music.
- 🎵 **Now Playing (Apple Music–style)** — big square artwork, smooth liquid-marble backdrop extracted from the cover, unified GPU transitions, and auto-hiding controls (**←/→** skip tracks while hidden). Long titles scroll; cover, metadata, and clock gently drift to prevent OLED burn-in.
- 📝 **Synced Lyrics & Up Next** — word/syllable-synced lyrics (with improved Japanese/CJK wrapping) and a dedicated Up Next queue panel toggled from the bottom-right buttons.
- ⭐ **Favorites & Track Menu** — star button for Favorites and ••• menu for Add to Library, Create Station, Go to Artist, and Go to Album.
- ⚡ **Tuned for low-end TV boxes** — designed for Mali-G31 / Cortex-A55 class boxes: low-res hardware-upscaled fluid shader (`48×27`, ~15 fps playing / ~9 fps paused) by default, GPU yield on remote input, plus a **Lightweight (static background)** mode in Settings.
- 🗣️ **Voice & automation hooks** — start a station or skip tracks via Android intents (see [Automation](#voice-assistants--automation)); works with [megarohas_tv_voice](https://github.com/megarohas/megarohas_tv_voice).
- 🌐 **Nine interface languages** — English, Deutsch, Español, Français, Português, Русский, हिन्दी, 日本語 and 简体中文.
- 🖱️ **Website mode** — the full Apple Music website with an on-screen pointer, for anything the TV interface doesn't do yet.

## Install

### What you need

- An **Android TV / Google TV** device with **Android 10 or newer** (TV boxes, sticks, TVs with Android TV / Google TV).
- An **Apple Music subscription** and your **Apple ID**.
- 5 minutes.

### Option 1 — with the free “Downloader” app (easiest, no computer)

1. On the TV open **Google Play** and install **Downloader** (by AFTVnews).
2. Allow installing apps from it: **Settings → Apps → Security & restrictions → Unknown sources → Downloader → On**
   *(the path differs a little between TVs; search Settings for “Unknown sources”)*.
3. Open **Downloader**, type this address and press **Go**:
   ```
   https://github.com/minato-08/apple-music-android-tv/releases/latest/download/amtv.apk
   ```
4. When it finishes, press **Install**, then **Open**.

### Option 2 — send the file from your phone or computer

1. Download [`amtv.apk`](https://github.com/minato-08/apple-music-android-tv/releases/latest/download/amtv.apk).
2. Send it to the TV with an app like **Send Files to TV**, **LocalSend**, or a USB stick.
3. Open it on the TV with a file manager and press **Install** (allow “Unknown sources” for that file manager when asked).

### Option 3 — ADB (for tinkerers)

```bash
adb connect <TV-IP>:5555
adb install -r amtv.apk
```

### First start

1. Open **AMTV** from the apps row (red tile with a music note).
2. Press **Sign In** — Apple's own sign-in page opens, adapted for the remote: **↑ / ↓** choose a field or button (red frame), **OK** on a field brings up the on-screen keyboard, **OK** on a button presses it. Type your Apple ID → Continue → password → Sign In. Two-factor codes arrive on your iPhone / Mac as usual.
   > Tip: the **Google TV** app on your phone works as a keyboard for the TV — you can paste your password from a password manager.
3. Done — AMTV switches to the TV interface. You stay signed in; next time it opens straight to Home.

> Your password is typed **only into Apple's page** (`idmsa.apple.com`). AMTV never sees or stores it.

## Using it with the remote

| Button | What it does |
|---|---|
| **← ↑ → ↓** | Move between cards, rows and the top bar. Tabs open as soon as you land on them. |
| **→ at the end of a row / ← at the start** | Jump to the next / previous tab (from Home, **←** goes straight to Now Playing). |
| **OK** | Play a song or station, open an album / playlist / artist. |
| **Hold OK** | Menu: Play, Shuffle, Play Next, Play Last, Add to Library, Create Station. |
| **Back** | Back to the previous page → Home → leaves the app (music pauses). |
| **Play/Pause, Next, Previous** (if your remote has them) | Control the music anywhere in the app. |

In **Now Playing**:

| Button | What it does |
|---|---|
| any key | Shows the controls (they hide after a few seconds) |
| **← / →** while controls are hidden | Previous / next track |
| **↓** to the progress bar, then **← / →** | Scrub 10 s per press (one smooth seek after you stop) |
| ⭐ / ••• | Toggle Favorites, or open track menu (Add to Library, Station, Go to Artist/Album) |
| Lyrics / Up Next (bottom-right) | Toggle synced lyrics or Up Next queue (press **→** to pick a queued track) |

## Voice assistants & automation

AMTV accepts simple commands as Android intents, so voice remotes, Tasker-like tools or a script can drive it:

```bash
# start a station / playlist / album (opens the app if needed, shows the player when the music starts)
adb shell am start -n com.megarohas.amtv/.MainActivity --es play ra.978194965      # Apple Music 1
adb shell am start -n com.megarohas.amtv/.MainActivity --es play pl.<playlist-id>

# control the player
adb shell am start -n com.megarohas.amtv/.MainActivity --es cmd next        # next | prev | pause | play | toggle
adb shell am start -n com.megarohas.amtv/.MainActivity --es cmd favorite    # ⭐ add the current song
adb shell am start -n com.megarohas.amtv/.MainActivity --es cmd unfavorite  # remove it (does nothing if it isn't a favorite)
```

IDs are the ones in Apple Music links (`music.apple.com/…/playlist/…/pl.xxxx`, stations `ra.…`, albums are numbers). The voice remote [megarohas_tv_voice](https://github.com/megarohas/megarohas_tv_voice) uses exactly this: *“Remote, play music”* wakes the TV box, opens AMTV and starts your station.

## FAQ

<details><summary><b>Is there an official Apple Music app for Android TV / Google TV?</b></summary>

No (as of 2026). Apple ships Apple Music for Android phones, and for some smart TVs (Samsung, LG), but not for Android TV / Google TV boxes. AMTV fills that gap using Apple's own web player.
</details>

<details><summary><b>Is it legal? Does it crack DRM?</b></summary>

AMTV does **not** circumvent DRM or extract tokens. Music plays through Apple's official web player with the TV's built-in Widevine, exactly as in a desktop browser on music.apple.com. You need your own paid subscription. AMTV is an independent, unofficial project.
</details>

<details><summary><b>Will it work on my TV box / Fire TV?</b></summary>

It should work on any Android TV / Google TV device with Android 10+ and Widevine (Chromecast with Google TV, NVIDIA Shield, Xiaomi TV Box, Onn, Sony Bravia / Google TV sets). Fire TV is untested — reports are welcome.
</details>

<details><summary><b>Lossless, Dolby Atmos, music videos?</b></summary>

AMTV plays what Apple's web player plays: high-quality AAC. Lossless and Dolby Atmos are not available on the web. Music videos are not supported yet.
</details>

<details><summary><b>Why does the very first start take ~10 seconds?</b></summary>

The app loads Apple's web player and restores your sign-in; the start screen shows what it is doing. Starting a station takes a few seconds because Apple's player fetches the station's tracks, a playback license and the first audio before playing. Later navigation is cached and quick.
</details>

<details><summary><b>Does the music keep playing when I leave the app?</b></summary>

It pauses when you leave the app (Home button, another app), and keeps playing under the TV's screensaver.
</details>

<details><summary><b>The content is from another country</b></summary>

Apple Music shows the catalog of your Apple ID's country. Before you sign in, the website may guess a country from your IP address.
</details>

## Troubleshooting

| Problem | Try this |
|---|---|
| Stuck on the start screen | Check the internet connection; the start screen gives up after 30 s and shows the website. |
| “Sign-in needed” every time | Make sure the TV's date and time are correct; sign in again from Settings → Website mode. |
| No sound, or “Couldn't start playback” | Your device needs Widevine (all Google-certified TVs have it). Check that your subscription is active on music.apple.com. |
| The pointer appears instead of the TV interface | Press **Back** — it returns from website mode to the TV interface. |
| Background feels heavy on an older TV | Go to **Settings → Now Playing visuals** and choose **Lightweight (static background)**. |
| Something looks wrong after an update | Settings → **Refresh data**, or clear the app's storage in Android settings (you will need to sign in again). |

## How it works

```
┌──────────────── AMTV (Android app) ────────────────┐
│  WebView ── music.apple.com (Apple's web player)    │
│    │          ├── MusicKit JS: your signed-in session│
│    │          └── <audio> + Widevine: playback       │
│    └── TV interface (HTML/CSS/JS in a shadow DOM)    │
│           data  ← MusicKit API (amp-api)             │
│           play  → MusicKit setQueue / play           │
│  Remote keys ─► MainActivity ─► the TV interface     │
│  Intents (--es play / --es cmd) ─► the player        │
└─────────────────────────────────────────────────────┘
```

- **No DRM tricks, no token extraction.** The interface asks Apple's API through the page's own signed-in MusicKit session and starts playback with MusicKit, like the website does.
- **Apple's own page stays loaded but hidden** (`display: none`) — it owns the player. AMTV keeps it on a page without animated artwork and refuses background requests it would make only for itself (motion-artwork HLS video, its own thumbnails, analytics).
- **Lightweight fluid backdrop for TV GPUs** — the Now Playing screen downsamples the artwork into a tone-tuned 8×8 color grid and renders a 2-vortex domain-warped liquid-marble shader (with the edge vignette baked in, avoiding a separate full-screen alpha layer) onto a tiny `48×27` WebGL canvas (or `32×18` 2D Canvas CPU fallback), hardware-upscaled by the compositor. No `exp()`/`pow()` in the shader, single-texture sampling when not cross-fading, adaptive timer cadence (~15 fps playing / ~9 fps paused, bypassing `page.js`’s `requestAnimationFrame` hook), 64-bit JS phase wrapping to prevent FP16 drift over long sessions, brief GPU yield during remote input, and a static-background mode in Settings.
- **Smooth GPU transitions & timer-driven lyrics** — single/2-column/idle player poses animate via a single GPU `transform`; lyrics advance on timers scheduled for the next word rather than a per-frame loop; OLED drift and scrubber updates run at a low cadence (400 ms active / 1 s idle, stepping up only during title marquee scrolling).
- **Exact play time** — MusicKit reports time in whole seconds; the scrubber and timestamps follow the underlying player's exact time so they never jump backwards.
- **Remote navigation** — a lightweight focus engine with row memory, `transform`-based shelves, edge-to-tab switching, and an on-screen pointer for website mode.

Code map:

| Path | What's inside |
|---|---|
| `src/com/megarohas/amtv/MainActivity.java` | WebView, splash, remote key routing, intents, request filter |
| `src/com/megarohas/amtv/Cursor.java` | the on-screen pointer for website mode |
| `res/raw/page.js` | small fixes injected into Apple's page (blocks motion-artwork HLS, freezes hidden scene rAF) |
| `res/raw/tv_i18n.js` | interface translations (9 languages, keyed by the Russian originals) |
| `res/raw/tv_core.js` | TV interface shell: focus engine, tabs, unified motion tokens, API helpers, playback |
| `res/raw/tv_screens.js` | Home, Browse, Radio, Library, Search, Settings (including visuals mode), album / playlist / artist |
| `res/raw/tv_player.js` | Now Playing: liquid-marble WebGL/Canvas backdrop, 2-column layout, synced lyrics, Up Next queue, scrubbing, favorites |
| `res/raw/signin.js` | Apple's sign-in page adapted for the remote (presentation only, never reads input) |
| `res/values*/strings.xml` | start screen strings in each language |
| `res/raw/brand.js` | branding knobs (icons, font) |
| `.github/workflows/build.yml` | GitHub Actions APK build, persistent keystore signing, and tag release attachment |
| `tools/cdp.mjs` | Chrome DevTools helper: inspect and hot-reload the interface on a real TV |

## Build from source

No Gradle — the Makefile calls the Android SDK tools directly; a build takes a few seconds.

Requirements: **Android SDK** (build-tools 36.0.0, platform `android-36`), **JDK 17 or newer**, `make`, `adb`.

```bash
git clone https://github.com/minato-08/apple-music-android-tv.git
cd apple-music-android-tv
make                                   # → build/amtv.apk (signed with your debug key)
make install TV=192.168.1.50:5555      # adb-connected TV box; or put `TV = …` into local.mk
make start

make dev-install && make dev-start     # a separate “AMTV Dev” app next to it (own sign-in and data) for testing
```

Paths can be overridden: `make SDK=/path/to/sdk BT=$SDK/build-tools/36.0.0`.

You can also build via **GitHub Actions** (`.github/workflows/build.yml`): push a `v*` tag to automatically build and attach `amtv.apk` to a GitHub Release. Setting the repository secret `ANDROID_KEYSTORE_BASE64` (base64-encoded keystore with alias `androiddebugkey` / password `android`) keeps the APK signature consistent across releases.

Develop on a real TV without reinstalling:

```bash
make devtools                                  # forwards the WebView's DevTools to localhost:9222
node tools/cdp.mjs run res/raw/tv_i18n.js res/raw/tv_core.js res/raw/tv_screens.js res/raw/tv_player.js
node tools/cdp.mjs eval '__tv.boot()'          # hot-reloaded interface
node tools/cdp.mjs shot screen.png             # or inspect in chrome://inspect
```

## Credits

- [**megarohas/apple-music-android-tv**](https://github.com/megarohas/apple-music-android-tv) — the upstream AMTV project that this fork is built on.
- [**JObersi10/apple-music-tv**](https://github.com/JObersi10/apple-music-tv) — a native Android TV Apple Music client whose research on Apple's web API and TV UX ideas helped upstream AMTV.
- [**Material Icons**](https://github.com/google/material-design-icons) (Apache License 2.0) — the base of AMTV's icon set. See [NOTICE](NOTICE).
- [**IBM Plex Sans JP**](https://github.com/IBM/plex) (SIL Open Font License 1.1) — bundled Japanese UI & lyrics font (`assets/fonts/`). See [NOTICE](NOTICE) and [OFL-IBM-Plex.txt](assets/fonts/OFL-IBM-Plex.txt).
- **Apple MusicKit on the Web** — Apple's player and API that AMTV talks to.

## Legal

AMTV is an independent open-source project, **not affiliated with, authorized or endorsed by Apple Inc.** Apple, Apple Music and Apple ID are trademarks of Apple Inc., used here only to describe what the app works with. AMTV doesn't include Apple's fonts, icons or logos, doesn't modify or circumvent DRM and requires a valid Apple Music subscription.

## License

[MIT](LICENSE) © 2026 megarohas
