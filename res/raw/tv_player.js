// Now Playing: Apple Music full-screen experience (macOS / iPadOS style) adapted for TV remotes.
// Centered cover + left-aligned metadata + white glass progress & transport; slides smoothly into a
// two-column layout when Lyrics or Up Next is opened. Rich mode adds an animated color mesh backdrop
// and depth-of-field lyric blur; Lightweight mode (in Settings) keeps GPU cost minimal for older boxes.
(function () {
  'use strict';
  const T = window.__tv;
  if (!T) return;
  const h = T.h;
  const LEAD_MS = 200;                                        // lyrics a touch early read as in sync
  const CHROME_MS = 7000;

  const PANEL_PREF = 'amtv.playerPanel';                      // 'none' | 'lyrics' | 'queue'
  const LYRICS_PREF = 'amtv.lyrics';                          // legacy preference migration
  const RICH_PREF = 'amtv.richPlayer';                        // '1' (default) | '0'

  const isRich = () => { try { return localStorage.getItem(RICH_PREF) !== '0'; } catch (e) { return true; } };

  T.css(`
.np { background: #0a0a0d; overflow: hidden; }

/* ---- Apple-style palette-driven fluid mesh gradient (full-bleed asymmetric overlapping waves) ---- */
.np .mesh { position: absolute; inset: 0; overflow: hidden; background: #0e0e14; }
.np .slot { position: absolute; inset: 0; opacity: 0; transition: opacity 1.4s ease;
  background: linear-gradient(125deg, var(--bg0, #1f1638) 0%, var(--bg1, #2b1838) 50%, var(--bg2, #181a30) 100%); }
.np .slot.on { opacity: 1; }
.np .slot .blob { position: absolute; will-change: transform; pointer-events: none; }
/* Asymmetric full-bleed overlapping waves (Apple MeshGradient style: vibrant to the edges, no dark dead corners) */
.np .slot .blob.b1 { width: 130%; height: 135%; left: -24%; top: -32%;
  background: radial-gradient(ellipse 56% 52% at 44% 48%,
    var(--c1a) 0%, var(--c1b) 26%, var(--c1c) 54%, var(--c1d) 78%, rgba(0,0,0,0) 100%);
  transform: rotate(-18deg); }
.np .slot .blob.b2 { width: 132%; height: 132%; right: -28%; top: -26%;
  background: radial-gradient(ellipse 54% 50% at 56% 46%,
    var(--c2a) 0%, var(--c2b) 26%, var(--c2c) 54%, var(--c2d) 78%, rgba(0,0,0,0) 100%);
  transform: rotate(24deg); }
.np .slot .blob.b3 { width: 128%; height: 128%; left: -28%; bottom: -34%;
  background: radial-gradient(ellipse 56% 50% at 42% 54%,
    var(--c3a) 0%, var(--c3b) 26%, var(--c3c) 54%, var(--c3d) 78%, rgba(0,0,0,0) 100%);
  transform: rotate(14deg); }
.np .slot .blob.b4 { width: 126%; height: 126%; right: -24%; bottom: -34%;
  background: radial-gradient(ellipse 52% 48% at 54% 56%,
    var(--c4a) 0%, var(--c4b) 26%, var(--c4c) 54%, var(--c4d) 78%, rgba(0,0,0,0) 100%);
  transform: rotate(-14deg); }
.np.rich .slot.on .blob.b1 { animation: amtvBlob1 26s ease-in-out infinite alternate; }
.np.rich .slot.on .blob.b2 { animation: amtvBlob2 31s ease-in-out infinite alternate; }
.np.rich .slot.on .blob.b3 { animation: amtvBlob3 36s ease-in-out infinite alternate; }
.np.rich .slot.on .blob.b4 { animation: amtvBlob4 24s ease-in-out infinite alternate; }
.np.paused .slot .blob, .np:not(.rich) .slot .blob { animation-play-state: paused !important; }
@keyframes amtvBlob1 {
  0%   { transform: translate3d(0, 0, 0) rotate(-18deg) scale(1); }
  50%  { transform: translate3d(12%, 8%, 0) rotate(-8deg) scale(1.08); }
  100% { transform: translate3d(4%, -5%, 0) rotate(-22deg) scale(1.03); }
}
@keyframes amtvBlob2 {
  0%   { transform: translate3d(0, 0, 0) rotate(24deg) scale(1.04); }
  50%  { transform: translate3d(-12%, 10%, 0) rotate(14deg) scale(.97); }
  100% { transform: translate3d(-5%, -6%, 0) rotate(28deg) scale(1.08); }
}
@keyframes amtvBlob3 {
  0%   { transform: translate3d(0, 0, 0) rotate(14deg) scale(1.02); }
  50%  { transform: translate3d(11%, -10%, 0) rotate(4deg) scale(1.1); }
  100% { transform: translate3d(-4%, -4%, 0) rotate(18deg) scale(.98); }
}
@keyframes amtvBlob4 {
  0%   { transform: translate3d(0, 0, 0) rotate(-14deg) scale(1); }
  50%  { transform: translate3d(-10%, -9%, 0) rotate(-4deg) scale(1.09); }
  100% { transform: translate3d(5%, -3%, 0) rotate(-18deg) scale(1.02); }
}
.np .veil { position: absolute; inset: 0; pointer-events: none;
  background: radial-gradient(ellipse at 50% 45%, rgba(0,0,0,.04) 0%, rgba(0,0,0,.14) 70%, rgba(0,0,0,.26) 100%); }
.np.split .veil {
  background: linear-gradient(90deg, rgba(0,0,0,.08) 0%, rgba(0,0,0,.12) 45%, rgba(0,0,0,.2) 100%),
              radial-gradient(ellipse at 32% 45%, rgba(0,0,0,.02) 0%, rgba(0,0,0,.22) 100%); }

/* ---- Page & two-column animated stage (100% GPU transform, zero reflow) ---- */
.np .page { position: absolute; inset: 0; padding: 0; transition: none; }
.np .left { position: absolute; top: 0; bottom: 0; left: 50%; width: 280px;
  display: flex; flex-direction: column; justify-content: center; align-items: stretch;
  transform-origin: 50% var(--org-y, 50%);
  transform: translate3d(var(--lx, -140px), var(--ly, 0px), 0) scale(var(--lsc, 1));
  transition: transform .58s var(--ease); will-change: transform; }
.np.noanim .left, .np.noanim .right, .np.noanim .pane, .np.noanim .chrome, .np.noanim .meta-acts, .np.noanim .cover { transition: none !important; }

/* ---- Artwork: scales down softly when paused, just like native Apple Music ---- */
.np .drift { width: 100%; display: flex; flex-direction: column; align-items: stretch; }
.np .cover-wrap { position: relative; width: 100%; display: flex; justify-content: center; }
.np .cover { position: relative; width: 280px; height: 280px; border-radius: 14px; overflow: hidden;
  background: rgba(255,255,255,.08);
  box-shadow: 0 24px 56px rgba(0,0,0,.46), 0 0 0 1px rgba(255,255,255,.12);
  transform: scale(1); transform-origin: 50% 50%;
  transition: transform .52s var(--spring), box-shadow .5s var(--ease); }
.np.paused .cover { transform: scale(.86); box-shadow: 0 10px 26px rgba(0,0,0,.32), 0 0 0 1px rgba(255,255,255,.08); }
.np .cover img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover;
  opacity: 0; transform: scale(.94); transition: opacity .56s var(--ease), transform .62s var(--ease); }
.np .cover img.show { opacity: 1; transform: scale(1); }

/* ---- Left-aligned metadata row with Star & More actions on the right ---- */
.np .meta-row { display: flex; align-items: center; gap: 8px; margin-top: 15px; min-height: 40px; }
.np .titles { flex: 1; min-width: 0; text-align: left; }
.np .ti-line { display: flex; align-items: center; gap: 5px; min-width: 0; }
.np .ti { flex: 0 1 auto; min-width: 0; font-size: 17px; font-weight: 700; line-height: 1.24; letter-spacing: -.018em;
  color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  text-shadow: 0 1px 10px rgba(0,0,0,.3); transition: opacity .28s var(--ease), transform .34s var(--ease); }
.np .ti-ex { flex: none; font-size: 12px; color: rgba(255,255,255,.62); }
.np .ar { margin-top: 2px; font-size: 13.5px; font-weight: 500; line-height: 1.25; letter-spacing: -.005em;
  color: rgba(255,255,255,.68); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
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
.np .mab { width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
  background: rgba(255,255,255,.12); color: rgba(255,255,255,.86);
  transition: transform .22s var(--spring), background-color .2s var(--ease), color .2s var(--ease), box-shadow .2s var(--ease); }
.np .mab .ic { font-size: 14px; }
.np .mab.fav.on { background: rgba(255,255,255,.22); color: #fff; }
.np .mab.focus { background: rgba(255,255,255,.92); color: #111; transform: scale(1.14);
  box-shadow: 0 4px 14px rgba(0,0,0,.35); }

/* ---- Controls chrome (white glass progress bar, transport, bottom utilities) ---- */
.np .chrome { width: 100%; transition: opacity .34s var(--ease), transform .42s var(--ease); }
.np.idle .chrome { opacity: 0; transform: translateY(10px); transition: opacity 1s var(--ease), transform 1s var(--ease); }
.np.idle .focus { background: transparent !important; box-shadow: none !important; }

.np .pr { margin-top: 10px; padding: 5px 0 2px; }
.np .bar { position: relative; height: 5px; border-radius: 999px; background: rgba(255,255,255,.22); overflow: hidden;
  transition: height .22s var(--ease), background-color .2s var(--ease), box-shadow .2s var(--ease); }
.np .pr.focus .bar { height: 9px; background: rgba(255,255,255,.32); box-shadow: 0 0 0 1px rgba(255,255,255,.22), 0 4px 14px rgba(0,0,0,.28); }
.np .fill { height: 100%; width: 100%; border-radius: 999px; background: rgba(255,255,255,.86);
  transform-origin: 0 50%; transform: scaleX(0); }
.np .pr.focus .fill { background: #fff; }
.np .tm { display: flex; justify-content: space-between; align-items: center; margin-top: 6px;
  font-size: 11px; font-weight: 500; color: rgba(255,255,255,.56); font-variant-numeric: tabular-nums; letter-spacing: .01em;
  transition: color .2s var(--ease); }
.np .pr.focus .tm { color: rgba(255,255,255,.88); }

/* Transport row (Prev / Play-Pause / Next) */
.np .tr { display: flex; justify-content: center; align-items: center; gap: 24px; margin-top: 6px; }
.np .tb { width: 44px; height: 44px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
  color: rgba(255,255,255,.94); transition: transform .22s var(--spring), background-color .2s var(--ease), color .2s var(--ease), box-shadow .2s var(--ease); }
.np .tb .ic { font-size: 24px; }
.np .tb.big { width: 52px; height: 52px; }
.np .tb.big .ic { font-size: 32px; }
.np .tb.focus { background: rgba(255,255,255,.22); color: #fff; transform: scale(1.12);
  box-shadow: 0 6px 20px rgba(0,0,0,.28), inset 0 0 0 1px rgba(255,255,255,.26); }
.np .ic.pop { animation: amtvIcPop .24s var(--spring); }
@keyframes amtvIcPop { 0% { transform: scale(.74); opacity: .45; } 100% { transform: scale(1); opacity: 1; } }

/* Bottom utility row (Shuffle / Lyrics / Up Next / Repeat) — Apple Music white pill toggles */
.np .util { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 6px; padding: 0 12px; }
.np .ub { width: 36px; height: 32px; border-radius: 9px; display: flex; align-items: center; justify-content: center;
  color: rgba(255,255,255,.56); transition: transform .22s var(--spring), background-color .22s var(--ease), color .22s var(--ease), box-shadow .22s var(--ease); }
.np .ub .ic { font-size: 17px; }
.np .ub.on { background: rgba(255,255,255,.86); color: #141418; }
.np .ub.focus { background: rgba(255,255,255,.24); color: #fff; transform: scale(1.12);
  box-shadow: 0 4px 16px rgba(0,0,0,.28), inset 0 0 0 1px rgba(255,255,255,.28); }
.np .ub.on.focus { background: #fff; color: #000; transform: scale(1.14);
  box-shadow: 0 0 0 2px rgba(255,255,255,.42), 0 6px 18px rgba(0,0,0,.35); }

/* ---- Right column: Lyrics or Up Next (smooth cross-fade & slide between panes) ---- */
.np .right { position: absolute; left: 382px; right: 52px; top: 0; bottom: 0; overflow: hidden;
  opacity: 0; transform: translate3d(34px, 0, 0); pointer-events: none;
  transition: opacity .42s var(--ease), transform .58s var(--ease); will-change: transform, opacity; }
.np.split .right { opacity: 1; transform: translate3d(0, 0, 0); pointer-events: auto; }
.np .pane { position: absolute; inset: 0; opacity: 0; transform: translate3d(0, 14px, 0) scale(.985);
  visibility: hidden; pointer-events: none;
  transition: opacity .24s var(--ease), transform .36s var(--ease), visibility 0s linear .36s; }
.np .pane.on { opacity: 1; transform: translate3d(0, 0, 0) scale(1); visibility: visible; pointer-events: auto;
  transition: opacity .38s var(--ease) .06s, transform .46s var(--ease) .04s, visibility 0s; }

/* ---- Lyrics panel: Apple Music depth blur, fade mask, word-by-word glow, interlude dots ---- */
.np .lyr-wrap { overflow: hidden;
  -webkit-mask-image: linear-gradient(180deg, transparent 0%, #000 14%, #000 82%, transparent 100%);
  mask-image: linear-gradient(180deg, transparent 0%, #000 14%, #000 82%, transparent 100%); }
.np .lyr { position: absolute; left: 0; right: 0; top: 0; padding: 156px 8px 280px;
  transition: transform .55s var(--ease); will-change: transform; }
.np .ln { font-size: 28px; font-weight: 700; line-height: 1.26; letter-spacing: -.022em; margin: 0 0 24px;
  color: rgba(255,255,255,.48); opacity: .44; transform: scale(.93); transform-origin: 0 50%;
  transition: opacity .42s ease, transform .5s cubic-bezier(.22, 1, .36, 1), color .35s ease, filter .45s ease; }
.np.rich .ln { filter: blur(1.6px); }
.np.rich .ln.d1 { filter: blur(.6px); opacity: .62; }
.np.rich .ln.d2 { filter: blur(1.2px); opacity: .46; }
.np .ln.past { opacity: .24; }
.np.rich .ln.past { filter: blur(2px); }
.np.rich .ln.past.d1 { opacity: .36; filter: blur(.9px); }
.np .ln.act { opacity: 1; transform: scale(1); filter: none !important; color: rgba(255,255,255,.46); }
.np .ln.act.line-only { color: #fff; text-shadow: 0 0 24px rgba(255,255,255,.35); }
.np .ln.duet { text-align: right; transform-origin: 100% 50%; }
.np .ln.plain { opacity: .72; transform: none; filter: none !important; color: rgba(255,255,255,.88); }
.np .ln .w { display: inline; white-space: pre; transition: text-shadow .25s ease; }
.np .ln.act .w.sung { color: #fff; text-shadow: 0 1px 20px rgba(255,255,255,.4), 0 2px 10px rgba(0,0,0,.18); }
.np .ln.act .w.cur { color: transparent; -webkit-background-clip: text; background-clip: text;
  background-image: linear-gradient(90deg, #fff 44%, rgba(255,255,255,.46) 56%);
  background-size: 230% 100%; background-position: 100% 0;
  filter: drop-shadow(0 0 12px rgba(255,255,255,.32)); }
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
.np .upn-wrap { position: absolute; inset: 0; display: flex; flex-direction: column; padding: 38px 0 24px; }
.np .upn-hd { display: flex; align-items: center; justify-content: space-between; padding: 0 10px 12px;
  border-bottom: 1px solid rgba(255,255,255,.1); margin-bottom: 10px; flex: none; }
.np .upn-hd h3 { margin: 0; font-size: 16px; font-weight: 700; color: rgba(255,255,255,.94); letter-spacing: -.01em; }
.np .upn-sub { font-size: 12px; color: rgba(255,255,255,.52); font-weight: 500; }
.np .upn-vp { position: relative; flex: 1; overflow: hidden;
  -webkit-mask-image: linear-gradient(180deg, #000 0%, #000 88%, transparent 100%);
  mask-image: linear-gradient(180deg, #000 0%, #000 88%, transparent 100%); }
.np .upn-list { transition: transform .28s cubic-bezier(.22, 1, .36, 1); padding-bottom: 80px; }
.np .qi { display: flex; align-items: center; gap: 12px; padding: 8px 10px; border-radius: 10px;
  transition: background-color .15s ease, transform .15s ease; }
.np .qi .qart { width: 42px; height: 42px; border-radius: 7px; object-fit: cover; flex: none; background: rgba(255,255,255,.1); }
.np .qi .qtx { flex: 1; min-width: 0; }
.np .qi .qa { font-size: 14px; font-weight: 600; color: rgba(255,255,255,.92); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.np .qi .qb { font-size: 12px; color: rgba(255,255,255,.58); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.np .qi .qd { font-size: 11.5px; color: rgba(255,255,255,.46); font-variant-numeric: tabular-nums; flex: none; }
.np .qi.focus { background: rgba(255,255,255,.2); box-shadow: inset 0 0 0 1px rgba(255,255,255,.24); }
.np .qi.focus .qa { color: #fff; }
.np .qi.focus .qb, .np .qi.focus .qd { color: rgba(255,255,255,.82); }

.np .empty { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  color: rgba(255,255,255,.55); font-size: 18px; font-weight: 500; }
.np .clock { position: absolute; right: 26px; top: 18px; font-size: 13px; font-weight: 500;
  color: rgba(255,255,255,.58); font-variant-numeric: tabular-nums; transition: opacity .35s; }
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

  // Leaf timed spans, each knowing whether a word break follows. Syllables of one word are adjacent
  // spans with no whitespace between them ("fa","vo","rite"): merged back into words.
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

    // Insert Apple Music style interlude dots (•••) before long intros or instrumental gaps (>= 4.5 s).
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
        } catch (e) { /* 404 when a song has none */ }
      }
      return null;
    })();
    lyricsCache.set(id, p);
    if (lyricsCache.size > 30) lyricsCache.delete(lyricsCache.keys().next().value);
    return p;
  }

  // ---------------------------------------------------------------- the screen

  T.screens.now = function (s) {
    s.el.classList.add('full', 'np');
    s.ghostNav = true;
    const mk = T.mk();

    const applyRich = () => s.el.classList.toggle('rich', isRich());
    applyRich();
    T.onPlayerPrefs = applyRich;

    // ---- Dynamic mesh backdrop: two cross-fading slots driven by extracted palette colors
    function makeSlot() {
      const el = h('div', 'slot',
        h('div', 'blob b1'), h('div', 'blob b2'), h('div', 'blob b3'), h('div', 'blob b4'));
      return { el };
    }
    const slotA = makeSlot(), slotB = makeSlot();
    const mesh = h('div', 'mesh', slotA.el, slotB.el);
    s.el.insertBefore(mesh, s.page);
    s.el.insertBefore(h('div', 'veil'), s.page);

    // ---- Left column: artwork, left-aligned metadata + star/more, progress bar, transport, utilities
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

    // Progress bar (elapsed on left, remaining "-M:SS" on right)
    const fill = h('div', 'fill'), tNow = h('span', null, '0:00'), tRem = h('span', null, '-0:00');
    const pr = h('div', { class: 'pr f row', onok: () => bPlay._onok() }, h('div', 'bar', fill), h('div', 'tm', tNow, tRem));

    // Main transport: Prev / Play-Pause / Next
    const tbtn = (icon, cls, run) => h('div', { class: 'tb f ' + (cls || ''), onok: run }, T.icon(icon));
    const bPrev = tbtn('prev', '', () => (mk.currentPlaybackTime > 8 ? mk.seekToTime(0) : mk.skipToPreviousItem()));
    const bPlay = tbtn('pause', 'big', () => (mk.playbackState === 2 ? mk.pause() : mk.play()));
    const bNext = tbtn('next', '', () => mk.skipToNextItem());
    const trRow = h('div', 'tr row', bPrev, bPlay, bNext);

    // Bottom utility bar: Shuffle / Lyrics / Up Next / Repeat
    const ubtn = (icon, run) => h('div', { class: 'ub f', onok: run }, T.icon(icon));
    const bShuffle = ubtn('shuffle', () => {
      mk.shuffleMode = mk.shuffleMode ? 0 : 1;
      sync();
      T.toast(mk.shuffleMode ? T.t('Перемешивание включено') : T.t('Перемешивание выключено'));
    });

    let panelMode = 'none';
    try {
      const saved = localStorage.getItem(PANEL_PREF);
      if (saved === 'lyrics' || saved === 'queue' || saved === 'none') panelMode = saved;
      else if (localStorage.getItem(LYRICS_PREF) === '1') panelMode = 'lyrics';
    } catch (e) {}

    function setPanel(mode) {
      panelMode = panelMode === mode ? 'none' : mode;
      try {
        localStorage.setItem(PANEL_PREF, panelMode);
        localStorage.setItem(LYRICS_PREF, panelMode === 'lyrics' ? '1' : '0');
      } catch (e) {}
      applyPanel();
    }
    const bLyr = ubtn('lyrics', () => setPanel('lyrics'));
    const bQueue = ubtn('queue', () => setPanel('queue'));
    const bRepeat = ubtn('repeat', () => {
      mk.repeatMode = (mk.repeatMode + 1) % 3;
      sync();
      T.toast([T.t('Повтор выключен'), T.t('Повтор песни'), T.t('Повтор всего')][mk.repeatMode]);
    });
    const utilRow = h('div', 'util row', bShuffle, bLyr, bQueue, bRepeat);

    const chrome = h('div', 'chrome', pr, trRow, utilRow);
    const drift = h('div', 'drift', live, coverWrap, metaRow);
    const left = h('div', 'left', drift, chrome);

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
    s.page.append(left, right, empty, clock);

    // Single GPU transform pose for the left column across single / split / idle states
    function updatePose() {
      const split = panelMode !== 'none';
      const isIdle = s.el.classList.contains('idle');
      const W = s.el.clientWidth || 960;
      const sc = isIdle ? (split ? 0.97 : 1.08) : (split ? 0.943 : 1);
      // With left:50% and width:280, single centers at -140; split places left edge at 62px accounting for scale
      const lx = split ? (62 - W / 2 - 280 * (1 - sc) / 2) : -140;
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
      // Keep queue items unfocusable while hidden so D-pad never wanders into a faded-out pane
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
    let scrubTo = null, scrubTimer = 0, seekingTo = null, seekUntil = 0;
    pr._onkey = (k) => {
      if (k !== 'left' && k !== 'right') return false;
      const dur = mk.currentPlaybackDuration || 0;
      if (!dur) return true;
      const from = scrubTo != null ? scrubTo : seekingTo != null ? seekingTo : pos() / 1000;
      scrubTo = Math.max(0, Math.min(dur - 1, from + (k === 'right' ? 10 : -10)));
      fill.style.transition = 'transform .22s ease-out';
      fill.style.transform = 'scaleX(' + (scrubTo / dur) + ')';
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
    const center = () => updatePose();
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
      // Navigate seamlessly into/out of Up Next queue list with Right / Left
      if (panelMode === 'queue') {
        const curEl = T.cur();
        if (right.contains(curEl)) {
          if (k === 'left') { T.focus(bQueue); return true; }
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

    // ---- Playback clock: anchored to the exact underlying player time, interpolated smoothly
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
      if (Math.abs(f - lastFill) * 280 >= 0.25) {
        lastFill = f;
        fill.style.transform = 'scaleX(' + f.toFixed(4) + ')';
      }
      const nowStr = T.dur(at);
      if (tNow.textContent !== nowStr) tNow.textContent = nowStr;
      const remStr = dur ? '-' + T.dur(Math.max(0, dur - at)) : '';
      if (tRem.textContent !== remStr) tRem.textContent = remStr;
    }
    function progress() {
      if (scrubTo != null) return;
      const dur = (mk.currentPlaybackDuration || 0) * 1000;
      fill.style.transition = 'none';
      tRem.textContent = dur ? '-' + T.dur(Math.max(0, dur - shown())) : '';
      lastFill = -1;
      paintProgress();
    }

    // ---- Characteristic color extraction → curated multi-layer CSS mesh gradient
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
    function hslToRgb(hVal, sVal, lVal) {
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
    function hexToHsl(hex) {
      if (!hex) return null;
      const m = String(hex).replace(/^#/, '');
      if (!/^[0-9a-fA-F]{6}$/.test(m)) return null;
      return rgbToHsl(parseInt(m.slice(0, 2), 16), parseInt(m.slice(2, 4), 16), parseInt(m.slice(4, 6), 16));
    }
    const hueDist = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
    const rgbaStr = (rgb, a) => 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + a + ')';

    // Tune raw extracted HSL into Apple Music's rich, clean ambient range (avoid muddy olive/brown)
    function tuneBlob(hsl, lLo, lHi, sLo, sHi) {
      let [hVal, sVal, lVal] = hsl;
      const mono = sVal < 0.08;
      // Darkened yellow/yellow-green (42°–82°) turns muddy olive on dark backgrounds: warm slightly & keep luminous
      if (!mono && hVal >= 42 && hVal <= 82) {
        hVal = hVal < 62 ? hVal - 10 : hVal + 14;
        lLo = Math.max(lLo, 0.36);
      }
      const s = mono ? clamp(sVal, 0.04, 0.14) : clamp(sVal * 1.18 + 0.08, sLo, sHi);
      const l = clamp(lVal * 0.6 + 0.18, lLo, lHi);
      return hslToRgb(hVal, s, l);
    }

    // Assign the 4 extracted colors to the 4 mesh corners (TL, TR, BL, BR) matching where they live in the cover
    const CORNERS = [[0.18, 0.18], [0.82, 0.18], [0.18, 0.82], [0.82, 0.82]];
    const PERMS = [
      [0,1,2,3],[0,1,3,2],[0,2,1,3],[0,2,3,1],[0,3,1,2],[0,3,2,1],
      [1,0,2,3],[1,0,3,2],[1,2,0,3],[1,2,3,0],[1,3,0,2],[1,3,2,0],
      [2,0,1,3],[2,0,3,1],[2,1,0,3],[2,1,3,0],[2,3,0,1],[2,3,1,0],
      [3,0,1,2],[3,0,2,1],[3,1,0,2],[3,1,2,0],[3,2,0,1],[3,2,1,0],
    ];
    function alignToCorners(four) {
      let best = PERMS[0], bestCost = Infinity;
      for (const p of PERMS) {
        let cost = 0;
        for (let i = 0; i < 4; i++) {
          const c = four[p[i]];
          if (c.cx == null) continue;
          const dx = c.cx - CORNERS[i][0], dy = c.cy - CORNERS[i][1];
          cost += dx * dx + dy * dy;
        }
        if (cost < bestCost) { bestCost = cost; best = p; }
      }
      return best.map((idx) => four[idx]);
    }

    function paletteFromColors(candidates) {
      // Pick up to 3 genuinely distinct, prominent colors from the artwork; synthesize cohesive 4th glow
      const picked = [];
      for (const c of candidates) {
        if (picked.length >= 3) break;
        if (picked.every((p) => hueDist(p.h, c.h) >= 24)) picked.push(c);
      }
      if (!picked.length) picked.push({ h: 225, s: 0.16, l: 0.28 });
      const p0 = picked[0];
      const midHue = (a, b) => (a + (((b - a + 540) % 360) - 180) / 2 + 360) % 360;
      const mono = p0.s < 0.08;

      if (picked.length < 2) {
        picked.push({ h: (p0.h + 26) % 360, s: mono ? p0.s : clamp(p0.s * 1.05, 0.28, 0.85), l: clamp(p0.l + 0.07, 0.24, 0.54) });
      }
      if (picked.length < 3) {
        picked.push({ h: (p0.h - 24 + 360) % 360, s: mono ? p0.s : clamp(p0.s * 0.9, 0.24, 0.78), l: clamp(p0.l - 0.08, 0.18, 0.42) });
      }
      // 4th color: distinct 4th cover color if strong, else luminous bridge between p0 & p1
      let p3 = candidates.find((c) => picked.every((p) => hueDist(p.h, c.h) >= 24));
      if (!p3) {
        p3 = {
          h: midHue(picked[0].h, picked[1].h),
          s: mono ? p0.s : clamp((picked[0].s + picked[1].s) * 0.55, 0.45, 0.88),
          l: clamp((picked[0].l + picked[1].l) * 0.5 + 0.08, 0.34, 0.54),
        };
      }

      const ordered = alignToCorners([picked[0], picked[1], picked[2], p3]);
      const baseH = p0.h, baseS = mono ? 0.08 : clamp(p0.s * 0.78, 0.28, 0.65);
      return {
        bg0: hslToRgb(ordered[0].h, baseS, 0.20),
        bg1: hslToRgb(midHue(ordered[0].h, ordered[3].h), mono ? 0.07 : clamp(baseS * 0.92, 0.22, 0.62), 0.22),
        bg2: hslToRgb(ordered[3].h, mono ? 0.06 : clamp(baseS * 0.85, 0.20, 0.58), 0.17),
        blobs: ordered.map((c) => tuneBlob([c.h, c.s, c.l], 0.35, 0.53, 0.54, 0.90)),
      };
    }

    function paletteFromApi(art) {
      const list = [];
      if (art) {
        for (const [k, w] of [['bgColor', 1.2], ['textColor1', 1.0], ['textColor2', 0.95], ['textColor3', 0.85], ['textColor4', 0.8]]) {
          const hsl = hexToHsl(art[k]);
          if (hsl) list.push({ h: hsl[0], s: hsl[1], l: hsl[2], score: w * (0.3 + hsl[1] * 1.4) });
        }
      }
      list.sort((a, b) => b.score - a.score);
      return paletteFromColors(list);
    }

    const sampleCanvas = h('canvas', { width: 32, height: 32 });
    const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
    function extractFromImage(img) {
      sampleCtx.clearRect(0, 0, 32, 32);
      sampleCtx.drawImage(img, 0, 0, 32, 32);
      const data = sampleCtx.getImageData(0, 0, 32, 32).data;
      // 18 hue bins (20 deg each) + spatial centroid so each extracted hue radiates from its side of the cover
      const BINS = 18;
      const bins = Array.from({ length: BINS }, () => ({ w: 0, sinH: 0, cosH: 0, s: 0, l: 0, cx: 0, cy: 0, n: 0 }));
      let neutralN = 0, neutralL = 0;

      for (let py = 0; py < 32; py++) {
        for (let px = 0; px < 32; px++) {
          const i = (py * 32 + px) * 4;
          const [hVal, sVal, lVal] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
          if (sVal < 0.12) {
            neutralN++;
            neutralL += lVal;
            continue;
          }
          const lFactor = lVal < 0.06 || lVal > 0.94 ? 0.12 : 1 - Math.abs(lVal - 0.5) * 0.95;
          const weight = (0.2 + sVal * 1.8) * Math.max(0.1, lFactor);
          const bi = Math.floor(((hVal % 360) + 360) % 360 / (360 / BINS)) % BINS;
          const b = bins[bi];
          const rad = hVal * Math.PI / 180;
          b.w += weight;
          b.sinH += Math.sin(rad) * weight;
          b.cosH += Math.cos(rad) * weight;
          b.s += sVal * weight;
          b.l += lVal * weight;
          b.cx += (px / 31) * weight;
          b.cy += (py / 31) * weight;
          b.n++;
        }
      }

      const candidates = [];
      for (const b of bins) {
        if (b.n < 6 || b.w <= 0) continue;
        const avgH = ((Math.atan2(b.sinH, b.cosH) * 180 / Math.PI) + 360) % 360;
        const avgS = b.s / b.w;
        const avgL = b.l / b.w;
        const score = b.w * (0.45 + avgS * 1.2) / Math.pow(b.n, 0.2);
        candidates.push({ h: avgH, s: avgS, l: avgL, cx: b.cx / b.w, cy: b.cy / b.w, score });
      }
      candidates.sort((a, b) => b.score - a.score);
      if (!candidates.length && neutralN > 0) {
        candidates.push({ h: 222, s: 0.07, l: clamp(neutralL / neutralN, 0.18, 0.45), score: 1 });
      }
      return paletteFromColors(candidates);
    }

    function applyPalette(slot, pal) {
      const st = slot.el.style;
      st.setProperty('--bg0', rgbaStr(pal.bg0, 1));
      st.setProperty('--bg1', rgbaStr(pal.bg1, 1));
      st.setProperty('--bg2', rgbaStr(pal.bg2, 1));
      // Smooth 4-stop Gaussian-like falloff per wave so colors melt seamlessly across the whole screen
      const opacities = [
        [.86, .62, .30, .08],
        [.82, .58, .28, .07],
        [.80, .56, .26, .06],
        [.70, .46, .20, .05],
      ];
      pal.blobs.forEach((rgb, idx) => {
        const n = idx + 1, op = opacities[idx];
        st.setProperty('--c' + n + 'a', rgbaStr(rgb, op[0]));
        st.setProperty('--c' + n + 'b', rgbaStr(rgb, op[1]));
        st.setProperty('--c' + n + 'c', rgbaStr(rgb, op[2]));
        st.setProperty('--c' + n + 'd', rgbaStr(rgb, op[3]));
      });
    }

    const paletteCache = new Map();
    let frontSlot = slotA, bgFor = '';
    function swapMesh(pal) {
      const back = frontSlot === slotA ? slotB : slotA;
      applyPalette(back, pal);
      back.el.classList.add('on');
      frontSlot.el.classList.remove('on');
      frontSlot = back;
    }

    function paintMesh(art) {
      const url = T.art(art, 96);
      const cacheKey = url || (art && art.bgColor) || '';
      if (!cacheKey || cacheKey === bgFor) return;
      bgFor = cacheKey;
      if (paletteCache.has(cacheKey)) { swapMesh(paletteCache.get(cacheKey)); return; }

      // Instant initial palette from Apple's artwork metadata if available, then refined from actual pixels
      const apiPal = paletteFromApi(art);
      if (!url) { paletteCache.set(cacheKey, apiPal); swapMesh(apiPal); return; }

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (bgFor !== cacheKey) return;
        let pal = apiPal;
        try { pal = extractFromImage(img); } catch (e) { /* CORS fallback: use Apple API colors */ }
        paletteCache.set(cacheKey, pal);
        if (paletteCache.size > 40) paletteCache.delete(paletteCache.keys().next().value);
        swapMesh(pal);
      };
      img.onerror = () => {
        if (bgFor !== cacheKey) return;
        paletteCache.set(cacheKey, apiPal);
        swapMesh(apiPal);
      };
      img.src = url;
    }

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
            el.append(w.el = h('span', 'w', w.t));
            if (i < l.words.length - 1) el.append(' ');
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
      const y = el ? el.offsetTop - right.clientHeight * 0.31 : 0;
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

    // ---- Up Next queue list (focusable & playable)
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
        const row = h('div', {
          class: 'qi f row',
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
        return row;
      });
      upnList.replaceChildren(...rows);
    }

    // ---- Track transitions: depth-scaled cover cross-fade & micro-sliding captions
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

    // Marquee for long titles/artists (driven by shared low-frequency drift tick)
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
      left.hidden = right.hidden = !np;
      if (!np) return;
      const a = np.attributes || {};
      const key = np.id + '|' + (a.name || np.title);
      const art = a.artwork || np.artwork;
      swapText(ti, a.name || np.title || '');
      swapText(ar, a.artistName || np.artistName || a.curatorName || '');
      tiEx.hidden = a.contentRating !== 'explicit';
      live.hidden = !(np.isLiveRadioStation || (np.type === 'stations' && a.isLive) || np.playbackType === 4);
      if (idle()) center();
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

    // Paused WAAPI animation mover: avoids per-step relayering on embedded Chromium
    function mover(el, axis, reach) {
      reach = Math.max(1, reach);
      const at = (v) => axis === 'x' ? { translate: v + 'px 0' } : { transform: 'translateY(' + v + 'px)' };
      const an = el.animate([at(-reach), at(reach)], { duration: 1000, fill: 'both' });
      an.pause();
      const move = (v) => { an.currentTime = (v / reach + 1) * 500; };
      move(0);
      return move;
    }

    // Subtle OLED burn-in drift (cover + metadata + clock)
    const FLOAT_X = 8, FLOAT_Y = 5, FLOAT_PX = 97, FLOAT_PY = 131;
    const floaters = [drift, clock].map((el) => {
      el.classList.add('float');
      return { mx: mover(el, 'x', FLOAT_X), my: mover(el, 'y', FLOAT_Y) };
    });
    const floatFrom = performance.now() - Math.random() * 3600e3;
    let driftTimer = 0;
    function driftStep() {
      clearTimeout(driftTimer);
      if (s.el.hidden || !s.el.isConnected) return;
      const t = (performance.now() - floatFrom) / 1000;
      const x = FLOAT_X * Math.sin(2 * Math.PI * t / FLOAT_PX), y = FLOAT_Y * Math.sin(2 * Math.PI * t / FLOAT_PY + 1.3);
      for (const f of floaters) { f.mx(x); f.my(y); }
      paintProgress();
      driftTimer = setTimeout(driftStep, marqStep(performance.now()) ? 50 : 100);
    }

    s.ondrop = () => { clearTimeout(idleTimer); clearTimeout(clockTimer); clearTimeout(tickTimer); clearTimeout(driftTimer); };
    applyPanel();
    relayout();
    s.focusEl = bPlay;
  };

  // Starting something from anywhere: go to Now Playing.
  T.onPlay = () => { T.calmNext = true; T.tab('now', true); };

})();
