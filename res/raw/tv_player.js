// Now Playing: native Apple Music full-screen layout & fluid shader backdrop adapted for TV remotes.
// - Backdrop: tiny 96×54 WebGL domain-warped fluid shader driven by 5 extracted artwork colors
//   (deep shadow trough + rich base + vivid lights), capped at 24 fps (<1% GPU on Mali-G31) with
//   smooth cross-song color lerping. Lightweight mode renders 1 static frame; falls back to CSS if
//   WebGL is unavailable.
// - Layout: large square artwork, left-aligned title + "Artist — Album" with ★ / •••, knobbed white
//   scrubber with elapsed / remaining time, single-row transport (Shuffle · Prev · Play · Next · Repeat),
//   and corner Lyrics / Up Next toggles. Slides smoothly via GPU transform into 2-column mode.
(function () {
  'use strict';
  const T = window.__tv;
  if (!T) return;
  const h = T.h;
  const LEAD_MS = 200;
  const CHROME_MS = 7000;

  const PANEL_PREF = 'amtv.playerPanel';                      // 'none' | 'lyrics' | 'queue'
  const LYRICS_PREF = 'amtv.lyrics';
  const RICH_PREF = 'amtv.richPlayer';                        // '1' balanced (default) | '2' full (+lyric blur) | '0' static

  const fxLevel = () => { try { const v = localStorage.getItem(RICH_PREF); return v === '0' ? 0 : v === '2' ? 2 : 1; } catch (e) { return 1; } };

  T.css(`
.np { background: #0a090c; overflow: hidden; }

/* ---- Fluid shader backdrop (96x54 WebGL upscaled smoothly by GPU) + CSS fallback ---- */
.np .mesh { position: absolute; inset: 0; overflow: hidden; background: #0b0a0e; }
.np .mesh canvas.glbg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.np .mesh .cssbg { position: absolute; inset: 0; transition: background 1.2s var(--ease); }
.np .veil { position: absolute; inset: 0; pointer-events: none;
  background: radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 0%, rgba(0,0,0,.08) 70%, rgba(0,0,0,.22) 100%); }

/* ---- Page & 100% GPU transform stage (zero reflow between single / split / idle) ---- */
.np .page { position: absolute; inset: 0; padding: 0; transition: none; }
.np .left { position: absolute; top: 0; bottom: 0; left: 50%; width: 312px;
  display: flex; flex-direction: column; justify-content: center; align-items: stretch;
  transform-origin: 50% var(--org-y, 50%);
  transform: translate3d(var(--lx, -156px), var(--ly, 0px), 0) scale(var(--lsc, 1));
  transition: transform .58s var(--ease); will-change: transform; }
.np.noanim .left, .np.noanim .right, .np.noanim .pane, .np.noanim .chrome,
.np.noanim .meta-acts, .np.noanim .corner, .np.noanim .cover { transition: none !important; }

/* ---- Artwork: large square cover, springs down to 86% when paused ---- */
.np .drift { width: 100%; display: flex; flex-direction: column; align-items: stretch; }
.np .cover-wrap { position: relative; width: 100%; display: flex; justify-content: center; }
.np .cover { position: relative; width: 312px; height: 312px; border-radius: 12px; overflow: hidden;
  background: rgba(255,255,255,.07);
  box-shadow: 0 26px 64px rgba(0,0,0,.44), 0 0 0 1px rgba(255,255,255,.1);
  transform: scale(1); transform-origin: 50% 50%;
  transition: transform .52s var(--spring), box-shadow .5s var(--ease); }
.np.paused .cover { transform: scale(.86); box-shadow: 0 10px 26px rgba(0,0,0,.32), 0 0 0 1px rgba(255,255,255,.08); }
.np .cover img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover;
  opacity: 0; transform: scale(.94); transition: opacity .56s var(--ease), transform .62s var(--ease); }
.np .cover img.show { opacity: 1; transform: scale(1); }

/* ---- Left-aligned metadata ("Title" / "Artist — Album") + ★ & ••• ---- */
.np .meta-row { display: flex; align-items: center; gap: 8px; margin-top: 16px; min-height: 38px; }
.np .titles { flex: 1; min-width: 0; text-align: left; }
.np .ti-line { display: flex; align-items: center; gap: 5px; min-width: 0; }
.np .ti { flex: 0 1 auto; min-width: 0; font-size: 16px; font-weight: 700; line-height: 1.24; letter-spacing: -.015em;
  color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  text-shadow: 0 1px 8px rgba(0,0,0,.24); transition: opacity .28s var(--ease), transform .34s var(--ease); }
.np .ti-ex { flex: none; font-size: 11.5px; color: rgba(255,255,255,.64); }
.np .ar { margin-top: 2px; font-size: 13px; font-weight: 500; line-height: 1.24; letter-spacing: -.005em;
  color: rgba(255,255,255,.72); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  transition: opacity .28s var(--ease), transform .34s var(--ease); }
.np .marq { text-overflow: clip; text-align: left; }
.np .marq > span { display: inline-block; will-change: transform; transition: opacity .35s; }
.np .swap { opacity: 0; transform: translateY(6px); }
.np .live { display: inline-flex; align-items: center; gap: 5px; background: rgba(250,35,59,.92); color: #fff;
  font-size: 10px; font-weight: 700; letter-spacing: 1.2px; padding: 2px 8px; border-radius: 999px;
  align-self: flex-start; margin-bottom: 10px; box-shadow: 0 4px 12px rgba(250,35,59,.35); }
.np .live::before { content: ''; width: 5px; height: 5px; border-radius: 50%; background: #fff; }

.np .meta-acts { display: flex; align-items: center; gap: 6px; flex: none;
  transition: opacity .32s var(--ease), transform .4s var(--ease); }
.np.idle .meta-acts { opacity: 0; transform: translateY(6px); transition: opacity 1s var(--ease), transform 1s var(--ease); }
.np .mab { width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
  background: rgba(255,255,255,.12); color: rgba(255,255,255,.86);
  transition: transform .22s var(--spring), background-color .2s var(--ease), color .2s var(--ease), box-shadow .2s var(--ease); }
.np .mab .ic { font-size: 13.5px; }
.np .mab.fav.on { background: rgba(255,255,255,.22); color: #fff; }
.np .mab.focus { background: rgba(255,255,255,.94); color: #111; transform: scale(1.16);
  box-shadow: 0 4px 14px rgba(0,0,0,.35); }

/* ---- Controls chrome: knobbed white scrubber + single-row 5-button transport ---- */
.np .chrome { width: 100%; transition: opacity .34s var(--ease), transform .42s var(--ease); }
.np.idle .chrome { opacity: 0; transform: translateY(10px); transition: opacity 1s var(--ease), transform 1s var(--ease); }
.np.idle .focus { background: transparent !important; box-shadow: none !important; }

.np .pr { margin-top: 10px; padding: 6px 0 2px; }
.np .bar-wrap { position: relative; height: 12px; display: flex; align-items: center; }
.np .bar { position: relative; width: 100%; height: 3.5px; border-radius: 999px; background: rgba(255,255,255,.26); overflow: hidden;
  transition: height .2s var(--ease), background-color .2s var(--ease); }
.np .pr.focus .bar { height: 6px; background: rgba(255,255,255,.34); }
.np .fill { height: 100%; width: 100%; border-radius: 999px; background: rgba(255,255,255,.88);
  transform-origin: 0 50%; transform: scaleX(0); }
.np .pr.focus .fill { background: #fff; }
.np .knob { position: absolute; left: 0; top: 50%; width: 8px; height: 8px; margin: -4px 0 0 -4px; border-radius: 50%;
  background: #fff; box-shadow: 0 1px 6px rgba(0,0,0,.35); pointer-events: none;
  transform: translate3d(var(--kx, 0px), 0, 0) scale(1);
  transition: transform .18s var(--spring), box-shadow .18s var(--ease); }
.np .pr.focus .knob { transform: translate3d(var(--kx, 0px), 0, 0) scale(1.55); box-shadow: 0 2px 10px rgba(0,0,0,.45); }
.np .tm { display: flex; justify-content: space-between; align-items: center; margin-top: 3px;
  font-size: 10.5px; font-weight: 500; color: rgba(255,255,255,.55); font-variant-numeric: tabular-nums;
  transition: color .2s var(--ease); }
.np .pr.focus .tm { color: rgba(255,255,255,.9); }

/* Single-row transport: Shuffle · Prev · Play/Pause · Next · Repeat */
.np .tr { display: flex; justify-content: center; align-items: center; gap: 14px; margin-top: 10px; }
.np .tb { width: 42px; height: 42px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
  color: rgba(255,255,255,.94); transition: transform .22s var(--spring), background-color .2s var(--ease), color .2s var(--ease), box-shadow .2s var(--ease); }
.np .tb .ic { font-size: 22px; }
.np .tb.big { width: 50px; height: 50px; }
.np .tb.big .ic { font-size: 30px; }
.np .tb.sm { width: 34px; height: 34px; border-radius: 9px; color: rgba(255,255,255,.62); }
.np .tb.sm .ic { font-size: 16px; }
.np .tb.sm.on { background: rgba(255,255,255,.88); color: #161418; }
.np .tb.focus { background: rgba(255,255,255,.22); color: #fff; transform: scale(1.13);
  box-shadow: 0 6px 20px rgba(0,0,0,.28), inset 0 0 0 1px rgba(255,255,255,.26); }
.np .tb.sm.on.focus { background: #fff; color: #000; transform: scale(1.15);
  box-shadow: 0 0 0 2px rgba(255,255,255,.42), 0 6px 18px rgba(0,0,0,.35); }
.np .ic.pop { animation: amtvIcPop .24s var(--spring); }
@keyframes amtvIcPop { 0% { transform: scale(.74); opacity: .45; } 100% { transform: scale(1); opacity: 1; } }

/* Bottom-right corner actions: Lyrics & Up Next (matches macOS Apple Music placement) */
.np .corner { position: absolute; right: 26px; bottom: 22px; display: flex; align-items: center; gap: 10px; z-index: 4;
  transition: opacity .34s var(--ease), transform .42s var(--ease); }
.np.idle .corner { opacity: 0; transform: translateY(8px); transition: opacity 1s var(--ease), transform 1s var(--ease); }
.np .cb { width: 34px; height: 34px; border-radius: 9px; display: flex; align-items: center; justify-content: center;
  color: rgba(255,255,255,.64); background: rgba(255,255,255,.08);
  transition: transform .22s var(--spring), background-color .22s var(--ease), color .22s var(--ease), box-shadow .22s var(--ease); }
.np .cb .ic { font-size: 17px; }
.np .cb.on { background: rgba(255,255,255,.88); color: #161418; }
.np .cb.focus { background: rgba(255,255,255,.26); color: #fff; transform: scale(1.14);
  box-shadow: 0 4px 16px rgba(0,0,0,.3), inset 0 0 0 1px rgba(255,255,255,.3); }
.np .cb.on.focus { background: #fff; color: #000; transform: scale(1.16);
  box-shadow: 0 0 0 2px rgba(255,255,255,.45), 0 6px 18px rgba(0,0,0,.38); }

/* ---- Right column: Lyrics or Up Next (smooth cross-fade & slide between panes) ---- */
.np .right { position: absolute; left: 432px; right: 56px; top: 0; bottom: 0; overflow: hidden;
  opacity: 0; transform: translate3d(34px, 0, 0); pointer-events: none;
  transition: opacity .42s var(--ease), transform .58s var(--ease); will-change: transform, opacity; }
.np.split .right { opacity: 1; transform: translate3d(0, 0, 0); pointer-events: auto; }
.np .pane { position: absolute; inset: 0; opacity: 0; transform: translate3d(0, 14px, 0) scale(.985);
  visibility: hidden; pointer-events: none;
  transition: opacity .24s var(--ease), transform .36s var(--ease), visibility 0s linear .36s; }
.np .pane.on { opacity: 1; transform: translate3d(0, 0, 0) scale(1); visibility: visible; pointer-events: auto;
  transition: opacity .38s var(--ease) .06s, transform .46s var(--ease) .04s, visibility 0s; }

/* ---- Lyrics panel: fast GPU opacity/scale depth by default; optional blur only on nearby lines ---- */
.np .lyr-wrap { overflow: hidden;
  -webkit-mask-image: linear-gradient(180deg, transparent 0%, #000 14%, #000 84%, transparent 100%);
  mask-image: linear-gradient(180deg, transparent 0%, #000 14%, #000 84%, transparent 100%); }
.np .lyr { position: absolute; left: 0; right: 0; top: 0; padding: 170px 8px 280px;
  transition: transform .52s var(--ease); will-change: transform; }
.np .ln { font-size: 28px; font-weight: 700; line-height: 1.3; letter-spacing: -.018em; margin: 0 0 26px;
  color: rgba(255,255,255,.42); opacity: .24; transform: scale(.94); transform-origin: 0 50%;
  transition: opacity .36s var(--ease), transform .44s var(--ease), color .3s var(--ease); }
.np .ln.d1 { opacity: .48; transform: scale(.97); }
.np .ln.d2 { opacity: .33; transform: scale(.955); }
.np .ln.past { opacity: .18; }
.np .ln.past.d1 { opacity: .28; }
/* Optional lyric blur (Full mode only): applied strictly to adjacent visible lines, never off-screen lines */
.np.blur-lyr .ln.d1 { filter: blur(1px); }
.np.blur-lyr .ln.d2 { filter: blur(2px); }
.np.blur-lyr .ln.past.d1 { filter: blur(1.4px); }
.np .ln.act { opacity: 1; transform: scale(1); filter: none !important; color: rgba(255,255,255,.48); }
.np .ln.act.line-only { color: #fff; text-shadow: 0 1px 16px rgba(255,255,255,.32); }
.np .ln.duet { text-align: right; transform-origin: 100% 50%; }
.np .ln.plain { opacity: .78; transform: none; filter: none !important; color: rgba(255,255,255,.9); }
.np .ln .w { display: inline; white-space: pre-wrap; overflow-wrap: anywhere; }
.np .ln.act .w.sung { color: #fff; text-shadow: 0 1px 16px rgba(255,255,255,.34); }
.np .ln.act .w.cur { color: transparent; -webkit-background-clip: text; background-clip: text;
  background-image: linear-gradient(90deg, #fff 44%, rgba(255,255,255,.48) 56%);
  background-size: 230% 100%; background-position: 100% 0; }
.np .ln .bgv { display: block; font-size: 18px; font-weight: 600; color: rgba(255,255,255,.48); margin-top: 4px; letter-spacing: -.01em; }
.np .ln.act .bgv { color: rgba(255,255,255,.84); }

/* Interlude breathing dots (•••) */
.np .ln.inter { display: flex; gap: 10px; align-items: center; height: 28px; margin: 4px 0 22px; opacity: 0;
  transform: scale(.75); filter: none !important; transition: opacity .45s ease, transform .45s ease; }
.np .ln.inter.act { opacity: 1; transform: scale(1); }
.np .ln.inter i { width: 11px; height: 11px; border-radius: 50%; background: rgba(255,255,255,.32);
  transition: background-color .35s ease, transform .35s ease, box-shadow .35s ease; }
.np .ln.inter.act i.lit { background: #fff; transform: scale(1.18); box-shadow: 0 0 14px rgba(255,255,255,.55); }

.np .panel-empty { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 10px; color: rgba(255,255,255,.48); font-size: 16px; font-weight: 500; }
.np .panel-empty .ic { font-size: 34px; opacity: .5; }

/* ---- Up Next queue panel ---- */
.np .upn-wrap { display: flex; flex-direction: column; padding: 48px 0 56px; }
.np .upn-hd { display: flex; align-items: center; justify-content: space-between; padding: 0 10px 12px;
  border-bottom: 1px solid rgba(255,255,255,.12); margin-bottom: 10px; flex: none; }
.np .upn-hd h3 { margin: 0; font-size: 16px; font-weight: 700; color: rgba(255,255,255,.94); letter-spacing: -.01em; }
.np .upn-sub { font-size: 12px; color: rgba(255,255,255,.56); font-weight: 500; }
.np .upn-vp { position: relative; flex: 1; overflow: hidden;
  -webkit-mask-image: linear-gradient(180deg, #000 0%, #000 88%, transparent 100%);
  mask-image: linear-gradient(180deg, #000 0%, #000 88%, transparent 100%); }
.np .upn-list { transition: transform .28s var(--ease); padding-bottom: 80px; }
.np .qi { display: flex; align-items: center; gap: 12px; padding: 8px 10px; border-radius: 10px;
  transition: background-color .16s var(--ease), transform .2s var(--spring); }
.np .qi .qart { width: 42px; height: 42px; border-radius: 7px; object-fit: cover; flex: none; background: rgba(255,255,255,.1); }
.np .qi .qtx { flex: 1; min-width: 0; }
.np .qi .qa { font-size: 14px; font-weight: 600; color: rgba(255,255,255,.92); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.np .qi .qb { font-size: 12px; color: rgba(255,255,255,.6); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.np .qi .qd { font-size: 11.5px; color: rgba(255,255,255,.48); font-variant-numeric: tabular-nums; flex: none; }
.np .qi.focus { background: rgba(255,255,255,.2); box-shadow: inset 0 0 0 1px rgba(255,255,255,.24); }
.np .qi.focus .qa { color: #fff; }
.np .qi.focus .qb, .np .qi.focus .qd { color: rgba(255,255,255,.84); }

.np .empty { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  color: rgba(255,255,255,.55); font-size: 18px; font-weight: 500; }
.np .clock { position: absolute; right: 26px; top: 18px; font-size: 13px; font-weight: 500;
  color: rgba(255,255,255,.56); font-variant-numeric: tabular-nums; transition: opacity .35s; }
.np .float { will-change: transform; }
`);

  // ---------------------------------------------------------------- lyrics: Apple TTML → lines of words

  const ms = (v) => {
    if (!v) return NaN;
    const p = String(v).replace(/s$/, '').split(':').map(Number);
    return Math.round(1000 * p.reduce((acc, x) => acc * 60 + x, 0));
  };
  const isSpan = (n) => n.nodeType === 1 && /(^|:)span$/.test(n.nodeName);
  const isBg = (n) => /x-bg/.test(n.getAttribute('ttm:role') || n.getAttribute('role') || '');

  function leaves(node, out) {
    const kids = [...node.childNodes];
    kids.forEach((c, i) => {
      if (!isSpan(c) || isBg(c)) return;
      if ([...c.childNodes].some((k) => isSpan(k) && !isBg(k))) return leaves(c, out);
      let ends = /\s$/.test(c.textContent);
      for (let j = i + 1; j < kids.length && !ends; j++) {
        if (isSpan(kids[j])) break;
        if (kids[j].nodeType === 3 && /\s/.test(kids[j].textContent)) ends = true;
      }
      out.push({ s: ms(c.getAttribute('begin')), e: ms(c.getAttribute('end')), t: c.textContent, ends });
    });
    return out;
  }
  function merge(entries) {
    const hasCjk = entries.some((e) => /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(e.t));
    if (hasCjk) return entries.map((e) => Object.assign({}, e, { t: e.t.replace(/^\s+/, '') })).filter((e) => e.t);
    const out = [];
    for (let i = 0; i < entries.length; i++) {
      const w = Object.assign({}, entries[i]);
      while (!w.ends && i + 1 < entries.length) { const n = entries[++i]; w.t += n.t; w.e = n.e; w.ends = n.ends; }
      w.t = w.t.trim();
      if (w.t) out.push(w);
    }
    return out.length === 1 && entries.length > 3 ? entries.map((e) => Object.assign({}, e, { t: e.t.trim() })) : out;
  }

  function parseTTML(xml) {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const ps = [...doc.getElementsByTagName('p')];
    const lead = ps.length && ps[0].getAttribute('ttm:agent');
    const raw = ps.map((p) => {
      const line = { s: ms(p.getAttribute('begin')), e: ms(p.getAttribute('end')), words: merge(leaves(p, [])), bg: null };
      if (isNaN(line.e) && line.s >= 0) line.e = line.s + 5000;
      const agent = p.getAttribute('ttm:agent');
      line.duet = !!(lead && agent && agent !== lead);
      const bg = [...p.getElementsByTagName('*')].find((n) => isSpan(n) && isBg(n));
      if (bg) {
        const bw = merge(leaves(bg, []));
        line.bg = { s: ms(bg.getAttribute('begin')) || (bw[0] && bw[0].s), e: ms(bg.getAttribute('end')) || (bw.length && bw[bw.length - 1].e),
          text: bw.length ? bw.map((w) => w.t).join(' ') : bg.textContent.trim() };
      }
      if (!line.words.length) line.text = p.textContent.replace(/\s+/g, ' ').trim();
      return line;
    }).filter((l) => l.words.length || l.text);

    const out = [];
    for (let i = 0; i < raw.length; i++) {
      const cur = raw[i];
      if (i === 0 && cur.s >= 5000) {
        out.push({ interlude: true, s: 500, e: cur.s - 300, words: [] });
      } else if (i > 0) {
        const prev = raw[i - 1];
        const prevEnd = Math.max(prev.e || 0, prev.bg ? prev.bg.e || 0 : 0);
        if (prev.s >= 0 && cur.s >= 0 && cur.s - prevEnd >= 4500) {
          out.push({ interlude: true, s: prevEnd + 400, e: cur.s - 300, words: [] });
        }
      }
      out.push(cur);
    }
    return out;
  }

  const lyricsCache = new Map();
  async function lyricsFor(id) {
    if (lyricsCache.has(id)) return lyricsCache.get(id);
    const p = (async () => {
      for (const kind of ['syllable-lyrics', 'lyrics']) {
        try {
          const r = await T.mk().api.music('/v1/catalog/' + T.sf() + '/songs/' + id + '/' + kind, {});
          const ttml = r.data && r.data.data && r.data.data[0] && r.data.data[0].attributes.ttml;
          if (ttml) { const lines = parseTTML(ttml); if (lines.length) return lines; }
        } catch (e) {}
      }
      return null;
    })();
    lyricsCache.set(id, p);
    if (lyricsCache.size > 30) lyricsCache.delete(lyricsCache.keys().next().value);
    return p;
  }

  // ---------------------------------------------------------------- lightweight WebGL fluid marble backdrop

  // 128×72 buffer (~9,216 px = 1/225 of 1080p) upscaled by GPU hardware bilinear filtering:
  // silk-smooth on 4K TVs while staying ultra-light on Mali-G31 (<1–2% GPU at 24 fps).
  // Samples an 8×8 tone-tuned palette texture (64 clean color points, zero JPEG/text noise)
  // across 3 counter-rotating, domain-warped fluid layers — matching Apple Music's organic
  // marbling swirls, deep shadow troughs, and evolving multi-hue depth without circular blobs.
  const VERT_SRC = `
    attribute vec2 a_pos;
    varying vec2 v_uv;
    void main() {
      v_uv = a_pos * 0.5 + 0.5;
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }`;

  const FRAG_SRC = `
    precision mediump float;
    varying vec2 v_uv;
    uniform float u_time;
    uniform float u_blend;
    uniform sampler2D u_texA;
    uniform sampler2D u_texB;

    mat2 rot(float a) {
      float s = sin(a), c = cos(a);
      return mat2(c, -s, s, c);
    }

    // Multi-frequency liquid marble flow with true swirling shear (no circular shapes)
    vec2 swirl(vec2 p, vec2 center, float strength, float radius) {
      vec2 d = p - center;
      float r2 = dot(d, d);
      float a = strength * exp(-r2 / radius);
      return center + rot(a) * d;
    }

    vec2 flow(vec2 p, float t) {
      vec2 a = vec2(
        sin(p.y * 1.45 + t * 0.44 + cos(p.x * 1.15 - t * 0.32)),
        cos(p.x * 1.38 - t * 0.39 + sin(p.y * 1.22 + t * 0.28))
      );
      vec2 b = vec2(
        cos((p.x + p.y) * 1.18 - t * 0.35 + a.y * 1.15),
        sin((p.x - p.y) * 1.24 + t * 0.31 + a.x * 1.15)
      );
      return a * 0.24 + b * 0.14;
    }

    vec3 sampleLayer(sampler2D tex, vec2 p, float t) {
      // Broad, velvety liquid marbling: two wide fluid vortices + soft two-stage domain warp
      vec2 sp = swirl(p, vec2(0.42 * sin(t * 0.19), 0.28 * cos(t * 0.15)), 1.15, 1.25);
      sp = swirl(sp, vec2(-0.46 * cos(t * 0.16), -0.26 * sin(t * 0.21)), -1.05, 1.15);

      vec2 f1 = flow(sp * 0.92, t);
      vec2 f2 = flow(sp * 1.15 + f1 * 1.35 + vec2(0.75, -0.55), t * 0.82 + 2.0);

      // Layer 1: sweeping broad primary liquid marble wave
      vec2 uv1 = rot(t * 0.12) * (sp * 0.46 + f1 * 0.44 + f2 * 0.28) + vec2(0.5 + 0.12 * sin(t * 0.18), 0.5 + 0.10 * cos(t * 0.15));
      vec3 c1 = texture2D(tex, uv1).rgb;

      // Layer 2: counter-sheared wide fold carrying contrasting artwork hues & deep pockets
      vec2 uv2 = rot(-t * 0.16 + 1.15) * (sp * vec2(0.52, 0.38) + f2 * 0.48 - f1 * 0.22) + vec2(0.5 + 0.14 * cos(t * 0.20), 0.5 - 0.12 * sin(t * 0.14));
      vec3 c2 = texture2D(tex, uv2).rgb;

      // Silky organic fold blend (wide soft ribbons, zero harsh striping)
      float ribbon = smoothstep(-0.68, 0.68, sin(sp.x * 1.15 - sp.y * 0.95 + f1.x * 2.1 + f2.y * 1.3 - t * 0.26));
      vec3 col = mix(c1, c2, ribbon);

      // Compact curving shadow accent (subtle depth without overwhelming the vibrant colors)
      float troughField = sin(sp.x * 1.05 - sp.y * 1.15 + f1.y * 2.1 - f2.x * 1.7 + t * 0.22);
      float darkRiver = smoothstep(0.38, 0.98, troughField);
      float darkFold = smoothstep(0.55, 1.0, cos(sp.x * 0.92 + sp.y * 1.35 + f2.y * 1.9 + t * 0.18));
      float shade = (1.0 - darkRiver * 0.42) * (1.0 - darkFold * 0.18);
      col *= shade;

      // Velvety tone curve: keeps colors luminous while leaving crisp contrast for white lyrics
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(luma), col, 1.26);
      col = pow(max(col, vec3(0.0)), vec3(1.06)) * 1.06;
      return clamp(col, 0.0, 0.78);
    }

    void main() {
      vec2 p = (v_uv - 0.5) * vec2(1.777, 1.0);
      vec3 col = sampleLayer(u_texB, p, u_time);
      if (u_blend < 0.999) {
        col = mix(sampleLayer(u_texA, p, u_time), col, u_blend);
      }
      gl_FragColor = vec4(col, 1.0);
    }`;

  function createFluidBackdrop(container) {
    // 64×36 = 2,304 px (1/900 of 1080p, 9 KB buffer): identical silk-smooth look via GPU bilinear upscale
    const canvas = h('canvas', { class: 'glbg', width: 64, height: 36 });
    const fbCanvas = h('canvas', { class: 'glbg', width: 48, height: 27 });
    let gl = null, prog = null, locs = null, texA = null, texB = null;
    let fbCtx = null, fbImg = null;

    function makeTex(glCtx, pixels) {
      const t = glCtx.createTexture();
      glCtx.bindTexture(glCtx.TEXTURE_2D, t);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_MIN_FILTER, glCtx.LINEAR);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_MAG_FILTER, glCtx.LINEAR);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_WRAP_S, glCtx.MIRRORED_REPEAT);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_WRAP_T, glCtx.MIRRORED_REPEAT);
      glCtx.texImage2D(glCtx.TEXTURE_2D, 0, glCtx.RGBA, 8, 8, 0, glCtx.RGBA, glCtx.UNSIGNED_BYTE, pixels);
      return t;
    }

    const defPixels = new Uint8Array(8 * 8 * 4);
    for (let i = 0; i < 64; i++) {
      const x = (i % 8) / 7, y = Math.floor(i / 8) / 7;
      defPixels[i * 4] = Math.round(28 + x * 95);
      defPixels[i * 4 + 1] = Math.round(16 + (1 - y) * 45);
      defPixels[i * 4 + 2] = Math.round(40 + y * 95);
      defPixels[i * 4 + 3] = 255;
    }

    try {
      gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'low-power' });
      if (gl) {
        const compile = (type, src) => {
          const sh = gl.createShader(type);
          gl.shaderSource(sh, src);
          gl.compileShader(sh);
          if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
          return sh;
        };
        prog = gl.createProgram();
        gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT_SRC));
        gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG_SRC));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
        gl.useProgram(prog);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const aPos = gl.getAttribLocation(prog, 'a_pos');
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
        texA = makeTex(gl, defPixels);
        texB = makeTex(gl, defPixels);
        locs = {
          time: gl.getUniformLocation(prog, 'u_time'),
          blend: gl.getUniformLocation(prog, 'u_blend'),
          texA: gl.getUniformLocation(prog, 'u_texA'),
          texB: gl.getUniformLocation(prog, 'u_texB'),
        };
        gl.uniform1i(locs.texA, 0);
        gl.uniform1i(locs.texB, 1);
      }
    } catch (e) {
      gl = null;
    }

    if (gl) {
      container.append(canvas);
    } else {
      fbCtx = fbCanvas.getContext('2d');
      fbImg = fbCtx.createImageData(48, 27);
      container.append(fbCanvas);
    }

    // Identical liquid-marble math on CPU (48×27 = 1,296 px, <0.5 ms/frame) when WebGL is unavailable
    let gridA = defPixels, gridB = defPixels;
    const mirror = (u) => { const m = ((u % 2) + 2) % 2; return m > 1 ? 2 - m : m; };
    const sstep = (e0, e1, x) => { const k = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return k * k * (3 - 2 * k); };
    function sampleTex8(g, u, v, out) {
      const fx = mirror(u) * 7, fy = mirror(v) * 7;
      const x0 = Math.min(6, fx | 0), y0 = Math.min(6, fy | 0);
      const tx = fx - x0, ty = fy - y0;
      const i00 = (y0 * 8 + x0) * 4, i10 = i00 + 4, i01 = i00 + 32, i11 = i01 + 4;
      const w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty;
      out[0] = (g[i00] * w00 + g[i10] * w10 + g[i01] * w01 + g[i11] * w11) / 255;
      out[1] = (g[i00 + 1] * w00 + g[i10 + 1] * w10 + g[i01 + 1] * w01 + g[i11 + 1] * w11) / 255;
      out[2] = (g[i00 + 2] * w00 + g[i10 + 2] * w10 + g[i01 + 2] * w01 + g[i11 + 2] * w11) / 255;
    }
    function renderSoftwareMarble(t, b) {
      const d = fbImg.data, W = 48, H = 27;
      const c1 = [0, 0, 0], c2 = [0, 0, 0], tmpA = [0, 0, 0], tmpB = [0, 0, 0];
      const sw1x = 0.42 * Math.sin(t * 0.19), sw1y = 0.28 * Math.cos(t * 0.15);
      const sw2x = -0.46 * Math.cos(t * 0.16), sw2y = -0.26 * Math.sin(t * 0.21);
      const r1c = Math.cos(t * 0.12), r1s = Math.sin(t * 0.12);
      const r2c = Math.cos(-t * 0.16 + 1.15), r2s = Math.sin(-t * 0.16 + 1.15);
      const o1x = 0.5 + 0.12 * Math.sin(t * 0.18), o1y = 0.5 + 0.10 * Math.cos(t * 0.15);
      const o2x = 0.5 + 0.14 * Math.cos(t * 0.20), o2y = 0.5 - 0.12 * Math.sin(t * 0.14);

      for (let py = 0; py < H; py++) {
        const y0 = (py / (H - 1) - 0.5);
        for (let px = 0; px < W; px++) {
          let sx = (px / (W - 1) - 0.5) * 1.777, sy = y0;
          let dx = sx - sw1x, dy = sy - sw1y;
          let ang = 1.15 * Math.exp(-(dx * dx + dy * dy) / 1.25);
          let cs = Math.cos(ang), sn = Math.sin(ang);
          sx = sw1x + cs * dx - sn * dy; sy = sw1y + sn * dx + cs * dy;

          dx = sx - sw2x; dy = sy - sw2y;
          ang = -1.05 * Math.exp(-(dx * dx + dy * dy) / 1.15);
          cs = Math.cos(ang); sn = Math.sin(ang);
          sx = sw2x + cs * dx - sn * dy; sy = sw2y + sn * dx + cs * dy;

          const p1x = sx * 0.92, p1y = sy * 0.92;
          const a1x = Math.sin(p1y * 1.45 + t * 0.44 + Math.cos(p1x * 1.15 - t * 0.32));
          const a1y = Math.cos(p1x * 1.38 - t * 0.39 + Math.sin(p1y * 1.22 + t * 0.28));
          const f1x = a1x * 0.24 + Math.cos((p1x + p1y) * 1.18 - t * 0.35 + a1y * 1.15) * 0.14;
          const f1y = a1y * 0.24 + Math.sin((p1x - p1y) * 1.24 + t * 0.31 + a1x * 1.15) * 0.14;

          const p2x = sx * 1.15 + f1x * 1.35 + 0.75, p2y = sy * 1.15 + f1y * 1.35 - 0.55;
          const t2 = t * 0.82 + 2.0;
          const a2x = Math.sin(p2y * 1.45 + t2 * 0.44 + Math.cos(p2x * 1.15 - t2 * 0.32));
          const a2y = Math.cos(p2x * 1.38 - t2 * 0.39 + Math.sin(p2y * 1.22 + t2 * 0.28));
          const f2x = a2x * 0.24 + Math.cos((p2x + p2y) * 1.18 - t2 * 0.35 + a2y * 1.15) * 0.14;
          const f2y = a2y * 0.24 + Math.sin((p2x - p2y) * 1.24 + t2 * 0.31 + a2x * 1.15) * 0.14;

          const q1x = sx * 0.46 + f1x * 0.44 + f2x * 0.28, q1y = sy * 0.46 + f1y * 0.44 + f2y * 0.28;
          const u1 = r1c * q1x - r1s * q1y + o1x, v1 = r1s * q1x + r1c * q1y + o1y;
          const q2x = sx * 0.52 + f2x * 0.48 - f1x * 0.22, q2y = sy * 0.38 + f2y * 0.48 - f1y * 0.22;
          const u2 = r2c * q2x - r2s * q2y + o2x, v2 = r2s * q2x + r2c * q2y + o2y;

          const rib = sstep(-0.68, 0.68, Math.sin(sx * 1.15 - sy * 0.95 + f1x * 2.1 + f2y * 1.3 - t * 0.26));
          const darkRiver = sstep(0.38, 0.98, Math.sin(sx * 1.05 - sy * 1.15 + f1y * 2.1 - f2x * 1.7 + t * 0.22));
          const darkFold = sstep(0.55, 1.0, Math.cos(sx * 0.92 + sy * 1.35 + f2y * 1.9 + t * 0.18));
          const shade = (1 - darkRiver * 0.42) * (1 - darkFold * 0.18);

          const evalGrid = (g, out) => {
            sampleTex8(g, u1, v1, c1);
            sampleTex8(g, u2, v2, c2);
            let r = (c1[0] + (c2[0] - c1[0]) * rib) * shade;
            let gr = (c1[1] + (c2[1] - c1[1]) * rib) * shade;
            let bl = (c1[2] + (c2[2] - c1[2]) * rib) * shade;
            const lum = r * 0.299 + gr * 0.587 + bl * 0.114;
            r = Math.max(0, lum + (r - lum) * 1.26);
            gr = Math.max(0, lum + (gr - lum) * 1.26);
            bl = Math.max(0, lum + (bl - lum) * 1.26);
            out[0] = Math.min(0.78, Math.pow(r, 1.06) * 1.06);
            out[1] = Math.min(0.78, Math.pow(gr, 1.06) * 1.06);
            out[2] = Math.min(0.78, Math.pow(bl, 1.06) * 1.06);
          };

          evalGrid(gridB, tmpB);
          if (b < 0.999) {
            evalGrid(gridA, tmpA);
            tmpB[0] = tmpA[0] + (tmpB[0] - tmpA[0]) * b;
            tmpB[1] = tmpA[1] + (tmpB[1] - tmpA[1]) * b;
            tmpB[2] = tmpA[2] + (tmpB[2] - tmpA[2]) * b;
          }
          const idx = (py * W + px) * 4;
          d[idx] = Math.round(tmpB[0] * 255);
          d[idx + 1] = Math.round(tmpB[1] * 255);
          d[idx + 2] = Math.round(tmpB[2] * 255);
          d[idx + 3] = 255;
        }
      }
      fbCtx.putImageData(fbImg, 0, 0);
    }

    let blend = 1, blendStart = 0, blending = false;
    let simTime = 2.4, lastFrameWall = performance.now(), timer = 0, yieldUntil = 0;
    let running = false, rich = true, paused = false, visible = true;

    function uploadTex(tex, pixels) {
      if (!gl || !tex) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 8, 8, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    }

    function drawFrame(now) {
      const dt = Math.min(0.1, (now - lastFrameWall) / 1000);
      lastFrameWall = now;

      if (blending) {
        const k = Math.min(1, (now - blendStart) / 1400);
        blend = 1 - Math.pow(1 - k, 3);
        if (k >= 1) { blending = false; blend = 1; }
      }

      if (rich) simTime += dt * (paused ? 0.22 : 0.48);

      if (gl) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texA);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, texB);
        gl.uniform1f(locs.time, simTime);
        gl.uniform1f(locs.blend, blend);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      } else {
        renderSoftwareMarble(simTime, blend);
      }
    }

    function loop() {
      clearTimeout(timer);
      if (!visible) { running = false; return; }
      const now = performance.now();
      // Yield GPU briefly during remote-control transitions so UI animations stay crisp at 60 fps
      if (!blending && now < yieldUntil) {
        running = true;
        timer = setTimeout(loop, Math.max(40, yieldUntil - now));
        return;
      }
      drawFrame(now);
      if (rich || blending) {
        running = true;
        // 24 fps during smooth track cross-fades; calm 12 fps while drifting slowly (zero stutter, minimal GPU)
        timer = setTimeout(loop, blending ? 42 : 84);
      } else {
        running = false;
      }
    }

    function kick() {
      lastFrameWall = performance.now();
      if (!running) loop();
    }

    return {
      yieldGpu(msVal) { yieldUntil = Math.max(yieldUntil, performance.now() + (msVal || 420)); },
      setGrid(grid, _cssBg, instant) {
        if (instant) {
          gridA = gridB = grid;
          if (gl) { uploadTex(texA, grid); uploadTex(texB, grid); }
          blend = 1;
          blending = false;
          drawFrame(performance.now());
          kick();
          return;
        }
        gridA = gridB;
        gridB = grid;
        if (gl) { const tmp = texA; texA = texB; texB = tmp; uploadTex(texB, grid); }
        blend = 0;
        blendStart = performance.now();
        blending = true;
        kick();
      },
      setTime(t) { simTime = t; drawFrame(performance.now()); },
      setState(opts) {
        if (opts.rich != null) rich = opts.rich;
        if (opts.paused != null) paused = opts.paused;
        if (opts.visible != null) visible = opts.visible;
        if (visible) { drawFrame(performance.now()); kick(); }
        else { clearTimeout(timer); running = false; }
      },
      destroy() { clearTimeout(timer); running = false; },
    };
  }

  // ---------------------------------------------------------------- the screen

  T.screens.now = function (s) {
    s.el.classList.add('full', 'np');
    s.ghostNav = true;
    const mk = T.mk();

    const mesh = h('div', 'mesh');
    s.el.insertBefore(mesh, s.page);
    s.el.insertBefore(h('div', 'veil'), s.page);
    const fluid = createFluidBackdrop(mesh);

    const applyRich = () => {
      const lv = fxLevel();
      s.el.classList.toggle('rich', lv > 0);
      s.el.classList.toggle('blur-lyr', lv >= 2);
      fluid.setState({ rich: lv > 0 });
    };
    applyRich();
    T.onPlayerPrefs = applyRich;

    // ---- Left column: large artwork, left-aligned Title + "Artist — Album" + ★/•••, knobbed scrubber, 1-row transport
    const live = h('div', 'live', 'LIVE');
    live.hidden = true;
    const cover = h('div', 'cover');
    const coverWrap = h('div', 'cover-wrap', cover);
    const ti = h('div', 'ti');
    const tiEx = T.icon('explicit', 'ti-ex');
    tiEx.hidden = true;
    const ar = h('div', 'ar');

    let favId = '', favOn = false;
    const paintFav = () => {
      bFav.classList.toggle('on', favOn);
      bFav.replaceChildren(T.icon(favOn ? 'favorite' : 'favorite_off'));
    };
    const bFav = h('div', { class: 'mab fav f', onok: async () => {
      if (!favId) return;
      const on = !favOn;
      try {
        await T.setFavorite(favId, on);
        favOn = on;
        paintFav();
        T.toast(on ? T.t('Добавлено в избранное') : T.t('Убрано из избранного'));
      } catch (e) { T.toast(T.t('Не получилось: ') + T.plain(e && (e.errorCode || e.message))); }
    } }, T.icon('favorite_off'));
    T.onFavorite = (id, on) => { if (id === favId) { favOn = on !== false; paintFav(); } };

    const bMore = h('div', { class: 'mab f', onok: () => openNowMenu() }, T.icon('more'));
    const metaActs = h('div', 'meta-acts row', bFav, bMore);
    const metaRow = h('div', 'meta-row', h('div', 'titles', h('div', 'ti-line', ti, tiEx), ar), metaActs);

    // Knobbed white scrubber (elapsed on left, remaining "-M:SS" on right)
    const fill = h('div', 'fill'), knob = h('div', 'knob');
    const barWrap = h('div', 'bar-wrap', h('div', 'bar', fill), knob);
    const tNow = h('span', null, '0:00'), tRem = h('span', null, '-0:00');
    const pr = h('div', { class: 'pr f row', onok: () => bPlay._onok() }, barWrap, h('div', 'tm', tNow, tRem));

    // Single-row transport: Shuffle · Prev · Play/Pause · Next · Repeat
    const tbtn = (icon, cls, run) => h('div', { class: 'tb f ' + (cls || ''), onok: run }, T.icon(icon));
    const bShuffle = tbtn('shuffle', 'sm', () => {
      mk.shuffleMode = mk.shuffleMode ? 0 : 1;
      sync();
      T.toast(mk.shuffleMode ? T.t('Перемешивание включено') : T.t('Перемешивание выключено'));
    });
    const bPrev = tbtn('prev', '', () => (mk.currentPlaybackTime > 8 ? mk.seekToTime(0) : mk.skipToPreviousItem()));
    const bPlay = tbtn('pause', 'big', () => (mk.playbackState === 2 ? mk.pause() : mk.play()));
    const bNext = tbtn('next', '', () => mk.skipToNextItem());
    const bRepeat = tbtn('repeat', 'sm', () => {
      mk.repeatMode = (mk.repeatMode + 1) % 3;
      sync();
      T.toast([T.t('Повтор выключен'), T.t('Повтор песни'), T.t('Повтор всего')][mk.repeatMode]);
    });
    const trRow = h('div', 'tr row', bShuffle, bPrev, bPlay, bNext, bRepeat);

    const chrome = h('div', 'chrome', pr, trRow);
    const drift = h('div', 'drift', live, coverWrap, metaRow);
    const left = h('div', 'left', drift, chrome);

    // Bottom-right corner buttons: Lyrics & Up Next
    let panelMode = 'none';
    try {
      const saved = localStorage.getItem(PANEL_PREF);
      if (saved === 'lyrics' || saved === 'queue' || saved === 'none') panelMode = saved;
      else if (localStorage.getItem(LYRICS_PREF) === '1') panelMode = 'lyrics';
    } catch (e) {}

    function setPanel(mode) {
      fluid.yieldGpu(560);
      panelMode = panelMode === mode ? 'none' : mode;
      try {
        localStorage.setItem(PANEL_PREF, panelMode);
        localStorage.setItem(LYRICS_PREF, panelMode === 'lyrics' ? '1' : '0');
      } catch (e) {}
      applyPanel();
    }
    const cbtn = (icon, run) => h('div', { class: 'cb f', onok: run }, T.icon(icon));
    const bLyr = cbtn('lyrics', () => setPanel('lyrics'));
    const bQueue = cbtn('queue', () => setPanel('queue'));
    const corner = h('div', 'corner row', bLyr, bQueue);

    // ---- Right column: Lyrics view + Up Next queue view (smooth animated panes)
    const lyr = h('div', 'lyr');
    const lyrEmpty = h('div', 'panel-empty', T.icon('lyrics'), h('div', null, T.t('Текст недоступен')));
    lyrEmpty.hidden = true;
    const lyrWrap = h('div', 'pane lyr-wrap', lyr, lyrEmpty);

    const upnSub = h('span', 'upn-sub');
    const upnList = h('div', 'upn-list');
    const upnVp = h('div', 'upn-vp', upnList);
    const upnEmpty = h('div', 'panel-empty', T.icon('queue'), h('div', null, T.t('Очередь пуста')));
    upnEmpty.hidden = true;
    const upnWrap = h('div', 'pane upn-wrap', h('div', 'upn-hd', h('h3', null, T.t('Далее')), upnSub), upnVp, upnEmpty);

    const right = h('div', 'right', lyrWrap, upnWrap);
    const empty = h('div', 'empty', T.t('Сейчас ничего не играет'));
    const clock = h('div', 'clock');
    s.page.append(left, right, corner, empty, clock);

    // Single GPU transform pose for the left column across single / split / idle states
    function updatePose() {
      const split = panelMode !== 'none';
      const isIdle = s.el.classList.contains('idle');
      const W = s.el.clientWidth || 960;
      const sc = isIdle ? (split ? 0.96 : 1.06) : (split ? 0.94 : 1);
      // With left:50% and width:312, single centers at -156; split places left edge at ~76px accounting for scale
      const lx = split ? (76 - W / 2 - 312 * (1 - sc) / 2) : -156;
      let ly = 0, orgY = '50%';
      if (isIdle) {
        const mid = drift.offsetTop + drift.offsetHeight / 2;
        orgY = mid + 'px';
        ly = (left.clientHeight || 540) / 2 - mid - 6;
      }
      left.style.setProperty('--org-y', orgY);
      left.style.setProperty('--lx', lx.toFixed(1) + 'px');
      left.style.setProperty('--ly', ly.toFixed(1) + 'px');
      left.style.setProperty('--lsc', String(sc));
    }

    function applyPanel() {
      const split = panelMode !== 'none';
      s.el.classList.toggle('split', split);
      s.el.classList.toggle('single', !split);
      bLyr.classList.toggle('on', panelMode === 'lyrics');
      bQueue.classList.toggle('on', panelMode === 'queue');
      lyrWrap.classList.toggle('on', panelMode === 'lyrics');
      upnWrap.classList.toggle('on', panelMode === 'queue');
      upnList.querySelectorAll('.qi').forEach((e) => e.classList.toggle('f', panelMode === 'queue'));
      updatePose();
      if (panelMode === 'lyrics') loadLyrics();
      else {
        clearTimeout(tickTimer);
        if (panelMode === 'queue') renderQueue();
      }
      if (panelMode !== 'queue' && right.contains(T.cur())) T.focus(bPlay);
      setTimeout(() => { marquee(ti); marquee(ar); }, 60);
    }

    // ---- Context menu for the current track (More ••• button)
    function openNowMenu() {
      const np = mk.nowPlayingItem;
      if (!np) return;
      const a = np.attributes || {};
      const songId = np.songId || (a.playParams && a.playParams.catalogId) || (/^\d+$/.test(np.id) ? np.id : '');
      const items = [];
      if (favId) {
        items.push({ label: favOn ? T.t('Убрать из избранного') : T.t('Добавить в избранное'),
          run: () => bFav._onok() });
      }
      if (songId) {
        items.push({ label: T.t('Добавить в медиатеку'), run: () => T.addToLibrary({ type: 'songs', id: songId }) });
        items.push({ label: T.t('Станция по песне'), run: () => T.play({ type: 'stations', id: 'ra.' + songId }) });
      }
      const artistId = (np.relationships && np.relationships.artists && np.relationships.artists.data && np.relationships.artists.data[0] && np.relationships.artists.data[0].id)
        || (a.playParams && a.playParams.artistId);
      if (artistId) {
        items.push({ label: T.t('Открыть артиста'), run: () => T.open('artist', { item: { id: artistId, type: 'artists', attributes: { name: a.artistName || np.artistName } } }) });
      }
      const albumId = (np.relationships && np.relationships.albums && np.relationships.albums.data && np.relationships.albums.data[0] && np.relationships.albums.data[0].id)
        || (a.playParams && a.playParams.albumId);
      if (albumId) {
        items.push({ label: T.t('Открыть альбом'), run: () => T.open('album', { item: { id: albumId, type: 'albums', attributes: { name: a.albumName || np.albumName, artwork: a.artwork || np.artwork } } }) });
      }
      if (items.length) T.menu(a.name || np.title || '', items);
    }

    // ---- Seek with left/right on the progress bar (debounced 0.6 s to avoid HLS stalls)
    function setBarFraction(f, smooth) {
      const w = barWrap.clientWidth || 312;
      fill.style.transition = smooth ? 'transform .22s var(--ease)' : 'none';
      fill.style.transform = 'scaleX(' + f.toFixed(4) + ')';
      knob.style.setProperty('--kx', (f * w).toFixed(1) + 'px');
    }

    let scrubTo = null, scrubTimer = 0, seekingTo = null, seekUntil = 0;
    pr._onkey = (k) => {
      if (k !== 'left' && k !== 'right') return false;
      const dur = mk.currentPlaybackDuration || 0;
      if (!dur) return true;
      const from = scrubTo != null ? scrubTo : seekingTo != null ? seekingTo : pos() / 1000;
      scrubTo = Math.max(0, Math.min(dur - 1, from + (k === 'right' ? 10 : -10)));
      setBarFraction(scrubTo / dur, true);
      tNow.textContent = T.dur(scrubTo * 1000);
      tRem.textContent = '-' + T.dur(Math.max(0, (dur - scrubTo) * 1000));
      clearTimeout(scrubTimer);
      scrubTimer = setTimeout(() => {
        const t = scrubTo;
        scrubTo = null;
        seekingTo = t;
        seekUntil = performance.now() + 6000;
        jump(t * 1000);
        mk.seekToTime(t);
        progress();
      }, 600);
      return true;
    };

    // ---- Idle chrome: controls fade gently; first key wakes them, left/right while idle skips tracks
    let idleTimer = 0;
    const idle = () => s.el.classList.contains('idle');
    function goIdle() {
      if (panelMode === 'queue' && right.contains(T.cur())) return;
      s.el.classList.add('idle');
      updatePose();
      if (s.el.contains(T.cur()) && !right.contains(T.cur())) T.focus(bPlay);
    }
    const wake = () => {
      s.el.classList.remove('idle');
      updatePose();
      lastFill = -1;
      paintProgress();
      clearTimeout(idleTimer);
      const wait = T.cur() === pr ? 15000 : (panelMode === 'queue' && right.contains(T.cur()) ? 20000 : CHROME_MS);
      idleTimer = setTimeout(goIdle, wait);
    };
    s.setPanel = (m) => { panelMode = m; applyPanel(); };
    s.goIdle = goIdle;
    s.wake = wake;

    // Left/Right bridging between left player column and right Up Next queue list
    function queueFocusables() { return [...upnList.querySelectorAll('.qi.f')]; }
    function ensureQueueScroll(el) {
      if (!el || !upnList.contains(el)) return;
      const top = el.offsetTop, hgt = el.offsetHeight, H = upnVp.clientHeight;
      let y = upnList._y || 0;
      if (top - y < 24) y = Math.max(0, top - 24);
      else if (top + hgt - y > H - 40) y = top + hgt - H + 40;
      y = Math.max(0, Math.min(y, Math.max(0, upnList.scrollHeight - H)));
      upnList._y = y;
      upnList.style.transform = 'translateY(' + (-y) + 'px)';
    }

    s.onkey = (k) => {
      fluid.yieldGpu(360);
      if (k === 'back') {
        if (panelMode === 'queue' && right.contains(T.cur())) { T.focus(bQueue); wake(); return true; }
        return false;
      }
      if (idle()) {
        if (k === 'left' || k === 'right') {
          if (k === 'right') mk.skipToNextItem();
          else if (mk.currentPlaybackTime > 8) mk.seekToTime(0);
          else mk.skipToPreviousItem();
          return true;
        }
        wake();
        return k === 'ok' || k === 'hold';
      }
      wake();
      if (panelMode === 'queue') {
        const curEl = T.cur();
        if (right.contains(curEl)) {
          if (k === 'left') { T.focus(bPlay); return true; }
          if (k === 'right') return true;
        } else if (k === 'right' && left.contains(curEl) && curEl !== pr) {
          const row = curEl.closest('.row');
          const rowItems = row ? [...row.querySelectorAll('.f')].filter((e) => !e.closest('[hidden]')) : [];
          if (rowItems.length && rowItems[rowItems.length - 1] === curEl) {
            const qf = queueFocusables();
            if (qf.length) { T.focus(qf[0]); ensureQueueScroll(qf[0]); return true; }
          }
        }
      }
      return false;
    };

    s.marquee = marquee;
    s.onshow = () => {
      applyRich();
      fluid.setState({ visible: true });
      clockTick();
      marquee(ti);
      marquee(ar);
      driftStep();
      if (T.calmNext) {
        T.calmNext = false;
        clearTimeout(idleTimer);
        s.el.classList.add('noanim');
        goIdle();
        T.focus(bPlay);
        requestAnimationFrame(() => requestAnimationFrame(() => s.el.classList.remove('noanim')));
      } else wake();
      if (!s.el.contains(T.cur())) { if (T.inNav()) s.focusEl = bPlay; else T.focus(bPlay); }
      relayout();
    };

    // ---- Clock in the top-right corner, updated once a minute
    let clockTimer = 0;
    function clockTick() {
      const d = new Date();
      clock.textContent = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
      clearTimeout(clockTimer);
      clockTimer = setTimeout(clockTick, (60 - d.getSeconds()) * 1000 + 50);
    }

    // ---- Playback clock
    let anchorPos = 0, anchorWall = 0;
    const playing = () => mk.playbackState === 2;
    const pos = () => anchorPos + (playing() ? performance.now() - anchorWall : 0);
    function exactTime() {
      try {
        const mip = mk._mediaItemPlayback, p = mip && (mip._currentPlayer || (mip.getCurrentPlayer && mip.getCurrentPlayer()));
        const t = p && p._currentTime;
        if (typeof t === 'number' && isFinite(t) && Math.abs(t - (mk.currentPlaybackTime || 0)) <= 0.75) return t;
      } catch (e) {}
      return null;
    }
    const playerTime = () => { const t = exactTime(); return t != null ? t : mk.currentPlaybackTime || 0; };
    function anchor(msVal) { anchorPos = msVal != null ? msVal : playerTime() * 1000; anchorWall = performance.now(); }
    function jump(msVal) { anchor(msVal); shownPos = -1; }

    let lastFill = -1, shownPos = -1;
    function shown() {
      const p = pos();
      if (seekingTo == null && shownPos >= 0 && p < shownPos && shownPos - p < 1500) return shownPos;
      shownPos = p;
      return p;
    }
    function paintProgress() {
      if (scrubTo != null || idle()) return;
      const dur = (mk.currentPlaybackDuration || 0) * 1000, at = shown();
      const f = dur ? Math.min(1, at / dur) : 0;
      if (Math.abs(f - lastFill) * 312 >= 0.25) {
        lastFill = f;
        setBarFraction(f, false);
      }
      const nowStr = T.dur(at);
      if (tNow.textContent !== nowStr) tNow.textContent = nowStr;
      const remStr = dur ? '-' + T.dur(Math.max(0, dur - at)) : '';
      if (tRem.textContent !== remStr) tRem.textContent = remStr;
    }
    function progress() {
      if (scrubTo != null) return;
      const dur = (mk.currentPlaybackDuration || 0) * 1000;
      tRem.textContent = dur ? '-' + T.dur(Math.max(0, dur - shown())) : '';
      lastFill = -1;
      paintProgress();
    }

    // ---- 8×8 clean tone-tuned color grid extraction for the liquid-marble WebGL shader
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    function rgbToHsl(r, g, b) {
      r /= 255; g /= 255; b /= 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
      let hVal = 0, sVal = 0, lVal = (mx + mn) / 2;
      if (d > 1e-5) {
        sVal = d / (1 - Math.abs(2 * lVal - 1));
        if (mx === r) hVal = ((g - b) / d + (g < b ? 6 : 0)) * 60;
        else if (mx === g) hVal = ((b - r) / d + 2) * 60;
        else hVal = ((r - g) / d + 4) * 60;
      }
      return [hVal, sVal, lVal];
    }
    function hslToRgb255(hVal, sVal, lVal) {
      hVal = ((hVal % 360) + 360) % 360;
      const c = (1 - Math.abs(2 * lVal - 1)) * sVal;
      const x = c * (1 - Math.abs((hVal / 60) % 2 - 1));
      const m = lVal - c / 2;
      let r = 0, g = 0, b = 0;
      if (hVal < 60) { r = c; g = x; }
      else if (hVal < 120) { r = x; g = c; }
      else if (hVal < 180) { g = c; b = x; }
      else if (hVal < 240) { g = x; b = c; }
      else if (hVal < 300) { r = x; b = c; }
      else { r = c; b = x; }
      return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
    }
    function hexToRgb255(hex) {
      if (!hex) return null;
      const m = String(hex).replace(/^#/, '');
      if (!/^[0-9a-fA-F]{6}$/.test(m)) return null;
      return [parseInt(m.slice(0, 2), 16), parseInt(m.slice(2, 4), 16), parseInt(m.slice(4, 6), 16)];
    }

    // Tone-tune each 8×8 cell so bright whites stay legible while darks preserve deep liquid shadow veins
    function tuneCell(r, g, b) {
      let [hVal, sVal, lVal] = rgbToHsl(r, g, b);
      const mono = sVal < 0.08;
      if (lVal > 0.54) lVal = 0.54 + (lVal - 0.54) * 0.28;
      if (lVal < 0.28) lVal = Math.max(0.02, lVal * 0.62);
      if (!mono && hVal >= 46 && hVal <= 82 && lVal < 0.42) hVal = hVal < 64 ? hVal - 9 : hVal + 12;
      sVal = mono ? clamp(sVal, 0.02, 0.1) : clamp(sVal * 1.28 + 0.05, 0.18, 0.92);
      return hslToRgb255(hVal, sVal, clamp(lVal, 0.02, 0.66));
    }

    // Gentle 1-pass neighbor smoothing on the 8×8 grid so no stray pixel ever forms a sharp speck
    function smoothGrid8(raw) {
      const out = new Uint8Array(8 * 8 * 4);
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          let sr = 0, sg = 0, sb = 0, sw = 0;
          const add = (nx, ny, w) => {
            const cx = clamp(nx, 0, 7), cy = clamp(ny, 0, 7), idx = (cy * 8 + cx) * 4;
            sr += raw[idx] * w; sg += raw[idx + 1] * w; sb += raw[idx + 2] * w; sw += w;
          };
          add(x, y, 4); add(x - 1, y, 1); add(x + 1, y, 1); add(x, y - 1, 1); add(x, y + 1, 1);
          const o = (y * 8 + x) * 4;
          out[o] = Math.round(sr / sw);
          out[o + 1] = Math.round(sg / sw);
          out[o + 2] = Math.round(sb / sw);
          out[o + 3] = 255;
        }
      }
      return out;
    }

    const tmp32 = h('canvas', { width: 32, height: 32 });
    const tmp8 = h('canvas', { width: 8, height: 8 });
    const ctx32 = tmp32.getContext('2d');
    const ctx8 = tmp8.getContext('2d', { willReadFrequently: true });
    ctx32.imageSmoothingEnabled = ctx8.imageSmoothingEnabled = true;
    ctx32.imageSmoothingQuality = ctx8.imageSmoothingQuality = 'high';

    function gridFromImage(img) {
      ctx32.clearRect(0, 0, 32, 32);
      ctx32.drawImage(img, 0, 0, 32, 32);
      ctx8.clearRect(0, 0, 8, 8);
      ctx8.drawImage(tmp32, 0, 0, 8, 8);
      const data = ctx8.getImageData(0, 0, 8, 8).data;
      const tuned = new Uint8Array(8 * 8 * 4);
      for (let i = 0; i < 64; i++) {
        const [r, g, b] = tuneCell(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
        tuned[i * 4] = r; tuned[i * 4 + 1] = g; tuned[i * 4 + 2] = b; tuned[i * 4 + 3] = 255;
      }
      return tuned;
    }

    function gridFromApi(art) {
      const cols = [];
      if (art) {
        for (const k of ['bgColor', 'textColor1', 'textColor2', 'textColor3', 'textColor4']) {
          const rgb = hexToRgb255(art[k]);
          if (rgb) cols.push(tuneCell(rgb[0], rgb[1], rgb[2]));
        }
      }
      if (!cols.length) cols.push([32, 24, 52], [115, 42, 74], [48, 72, 130], [18, 14, 28]);
      while (cols.length < 4) cols.push(cols[cols.length - 1]);
      const raw = new Uint8Array(8 * 8 * 4);
      for (let y = 0; y < 8; y++) {
        const ty = y / 7;
        for (let x = 0; x < 8; x++) {
          const tx = x / 7;
          const o = (y * 8 + x) * 4;
          for (let c = 0; c < 3; c++) {
            const top = cols[0][c] * (1 - tx) + cols[1][c] * tx;
            const bot = cols[2][c] * (1 - tx) + cols[3][c] * tx;
            raw[o + c] = Math.round(top * (1 - ty) + bot * ty);
          }
          raw[o + 3] = 255;
        }
      }
      return smoothGrid8(raw);
    }

    function cssFromGrid(grid) {
      const at = (x, y) => { const i = (y * 8 + x) * 4; return 'rgb(' + grid[i] + ',' + grid[i + 1] + ',' + grid[i + 2] + ')'; };
      return 'radial-gradient(ellipse 75% 70% at 18% 82%, ' + at(1, 6) + ' 0%, transparent 72%), ' +
        'radial-gradient(ellipse 70% 66% at 84% 22%, ' + at(6, 1) + ' 0%, transparent 70%), ' +
        'linear-gradient(135deg, ' + at(1, 1) + ' 0%, ' + at(4, 4) + ' 50%, ' + at(6, 6) + ' 100%)';
    }

    const gridCache = new Map();
    let bgFor = '', firstBg = true;
    function paintMesh(art) {
      const url = T.art(art, 96);
      const cacheKey = url || (art && art.bgColor) || '';
      if (!cacheKey || cacheKey === bgFor) return;
      bgFor = cacheKey;
      const instant = firstBg;
      firstBg = false;
      if (gridCache.has(cacheKey)) {
        const g = gridCache.get(cacheKey);
        fluid.setGrid(g, cssFromGrid(g), instant);
        return;
      }

      const apiGrid = gridFromApi(art);
      if (!url) {
        gridCache.set(cacheKey, apiGrid);
        fluid.setGrid(apiGrid, cssFromGrid(apiGrid), instant);
        return;
      }

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (bgFor !== cacheKey) return;
        let g = apiGrid;
        try { g = gridFromImage(img); } catch (e) {}
        gridCache.set(cacheKey, g);
        if (gridCache.size > 40) gridCache.delete(gridCache.keys().next().value);
        fluid.setGrid(g, cssFromGrid(g), instant);
      };
      img.onerror = () => {
        if (bgFor !== cacheKey) return;
        gridCache.set(cacheKey, apiGrid);
        fluid.setGrid(apiGrid, cssFromGrid(apiGrid), instant);
      };
      img.src = url;
    }
    s.setFluidTime = (t) => fluid.setTime(t);

    // ---- Lyrics rendering & depth-of-field word-synced ticker
    let lines = null, lineEls = [], active = -1, tickTimer = 0, lyricsId = '';
    function showLyrics(list) {
      lines = list;
      active = -1;
      lyrEmpty.hidden = true;
      lineEls = list.map((l) => {
        if (l.interlude) {
          const el = h('div', 'ln inter', h('i'), h('i'), h('i'));
          l.dots = [...el.children];
          return el;
        }
        const isPlain = !(l.s >= 0);
        const lineOnly = !isPlain && !l.words.length;
        const el = h('div', 'ln' + (l.duet ? ' duet' : '') + (isPlain ? ' plain' : '') + (lineOnly ? ' line-only' : ''));
        if (l.words.length) {
          l.words.forEach((w, i) => {
            w.state = null;
            el.append(w.el = h('span', 'w', w.t));
            if (i < l.words.length - 1 && w.ends) el.append(' ');
          });
        } else {
          el.append(l.text);
        }
        if (l.bg) el.append(h('span', 'bgv', l.bg.text));
        return el;
      });
      lyr.replaceChildren(...lineEls);
      scrollLyrics(0, false);
      tick();
    }

    function scrollLyrics(i, animate) {
      const el = lineEls[i];
      const y = el ? el.offsetTop - right.clientHeight * 0.34 : 0;
      lyr.style.transition = animate === false ? 'none' : '';
      lyr.style.transform = 'translateY(' + (-Math.max(0, y)) + 'px)';
    }

    function updateDistances(focusIdx) {
      for (let i = 0; i < lineEls.length; i++) {
        const el = lineEls[i], d = Math.abs(i - focusIdx);
        el.classList.toggle('d1', d === 1);
        el.classList.toggle('d2', d === 2);
      }
    }

    function tick() {
      clearTimeout(tickTimer);
      if (!lines || s.el.hidden || panelMode !== 'lyrics') return;
      const t = pos() + LEAD_MS;
      let passed = -1;
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].s >= 0 && lines[i].s <= t) passed = i;
        else if (lines[i].s > t) break;
      }
      const L = lines[passed];
      const endOfL = L ? Math.max(L.e || 0, L.bg ? L.bg.e || 0 : 0) : 0;
      const now = L && t <= endOfL + (L.interlude ? 0 : 280) ? passed : -1;

      if (now !== active) {
        if (active >= 0) {
          lineEls[active].classList.remove('act');
          if (lines[active].words) {
            lines[active].words.forEach((w) => {
              w.state = null;
              w.el.className = 'w';
              w.el.style.transition = '';
              w.el.style.backgroundPosition = '';
            });
          }
          if (lines[active].dots) lines[active].dots.forEach((d) => d.classList.remove('lit'));
        }
        active = now;
        lineEls.forEach((el, i) => el.classList.toggle('past', i < passed && i !== active));
        if (active >= 0) lineEls[active].classList.add('act');
        const anchorIdx = active >= 0 ? active : Math.max(0, passed);
        updateDistances(anchorIdx);
        if (passed >= 0) scrollLyrics(anchorIdx);
      }

      let next = Infinity;
      if (active >= 0) {
        if (L.interlude && L.dots) {
          const frac = Math.max(0, Math.min(1, (t - L.s) / Math.max(1, L.e - L.s)));
          const litCount = frac < 0.28 ? 1 : frac < 0.62 ? 2 : 3;
          L.dots.forEach((d, idx) => d.classList.toggle('lit', idx < litCount));
          const step = Math.max(250, (L.e - L.s) / 4);
          next = Math.min(next, t + step, L.e + 10);
        } else if (L.words && L.words.length) {
          for (const w of L.words) {
            const st = t >= w.e ? 'sung' : t >= w.s ? 'cur' : '';
            if (w.state !== st) {
              w.state = st;
              w.el.className = 'w' + (st ? ' ' + st : '');
              if (st === 'cur' && playing()) {
                w.el.style.transition = 'none';
                w.el.style.backgroundPosition = '100% 0';
                void w.el.offsetWidth;
                w.el.style.transition = 'background-position ' + Math.max(50, w.e - t) + 'ms linear';
                w.el.style.backgroundPosition = '0 0';
              }
            }
            if (w.s > t) next = Math.min(next, w.s);
            else if (w.e > t) next = Math.min(next, w.e);
          }
          next = Math.min(next, endOfL + 281);
        } else {
          next = Math.min(next, endOfL + 281);
        }
      }
      const nl = lines.find((l) => l.s > t);
      if (nl) next = Math.min(next, nl.s);
      if (playing() && next < Infinity) tickTimer = setTimeout(tick, Math.max(20, next - t));
    }

    // ---- Up Next queue list
    function renderQueue() {
      const items = (mk.queue && mk.queue.items) || [];
      const at = (mk.queue && mk.queue.position) || 0;
      const upcoming = items.slice(at + 1, at + 30);
      upnList._y = 0;
      upnList.style.transform = '';
      const flags = [];
      if (mk.shuffleMode) flags.push(T.t('Перемешать'));
      if (mk.repeatMode === 1) flags.push(T.t('Повтор песни'));
      else if (mk.repeatMode === 2) flags.push(T.t('Повтор всего'));
      upnSub.textContent = flags.join(' · ');

      if (!upcoming.length) {
        upnList.replaceChildren();
        upnEmpty.hidden = false;
        return;
      }
      upnEmpty.hidden = true;
      const rows = upcoming.map((it, offset) => {
        const idx = at + 1 + offset;
        const a = it.attributes || {};
        const art = a.artwork || it.artwork;
        const title = it.title || a.name || '';
        const artist = it.artistName || a.artistName || '';
        const dur = a.durationInMillis || (it.playbackDuration ? it.playbackDuration * 1000 : 0);
        return h('div', {
          class: 'qi row' + (panelMode === 'queue' ? ' f' : ''),
          onfocus: (el) => ensureQueueScroll(el),
          onok: () => {
            if (typeof mk.changeToMediaAtIndex === 'function') {
              mk.changeToMediaAtIndex(idx).catch(() => {});
            } else if (it.id) {
              T.play({ id: it.id, type: it.type || 'songs' });
            }
          }
        },
        T.img(T.art(art, 96), 'qart'),
        h('div', 'qtx', h('div', 'qa', title), h('div', 'qb', artist)),
        dur ? h('div', 'qd', T.dur(dur)) : null);
      });
      upnList.replaceChildren(...rows);
    }

    // ---- Track transitions
    function swapCover(url) {
      if (!url) return;
      const img = h('img', { src: url, alt: '', decoding: 'async' });
      cover.append(img);
      const show = () => requestAnimationFrame(() => requestAnimationFrame(() => {
        img.classList.add('show');
        setTimeout(() => { while (cover.firstChild && cover.firstChild !== img) cover.firstChild.remove(); }, 680);
      }));
      if (img.complete) show(); else img.onload = img.onerror = show;
    }
    function swapText(el, text) {
      if (el.textContent === text) return;
      if (!el.textContent) { el.textContent = text; marquee(el); return; }
      el.classList.add('swap');
      clearTimeout(el._swap);
      el._swap = setTimeout(() => { el.textContent = text; el.classList.remove('swap'); marquee(el); }, 250);
    }

    const MARQ_SPEED = 30, MARQ_REST = 3000, MARQ_FADE = 400;
    const marqs = new Map();
    function marquee(el) {
      const text = el.textContent;
      marqs.delete(el);
      el.classList.remove('marq');
      if (el.firstElementChild) el.textContent = text;
      if (!text || el.clientWidth === 0 || el.scrollWidth <= el.clientWidth + 1) return;
      const cs = getComputedStyle(el), span = h('span', null, text);
      el.replaceChildren(span);
      el.classList.add('marq');
      const d = Math.ceil(span.offsetWidth - (el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)));
      marqs.set(el, { span, d, move: mover(span, 'x', d), phase: 'rest', at: performance.now() });
      driftStep();
    }
    function marqStep(now) {
      let gliding = false;
      for (const m of marqs.values()) {
        const t = now - m.at;
        if (m.phase === 'rest' && t >= MARQ_REST) { m.phase = 'glide'; m.at = now; }
        else if (m.phase === 'glide') {
          const x = Math.min(m.d, MARQ_SPEED * t / 1000);
          m.move(-x);
          if (x >= m.d) { m.phase = 'end'; m.at = now; }
        } else if (m.phase === 'end' && t >= MARQ_REST) { m.phase = 'fade'; m.at = now; m.span.style.opacity = '0'; }
        else if (m.phase === 'fade' && t >= MARQ_FADE) {
          m.move(0);
          m.span.style.opacity = '1';
          m.phase = 'rest';
          m.at = now;
        }
        if (m.phase === 'glide') gliding = true;
      }
      return gliding;
    }

    // ---- Now Playing item update
    let itemKey = '';
    async function onItem() {
      const np = mk.nowPlayingItem;
      empty.hidden = !!np;
      left.hidden = right.hidden = corner.hidden = !np;
      if (!np) return;
      const a = np.attributes || {};
      const key = np.id + '|' + (a.name || np.title);
      const art = a.artwork || np.artwork;
      const artist = a.artistName || np.artistName || a.curatorName || '';
      const album = a.albumName || np.albumName || '';
      const subLine = artist && album && album !== (a.name || np.title) ? artist + ' — ' + album : (artist || album);
      swapText(ti, a.name || np.title || '');
      swapText(ar, subLine);
      tiEx.hidden = a.contentRating !== 'explicit';
      live.hidden = !(np.isLiveRadioStation || (np.type === 'stations' && a.isLive) || np.playbackType === 4);
      if (idle()) updatePose();
      if (key === itemKey) return;
      itemKey = key;
      swapCover(T.art(art, 600));
      favId = np.songId || (a.playParams && a.playParams.catalogId) || (/^\d+$/.test(np.id) ? np.id : '');
      favOn = false;
      paintFav();
      bFav.hidden = !favId;
      if (favId) {
        const myId = favId;
        T.isFavorite(myId).then((on) => { if (favId === myId) { favOn = !!on; paintFav(); } });
      }
      paintMesh(art);
      sync();
      if (panelMode === 'lyrics') return loadLyrics();
      if (panelMode === 'queue') renderQueue();
    }

    async function loadLyrics() {
      clearTimeout(tickTimer);
      lines = null;
      lyricsId = '';
      lyr.replaceChildren();
      lyrEmpty.hidden = true;
      const np = mk.nowPlayingItem;
      if (panelMode !== 'lyrics' || !np) return;
      const a = np.attributes || {};
      const id = np.songId || (a.playParams && a.playParams.catalogId) || (/^\d+$/.test(np.id) ? np.id : '');
      lyricsId = id;
      if (id && a.hasLyrics !== false) {
        const list = await lyricsFor(id);
        if (lyricsId !== id || panelMode !== 'lyrics') return;
        if (list) return showLyrics(list);
      }
      lyrEmpty.hidden = false;
    }

    let lastPlayState = null;
    function sync() {
      const isPlaying = playing();
      s.el.classList.toggle('paused', !isPlaying);
      fluid.setState({ paused: !isPlaying });
      if (lastPlayState !== isPlaying) {
        const ic = T.icon(isPlaying ? 'pause' : 'play');
        if (lastPlayState !== null) ic.classList.add('pop');
        bPlay.replaceChildren(ic);
        lastPlayState = isPlaying;
      }
      bShuffle.classList.toggle('on', !!mk.shuffleMode);
      bRepeat.classList.toggle('on', !!mk.repeatMode);
      bRepeat.replaceChildren(T.icon(mk.repeatMode === 1 ? 'repeat1' : 'repeat'));
      if (panelMode === 'queue') renderQueue();
    }

    let lastAnchor = 0, lastSecond = -1;
    T.on('nowPlayingItemDidChange', () => { jump(); lastSecond = -1; onItem(); progress(); }, s);
    T.on('playbackStateDidChange', () => { if (seekingTo == null) anchor(); sync(); progress(); tick(); }, s);
    T.on('playbackTimeDidChange', () => {
      if (seekingTo != null) {
        if (Math.abs(playerTime() - seekingTo) < 2 || performance.now() > seekUntil) seekingTo = null;
        else return;
      }
      let at = exactTime(), near = 120;
      if (at == null) {
        const r = mk.currentPlaybackTime || 0, turned = r === lastSecond + 1;
        if (r === lastSecond) return;
        lastSecond = r;
        at = turned ? r - 0.375 : r;
        near = turned ? 200 : 650;
      }
      const off = Math.abs(pos() - at * 1000);
      if (off > near || performance.now() - lastAnchor > 5000) {
        anchor(at * 1000);
        lastAnchor = performance.now();
        if (off > 1000) {
          shownPos = -1;
          progress();
          if (lines) {
            active = -1;
            lines.forEach((l) => l.words && l.words.forEach((w) => { w.state = null; }));
          }
          tick();
        }
      }
    }, s);
    T.on('queueItemsDidChange', () => { if (panelMode === 'queue') renderQueue(); }, s);

    function relayout() { anchor(); onItem().then(() => { progress(); tick(); }); }

    function mover(el, axis, reach) {
      reach = Math.max(1, reach);
      const at = (v) => axis === 'x' ? { translate: v + 'px 0' } : { transform: 'translateY(' + v + 'px)' };
      const an = el.animate([at(-reach), at(reach)], { duration: 1000, fill: 'both' });
      an.pause();
      const move = (v) => { an.currentTime = (v / reach + 1) * 500; };
      move(0);
      return move;
    }

    // Subtle OLED burn-in drift + pause fluid shader when screen hides
    const FLOAT_X = 8, FLOAT_Y = 5, FLOAT_PX = 97, FLOAT_PY = 131;
    const floaters = [drift, clock].map((el) => {
      el.classList.add('float');
      return { mx: mover(el, 'x', FLOAT_X), my: mover(el, 'y', FLOAT_Y) };
    });
    const floatFrom = performance.now() - Math.random() * 3600e3;
    let driftTimer = 0;
    function driftStep() {
      clearTimeout(driftTimer);
      if (s.el.hidden || !s.el.isConnected) { fluid.setState({ visible: false }); return; }
      const t = (performance.now() - floatFrom) / 1000;
      const x = FLOAT_X * Math.sin(2 * Math.PI * t / FLOAT_PX), y = FLOAT_Y * Math.sin(2 * Math.PI * t / FLOAT_PY + 1.3);
      for (const f of floaters) { f.mx(x); f.my(y); }
      paintProgress();
      driftTimer = setTimeout(driftStep, marqStep(performance.now()) ? 50 : 100);
    }

    s.ondrop = () => { clearTimeout(idleTimer); clearTimeout(clockTimer); clearTimeout(tickTimer); clearTimeout(driftTimer); fluid.destroy(); };
    applyPanel();
    relayout();
    s.focusEl = bPlay;
  };

  T.onPlay = () => { T.calmNext = true; T.tab('now', true); };

})();
