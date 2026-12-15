#!/usr/bin/env node
// Browser smoke test for v5/index.html (used by .github/workflows/autodev-ci.yml and by hand).
// Serves the repo root over http, opens v5/ at 390x664 and 1280x720, walks title -> start -> scenes
// via window.__v5 debug functions (missing ones are skipped), saves screenshots, and collects
// JS exceptions / console errors / failed loads. Any error => result "fail" and exit code 1.
//
// Usage: node tools/smoke_v5.cjs [--root <repo dir>] [--port 8842] [--out <dir>] [--format png|jpeg] [--url <already served v5 url>]
// Output: <out>/result.json (same JSON is printed to stdout) and <out>/<viewport>-<NN>-<scene>.<png|jpg>
// Needs the "playwright" package (NODE_PATH or local node_modules) and a Chromium build.
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

function arg(name, fallback) {
  const i = process.argv.indexOf('--' + name);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}
const ROOT = path.resolve(arg('root', path.join(__dirname, '..')));
const PORT = Number(arg('port', process.env.SMOKE_PORT || 8842));
// Default output lives outside the repo so a dev run never commits screenshots by accident (CI owns devlog/shots).
const OUT = path.resolve(arg('out', process.env.SMOKE_OUT || path.join(require('node:os').tmpdir(), 'smoke_v5')));
const EXTERNAL_URL = arg('url', '');
const FORMAT = arg('format', 'png') === 'jpeg' ? 'jpeg' : 'png'; // CI uses jpeg to keep the repo small
const VIEWPORTS = [
  // isMobile/hasTouch like a real phone: there, a 540px-wide box can widen the page past the screen (R65).
  { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true },
  { name: 'desktop', width: 1280, height: 720 },
  { name: 'square', width: 800, height: 800 },
];
const MAX_MAPS = 8, MAX_BATTLES = 2, MAX_CHAPTERS = 8, MAX_BOSSES = 6;
const STORAGE_PREFIX = 'ryoseiworld-rpg-v5'; // autodev/RULES.md: v5 save keys start with this; clear() is never used

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.cjs': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.css': 'text/css', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };

function serve(root, port) {
  // Serve only regular files whose real path stays under the real root, so a symlink in the tree
  // (e.g. v5/x -> ../../.git/config) cannot hand files outside the repo to the page.
  const realRoot = fs.realpathSync(root);
  const server = http.createServer((req, res) => {
    let rel;
    try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (_) { res.writeHead(400); res.end(); return; }
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.join(root, rel);
    if (!file.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return; }
    fs.realpath(file, (rerr, real) => {
      if (rerr) { res.writeHead(404); res.end('not found'); return; }
      if (!real.startsWith(realRoot + path.sep) || real.split(path.sep).includes('.git')) { res.writeHead(403); res.end(); return; }
      fs.stat(real, (serr, st) => {
        if (serr || !st.isFile()) { res.writeHead(404); res.end('not found'); return; }
        fs.readFile(real, (err, data) => {
          if (err) { res.writeHead(404); res.end('not found'); return; }
          res.writeHead(200, { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
          res.end(data);
        });
      });
    });
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const isFavicon = url => /\/favicon\.ico(\?|$)/.test(url || '');

async function launch(chromium) {
  try { return await chromium.launch({ headless: true }); }
  catch (e) { return chromium.launch({ headless: true, channel: 'chrome' }); }
}

async function runViewport(browser, url, vp, errors, shots) {
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch });
  // v5 shares the ryoseiimai.github.io origin with rpg.html and other apps, so it may only write its own
  // save keys and must never clear storage. Violations are collected and reported as errors.
  // (Patched on Storage.prototype: defineProperty on the storage object itself would store a key named "setItem".)
  await context.addInitScript(prefix => {
    if (typeof Storage === 'undefined') return;
    const bad = window.__smokeStorage = [];
    const P = Storage.prototype, set = P.setItem, rm = P.removeItem;
    const which = st => { try { return st === window.sessionStorage ? 'sessionStorage' : 'localStorage'; } catch (_) { return 'storage'; } };
    P.setItem = function (k, v) { if (!String(k).startsWith(prefix)) bad.push(`${which(this)}.setItem("${k}")`); return set.call(this, k, v); };
    P.removeItem = function (k) { if (!String(k).startsWith(prefix)) bad.push(`${which(this)}.removeItem("${k}")`); return rm.call(this, k); };
    P.clear = function () { bad.push(`${which(this)}.clear()`); };
  }, STORAGE_PREFIX);
  const page = await context.newPage();
  const tag = m => `[${vp.name}] ${m}`;
  page.on('pageerror', e => errors.push({ kind: 'exception', viewport: vp.name, message: String(e && (e.stack || e.message) || e).slice(0, 600) }));
  page.on('console', m => {
    if (m.type() !== 'error') return;
    const loc = m.location() || {};
    if (isFavicon(loc.url)) return;
    if (/Failed to load resource/.test(m.text())) return; // counted once via the 'response'/'requestfailed' hooks
    errors.push({ kind: 'console', viewport: vp.name, message: m.text().slice(0, 600) });
  });
  page.on('requestfailed', r => { if (!isFavicon(r.url())) errors.push({ kind: 'load', viewport: vp.name, message: `${r.url()} ${r.failure() && r.failure().errorText}` }); });
  page.on('response', r => { if (r.status() >= 400 && !isFavicon(r.url())) errors.push({ kind: 'load', viewport: vp.name, message: `${r.status()} ${r.url()}` }); });

  const scenes = [];
  let n = 0;
  const state = () => page.evaluate(() => {
    const v = window.__v5;
    if (!v) return { api: false };
    const pick = k => { try { return v[k]; } catch (e) { return undefined; } };
    const loading = document.getElementById('loading');
    const plain = x => (x === undefined || x === null || typeof x !== 'object') ? x : (x.id || x.kind || x.name || true);
    return { api: true, screen: pick('screen'), map: pick('map'), chapter: pick('chapter'), level: pick('level'),
      dialogue: !!pick('dialogue'), modal: pick('modal') || null, battle: plain(pick('battle')), paused: !!pick('paused'),
      loading: !!(loading && !loading.hidden) };
  });
  const shot = async (name, note) => {
    await sleep(350);
    const file = `${vp.name}-${String(++n).padStart(2, '0')}-${name.replace(/[^a-z0-9_-]+/gi, '_')}.${FORMAT === 'jpeg' ? 'jpg' : 'png'}`;
    await page.screenshot(FORMAT === 'jpeg' ? { path: path.join(OUT, file), type: 'jpeg', quality: 70 } : { path: path.join(OUT, file) });
    const st = await state().catch(e => ({ error: String(e) }));
    scenes.push({ name, file, state: st, note: note || '' });
    shots.push(file);
  };
  const skip = (name, why) => scenes.push({ name, skipped: why });
  const has = fn => page.evaluate(f => !!(window.__v5 && typeof window.__v5[f] === 'function'), fn);
  const call = (fn, args) => page.evaluate(([f, a]) => window.__v5[f](...a), [fn, args || []]);
  // Click through dialogue / prologue / naming until the player can act (field or battle) or nothing changes.
  const settle = async (limit = 60) => {
    for (let i = 0; i < limit; i++) {
      const s = await state();
      if (!s.api) return s;
      if (s.modal === 'confirm') { await page.locator('#modal-buttons button').first().click({ timeout: 2000 }).catch(() => {}); await sleep(200); continue; }
      if (s.screen === 'naming') { await page.click('#naming-confirm', { timeout: 2000 }).catch(() => {}); await sleep(300); continue; }
      if (s.dialogue || s.screen === 'prologue') {
        const advanced = await page.evaluate(() => { if (typeof window.__v5.advance === 'function') { window.__v5.advance(); return true; } return false; });
        if (!advanced) await page.click('#dialogue', { timeout: 2000 }).catch(() => {});
        await sleep(120);
        continue;
      }
      return s;
    }
    return state();
  };

  try {
    await page.goto(url, { waitUntil: 'load', timeout: 30000 });
    // Wait until the game exposes its API and the loading cover is gone.
    const ready = await page.waitForFunction(() => window.__v5 && window.__v5.screen === 'title' && (() => { const l = document.getElementById('loading'); return !l || l.hidden; })(), null, { timeout: 20000 }).then(() => true).catch(() => false);
    if (!ready) errors.push({ kind: 'stuck', viewport: vp.name, message: tag('title screen never became ready (window.__v5.screen !== "title" or #loading still visible after 20s)') });
    await shot('title');
    if (!ready) return scenes;
    // R746: on a tall phone the stage's bottom edge falls inside a pixel row; the stage's dark fill leaked into that row as a
    // 1px dark line between the title sidewalk and the band below. The edge row must match the plain sidewalk 4px above it.
    if (vp.isMobile) {
      const edge = await page.evaluate(() => Math.floor(document.getElementById('stage').getBoundingClientRect().bottom));
      const buf = await page.screenshot({ clip: { x: Math.floor(vp.width / 2), y: edge - 4, width: 1, height: 5 } });
      const rows = await page.evaluate(async d => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = 1; c.height = 5; const t = c.getContext('2d'); t.drawImage(i, 0, 0); return [0, 4].map(y => [...t.getImageData(0, y, 1, 1).data].slice(0, 3)); }, buf.toString('base64'));
      const diff = Math.max(...rows[0].map((v, k) => Math.abs(v - rows[1][k])));
      if (diff > 8) errors.push({ kind: 'layout', viewport: vp.name, message: tag(`title: a line shows at the stage's bottom edge (y=${edge}, ${rows[1]} vs ${rows[0]} above)`) });
    }
    // R1246: the stage's top and bottom must land on whole pixels; a fractional edge let the map under the talk shade and the
    // mode-select veil show through as a 1px light line under the stage (mobile-03 y=768).
    {
      const r = await page.evaluate(() => { const b = document.getElementById('stage').getBoundingClientRect(); return [b.top, b.bottom]; });
      if (r.some(v => Math.abs(v - Math.round(v)) > 0.01)) errors.push({ kind: 'layout', viewport: vp.name, message: tag(`the stage's edges are not on whole pixels (top ${r[0]}, bottom ${r[1]})`) });
    }
    // R156: a touch phone shows no keyboard hints (Z / Enter, arrows / WASD); a desktop keeps them.
    const kbd = await page.evaluate(() => ({ touch: document.documentElement.classList.contains('touch-only'),
      hints: [...document.querySelectorAll('.kbd')].map(e => getComputedStyle(e).display !== 'none') }));
    if (!kbd.hints.length) errors.push({ kind: 'layout', viewport: vp.name, message: tag('no .kbd keyboard hint found') });
    else if (vp.hasTouch ? (!kbd.touch || kbd.hints.some(Boolean)) : (kbd.touch || !kbd.hints.every(Boolean)))
      errors.push({ kind: 'layout', viewport: vp.name, message: tag(`keyboard hints: touch-only=${kbd.touch}, shown=${kbd.hints.join(',')}`) });

    const start = page.locator('#start-btn');
    if (await start.count()) { await start.click({ timeout: 5000 }); } else { skip('start', '#start-btn not found'); }
    await sleep(400);
    // SPEC_V7_MANABU.md 9.1: "はじめから" may ask adult/kids mode first; take the default (adult) when it does.
    const modeBtn = page.locator('button', { hasText: 'おとなモード' });
    if (await modeBtn.count()) { await shot('mode-select'); await modeBtn.first().click({ timeout: 5000 }); await sleep(400); }
    // R790: the prologue shot was taken while the first line was still typing (「なつやすみの よる。／せんぷうき」), so it read as a line cut off mid-word.
    // Wait (up to 4s) until the dialogue box drops its .typing mark, as a player who waits a moment would see it.
    await page.waitForFunction(() => { const t = document.getElementById('dialogue-text'), b = t && t.parentNode; return !b || !b.classList.contains('typing'); }, null, { timeout: 4000 }).catch(() => {});
    await shot('start-prologue');
    const afterStart = await settle();
    await shot('after-start', `screen=${afterStart.screen}`);
    if (afterStart.screen === 'title') errors.push({ kind: 'stuck', viewport: vp.name, message: tag('still on title after pressing start') });

    // Hook for the game itself: window.__v5.smokeScenes = [{name, run(){...}}] adds scenes without editing this file.
    // R381: the scenes below warp onto maps of later chapters; without the tutorial flag the goal line kept saying
    // 「呼び出す」でナオスライムを呼ぶ there, an order a real player at that point never sees (continue starts the tutorial first).
    if (await has('debugSetFlag')) await call('debugSetFlag', ['tutorial', true]);
    // R382: the tutorial battle also teaches HP and グリッチ (word cards). Without them, the Lv13 battles below
    // showed the first-battle card 「HP 0になると倒れる」, which a real player past the tutorial never sees again.
    // Done right before each battle only: the custom scenes include the tutorial battle itself, where both cards are real.
    const knowTutorialWords = () => page.evaluate(() => { const R = window.RYW;
      if (R && typeof R.learnQuiet === 'function') for (const id of ['hp', 'glitch']) R.learnQuiet(id); });
    const custom = await page.evaluate(() => Array.isArray(window.__v5.smokeScenes) ? window.__v5.smokeScenes.map(s => s && s.name).filter(Boolean) : []);
    for (const name of custom) {
      // R397: a scene with keep:true shows a message on purpose; settle() would click it away before the shot.
      try { const keep = await page.evaluate(nm => { const s = window.__v5.smokeScenes.find(x => x.name === nm); return Promise.resolve(s.run()).then(() => !!s.keep); }, name);
        if (!keep) await settle(); await shot('custom-' + name);
        const tut = await page.evaluate(() => { const q = document.querySelector('#quest'), s = window.__v5; return s.screen === 'field' && q && q.offsetParent && /ナオスライム/.test(q.textContent) ? q.textContent.trim() : ''; });
        if (tut) errors.push({ kind: 'scene', viewport: vp.name, message: tag(`custom scene ${name}: the goal line still asks for the tutorial after it was done: ${tut}`) });
        // R606: the word note (and its quiz) opens only from the field menu; the quiz shot once sat on top of the tutorial battle.
        if (name === 'quiz-answer') { const at = await page.evaluate(() => ({ screen: window.__v5.screen, battle: !!window.__v5.battle, modal: window.__v5.modal }));
          if (at.screen !== 'field' || at.battle || at.modal !== 'quiz-feedback') errors.push({ kind: 'scene', viewport: vp.name, message: tag(`custom scene quiz-answer: the quiz answer must show on the field, not in a battle: ${JSON.stringify(at)}`) }); }
        // R397: the bond scene used to hide the message before the shot, so it showed a plain town map.
        if (name === 'bond-reward') { const said = await page.evaluate(() => { const d = document.getElementById('dialogue'); return d && !d.hidden ? d.textContent : ''; });
          if (!/きずなが ?(深|ふか)まった/.test(said)) errors.push({ kind: 'scene', viewport: vp.name, message: tag(`custom scene bond-reward: the bond message is not on screen: ${said.slice(0, 40)}`) }); }
        // R142: a window's text must not run past its right edge (a long line with no spaces did, in the quiz answer).
        const wide = await page.evaluate(() => { const m = document.getElementById('modal'), c = document.getElementById('modal-copy'); const p = m && m.firstElementChild; return m && !m.hidden && c && (c.scrollWidth > c.clientWidth + 1 || p && p.scrollWidth > p.clientWidth + 1) ? c.textContent.slice(0, 40) : ''; });
        if (wide) errors.push({ kind: 'layout', viewport: vp.name, message: tag(`custom scene ${name}: the window text runs past the edge: ${wide}`) }); }
      catch (e) { errors.push({ kind: 'scene', viewport: vp.name, message: tag(`custom scene ${name}: ${e.message}`) }); }
    }

    // Maps: warp to each map (spawn point if the data has one; enterMap() moves us off walls).
    if (await has('debugWarp')) {
      const maps = await page.evaluate(() => {
        const out = [];
        for (const [id, m] of Object.entries((window.__v5.GAME_DATA && window.__v5.GAME_DATA.maps) || {})) {
          const sp = m && (m.spawn || m.start || m.entry);
          const w = m && (m.w || m.width || (m.tiles && m.tiles[0] && m.tiles[0].length) || 10);
          const h = m && (m.h || m.height || (m.tiles && m.tiles.length) || 10);
          // R280: v5 maps keep spawn as [x, y]; reading only sp.x dropped the hero in the map centre (on the friend in minamo_friend).
          const sx = Array.isArray(sp) ? Number(sp[0]) : sp && sp.x, sy = Array.isArray(sp) ? Number(sp[1]) : sp && sp.y;
          out.push({ id, x: Number.isFinite(sx) ? sx : w / 2, y: Number.isFinite(sy) ? sy : h / 2 });
        }
        return out;
      });
      for (const m of maps.slice(0, MAX_MAPS)) {
        try {
          await call('debugWarp', [m.id, m.x, m.y]);
          await sleep(500);
          const s = await state();
          if (s.map !== m.id) { skip('map-' + m.id, `debugWarp did not move (map=${s.map}, screen=${s.screen})`); continue; }
          await shot('map-' + m.id);
          // R654: after the chapter 3 boss the number people get a skin-coloured face (a filled copy of the grey face) with eyes, not the blank grey of R38.
          if (m.id === 'neon') {
            const face = await page.evaluate(() => { try { const v = window.__v5; if (!v.debugCalmFace) return 'before'; const probe = v.debugCalmFace(2); if (probe && !probe.cleared) return 'before';
              return [2, 3].map(i => { const c = v.debugCalmFace(i); if (!c) return 'none ' + i;
                return c.x1 - c.x0 >= 40 && c.y1 - c.y0 >= 40 && c.rx1 - c.rx0 >= 40 && c.rgb[0] - c.rgb[2] >= 40 ? 'ok' : `frame ${i} face ${JSON.stringify(c)}`; }).filter(s => s !== 'ok').join('; ') || 'ok'; } catch (e) { return 'error ' + e.message; } });
            if (face !== 'ok' && face !== 'before') errors.push({ kind: 'scene', viewport: vp.name, message: tag(`map neon: the number people's calm face is missing (${face})`) });
          }
          // R67: the quest line and the walk help sit over the map art, so each needs a near-solid backing to stay readable.
          const thin = await page.evaluate(() => ['#quest', '.walk-help'].filter(sel => { const el = document.querySelector(sel); if (!el || !el.offsetParent || !el.textContent.trim()) return false;
            const c = getComputedStyle(el).backgroundColor.match(/[\d.]+/g) || []; return (c.length < 4 ? (c.length ? 1 : 0) : Number(c[3])) < 0.85; }));
          if (thin.length) errors.push({ kind: 'layout', viewport: vp.name, message: tag(`map ${m.id}: ${thin.join(', ')} has a see-through background over the map`) });
        } catch (e) { errors.push({ kind: 'scene', viewport: vp.name, message: tag(`map ${m.id}: ${e.message}`) }); }
      }
    } else skip('maps', 'no __v5.debugWarp');

    // Chapters / bosses (functions planned for SPEC v6; skipped until they exist).
    if (await has('debugStartChapter')) {
      const chapters = await page.evaluate(() => Object.keys((window.__v5.GAME_DATA && window.__v5.GAME_DATA.chapters) || {}));
      for (const c of chapters.slice(0, MAX_CHAPTERS)) {
        try { await call('debugStartChapter', [isNaN(c) ? c : Number(c)]); await sleep(600); await shot('chapter-' + c); await settle();
          // R491: the -play shot used to repeat the chapter shot (nothing moved), so walk left a step (down hides the hero behind a tree in ch2, up enters the ch4 gate) to show the hero moving.
          await page.keyboard.down('ArrowLeft'); await sleep(450); await page.keyboard.up('ArrowLeft'); await sleep(200); await settle(); await shot('chapter-' + c + '-play'); }
        catch (e) { errors.push({ kind: 'scene', viewport: vp.name, message: tag(`chapter ${c}: ${e.message}`) }); }
      }
    } else skip('chapters', 'no __v5.debugStartChapter');

    // R55: a long menu (きずな with every bond met) must open at its top so the title shows, not scrolled to the focused bottom button.
    if (await has('debugBond')) {
      try {
        const savedBonds = await page.evaluate(() => { const out = {}; for (const id of Object.keys(window.__v5.GAME_DATA.bonds || {})) { out[id] = 0; } try { Object.assign(out, JSON.parse(JSON.stringify(window.__v5.bonds || {}))); } catch (_) {} for (const id of Object.keys(out)) window.__v5.debugBond(id, 2); return out; });
        await settle();
        const menuBtn = page.locator('#menu-btn');
        if (await menuBtn.count() && await menuBtn.isVisible()) {
          await menuBtn.click({ timeout: 3000 }); await sleep(300);
          // R798: the field menu has 13 buttons; on a phone the 9th one showed cut in half at the window's bottom, with nothing saying more was below.
          const mt = await page.evaluate(() => { const pn = document.querySelector('#modal > .panel'), md = document.getElementById('modal-down'); if (!pn) return null;
            const p = pn.getBoundingClientRect(), k = p.height / pn.offsetHeight, bt = p.top + pn.clientTop * k, bb = bt + pn.clientHeight * k, over = pn.scrollHeight > pn.clientHeight + 4;
            const m = md && !md.hidden && getComputedStyle(md).visibility !== 'hidden' ? md.getBoundingClientRect() : null, edge = m ? m.top : bb;
            const cut = [...document.querySelectorAll('#modal-buttons > button')].filter(b => { const r = b.getBoundingClientRect(); return r.top < edge - 1 && r.bottom > edge + 1; }).map(b => b.textContent);
            return { over, more: !!m, cut }; });
          await shot('menu-top');
          if (mt && mt.over && !mt.more) errors.push({ kind: 'layout', viewport: vp.name, message: tag('field menu: buttons run past the window, but no "▼ 続き" bar shows') });
          // R838: the field menu sets short buttons two in a row, so 「戻る」 shows inside the window without scrolling.
          const backSeen = await page.evaluate(() => { const pn = document.querySelector('#modal > .panel'), b = [...document.querySelectorAll('#modal-buttons > button')].find(x => x.textContent === '戻る' || x.textContent === 'もどる'); if (!pn || !b) return null;
            const p = pn.getBoundingClientRect(), r = b.getBoundingClientRect(); return r.top >= p.top - 1 && r.bottom <= p.bottom + 1 && r.left >= p.left - 1 && r.right <= p.right + 1; });
          if (backSeen === false) errors.push({ kind: 'layout', viewport: vp.name, message: tag('field menu: 「戻る」 does not show without scrolling') });
          // R838: in the two-column menu, the down arrow goes to the button below (the same column), not to the one on the right.
          const nav = await page.evaluate(() => { const bs = [...document.querySelectorAll('#modal-buttons > button')], a = document.activeElement; return bs.length > 2 && document.getElementById('modal-buttons').classList.contains('two') && bs.indexOf(a) === 0 ? a.offsetLeft : null; });
          if (nav !== null) { await page.keyboard.press('ArrowDown'); await sleep(150);
            const moved = await page.evaluate(x => { const a = document.activeElement, bs = [...document.querySelectorAll('#modal-buttons > button')]; return { same: a.offsetLeft === x, down: a.offsetTop > bs[0].offsetTop, text: a.textContent }; }, nav);
            if (!moved.same || !moved.down) errors.push({ kind: 'flow', viewport: vp.name, message: tag(`field menu: the down arrow went to 「${moved.text}」, not the button below`) });
            await page.keyboard.press('ArrowUp'); await sleep(150); }
          if (mt && mt.cut.length) errors.push({ kind: 'layout', viewport: vp.name, message: tag(`field menu: the button "${mt.cut[0]}" is cut at the bottom of the window`) });
          // R837: 「戻る」 sits below 「▼ 続き」 on a phone, so tapping the dark area outside the panel must close the field menu.
          const spot = await page.evaluate(() => { const m = document.getElementById('modal'), pn = document.querySelector('#modal > .panel'); if (!m || !pn) return null;
            const a = m.getBoundingClientRect(), p = pn.getBoundingClientRect(); return p.top - a.top > 20 ? { x: Math.round(a.left + a.width / 2), y: Math.round(a.top + (p.top - a.top) / 2) } : null; });
          if (spot) {
            await page.mouse.click(spot.x, spot.y); await sleep(300);
            if (!(await page.evaluate(() => document.getElementById('modal').hidden))) errors.push({ kind: 'flow', viewport: vp.name, message: tag('field menu: tapping the dark area outside the panel did not close it') });
            else { await menuBtn.click({ timeout: 3000 }); await sleep(300); }
          }
          const opened = await page.evaluate(() => { const b = [...document.querySelectorAll('#modal-buttons button')].find(x => x.textContent === 'きずな'); if (!b) return false; b.click(); return true; });
          await sleep(300);
          if (opened) {
            const m = await page.evaluate(() => { const pn = document.querySelector('#modal > .panel'), cp = document.getElementById('modal-copy'), back = [...document.querySelectorAll('#modal-buttons button')].find(x => (x.textContent === 'もどる' || x.textContent === '戻る'));
              const p = pn.getBoundingClientRect(), r = back ? back.getBoundingClientRect() : null;
              // R66: a long list scrolls inside #modal-copy, and もどる stays inside the panel and the screen without scrolling.
              return { top: pn.scrollTop + cp.scrollTop, over: pn.scrollHeight > pn.clientHeight + 4 || cp.scrollHeight > cp.clientHeight + 4,
                back: r && r.top >= p.top - 1 && r.bottom <= p.bottom + 1 && r.top >= -1 && r.bottom <= innerHeight + 1,
                // R74: a scrolling list shows whole lines only, so the last line above the dashed line is not cut in half.
                // R130: while more is below, the "▼ つづき" tag shows between the dashed line and the first button.
                more: (() => { const mm = document.getElementById('modal-more'); if (cp.scrollHeight <= cp.clientHeight + 4) return 'none'; if (!mm || mm.hidden || !mm.offsetParent) return 'hidden';
                  const t = mm.getBoundingClientRect(), c = cp.getBoundingClientRect(), b0 = document.querySelector('#modal-buttons > *:not([hidden])'), bt = b0 ? b0.getBoundingClientRect().top : p.bottom;
                  return t.top >= c.bottom - 1 && t.bottom <= bt - 2 && t.right <= p.right + 1 ? 'ok' : `at ${Math.round(t.top)}-${Math.round(t.bottom)}, list ends ${Math.round(c.bottom)}, button at ${Math.round(bt)}`; })(),
                // R140: a list of blocks parted by blank lines is cut on a blank line, so the last entry above the dashed line is shown whole.
                split: (() => { const lh = parseFloat(getComputedStyle(cp).lineHeight), rows = cp.textContent.split('\n'), vis = Math.floor(cp.clientHeight / lh);
                  if (!(lh > 0) || cp.scrollHeight <= cp.clientHeight + 4 || Math.abs(cp.scrollHeight - rows.length * lh) > 2 || !rows.includes('')) return '';
                  return rows[vis - 1] !== '' && rows[vis] !== '' ? rows[vis] : ''; })(),
                // R508: the dashed line sits 10px or more under the last whole line, not right on its letters.
                gap: (() => { if (cp.scrollHeight - cp.clientHeight - cp.scrollTop <= 4) return -1; if (!pn.classList.contains('more')) return -3; const t = parseFloat(getComputedStyle(pn, '::after').top), c = cp.getBoundingClientRect(), k = c.height / cp.offsetHeight;
                  return Number.isFinite(t) ? Math.round(((p.top + (pn.clientTop + t - pn.scrollTop) * k) - c.bottom) / k) : -2; })(),
                cut: (() => { const lh = parseFloat(getComputedStyle(cp).lineHeight), ch = cp.clientHeight; if (!(lh > 0) || cp.scrollHeight <= ch + 4) return 0; const r = ch % lh; return Math.min(r, lh - r) > 1 ? Math.round(r) : 0; })() }; });
            await shot('menu-bonds');
            // R1221: the tall きずな panel stays under the quest tag (it covered the tag's bottom edge by 1-2px).
            const qgap = await page.evaluate(() => { const q = document.getElementById('quest'), pn = document.querySelector('#modal > .panel'); if (!q || !q.offsetParent || !q.textContent) return null; return Math.round(pn.getBoundingClientRect().top - q.getBoundingClientRect().bottom); });
            if (qgap !== null && qgap < 2) errors.push({ kind: 'layout', viewport: vp.name, message: tag(`きずな menu: the panel top is ${-qgap}px over the quest tag`) });
            if (!m.over) scenes.push({ name: 'menu-bonds-note', skipped: 'きずな list fits without scrolling, so the top check proves little' });
            if (!m.back) errors.push({ kind: 'layout', viewport: vp.name, message: tag('きずな menu: もどる is hidden below the list') });
            if (m.more !== 'ok' && m.more !== 'none') errors.push({ kind: 'layout', viewport: vp.name, message: tag(`きずな menu: the "▼ つづき" tag is ${m.more}`) });
            if (m.split) errors.push({ kind: 'layout', viewport: vp.name, message: tag(`きずな menu: an entry is cut in the middle, "${m.split}" is below the dashed line`) });
            if (m.gap !== -1 && m.gap < 10) errors.push({ kind: 'layout', viewport: vp.name, message: tag(m.gap === -3 ? 'きずな menu: more rows are below, but the dashed line is not drawn' : `きずな menu: the dashed line is ${m.gap}px under the last line (10px or more)`) });
            if (m.cut) errors.push({ kind: 'layout', viewport: vp.name, message: tag(`きずな menu: the last visible line is cut ${m.cut}px into the line`) });
            if (m.top !== 0) errors.push({ kind: 'layout', viewport: vp.name, message: tag(`きずな menu opened scrolled to ${m.top}px instead of the top`) });
            await page.keyboard.press('Escape').catch(() => {}); await sleep(200);
            await page.evaluate(() => { const mo = document.getElementById('modal'); if (mo && !mo.hidden) { const b = [...document.querySelectorAll('#modal-buttons button')].find(x => (x.textContent === 'もどる' || x.textContent === '戻る')); b && b.click(); } });
            await page.evaluate(() => { const mo = document.getElementById('modal'); if (mo && !mo.hidden) { const b = [...document.querySelectorAll('#modal-buttons button')].find(x => (x.textContent === 'もどる' || x.textContent === '戻る')); b && b.click(); } });
            await sleep(200);
          } else skip('menu-bonds', 'no きずな button in the menu');
        } else skip('menu-bonds', '#menu-btn not visible');
        await page.evaluate(saved => { for (const [id, h] of Object.entries(saved)) window.__v5.debugBond(id, h); }, savedBonds);
      } catch (e) { errors.push({ kind: 'scene', viewport: vp.name, message: tag(`menu-bonds: ${e.message}`) }); }
    } else skip('menu-bonds', 'no __v5.debugBond');

    if (await has('debugStartBoss')) {
      // jibun/zero get a full win-through-title run via the game's own 'full-run' smokeScene (R32), so this
      // loop only needs a start screenshot for them (kept within the 3-minute budget for all three viewports).
      const bosses = await page.evaluate(() => {
        const d = window.__v5.GAME_DATA || {};
        const skipFull = new Set(['jibun', 'zero']);
        const all = Array.isArray(d.bosses) ? d.bosses.map(b => (b && b.id) || b).filter(x => typeof x === 'string')
          : d.bosses && typeof d.bosses === 'object' ? Object.keys(d.bosses)
          : Object.entries(d.enemies || {}).filter(([, e]) => e && (e.boss || e.kind === 'boss')).map(([k]) => k);
        return Array.isArray(window.__v5.smokeScenes) && window.__v5.smokeScenes.some(s => s && s.name === 'full-run') ? all.filter(b => !skipFull.has(b)) : all;
      });
      for (const b of bosses.slice(0, MAX_BOSSES)) {
        try {
          await call('debugStartBoss', [b]); await sleep(800); await shot('boss-' + b);
          // R65: the page must not grow wider than the screen, and the visible beat button must stay on screen.
          const fit = await page.evaluate(() => ({ iw: innerWidth, sw: document.documentElement.scrollWidth,
            beat: [...document.querySelectorAll('.rs-beat')].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }) }));
          if (fit.iw > vp.width || fit.sw > vp.width) errors.push({ kind: 'layout', viewport: vp.name, message: tag(`boss ${b}: page is ${Math.max(fit.iw, fit.sw)}px wide on a ${vp.width}px screen`) });
          // R95: the game's own button{min-height:58px} once stretched the skill button down over the beat button.
          const pair = await page.evaluate(() => { const v = s => { const e = document.querySelector(s); return e && e.offsetParent ? e.getBoundingClientRect() : null; }; const k = v('.rs-skill'), b = v('.rs-beat'); return k && b ? [k.bottom, b.top] : null; });
          if (pair && pair[0] > pair[1] - 4) errors.push({ kind: 'layout', viewport: vp.name, message: tag(`boss ${b}: skill button ends at ${Math.round(pair[0])}, touching the beat button at ${Math.round(pair[1])}`) });
          for (const r of fit.beat) if (r[0] < -1 || r[1] < -1 || r[2] > vp.width + 1 || r[3] > vp.height + 1) errors.push({ kind: 'layout', viewport: vp.name, message: tag(`boss ${b}: beat button ${r.map(Math.round).join(',')} is off the ${vp.width}x${vp.height} screen`) });
          await page.waitForTimeout(1500); await shot('boss-' + b + '-later');
          // R1216: the shots above are taken with the boss at full HP; also take one with the boss at about 45%
          // (past the half-way line, so the second half's attacks and the gauge's lower part are in the picture).
          // debugGod keeps the hero alive while waiting, so the shot is not a game-over screen.
          // Dropping below 75% and 50% raises the tempo, and a 'BPM …！' band then covers the gauge for 1 beat-second,
          // so wait until the boss's own beat clock has moved past that band before taking the shot.
          const half = await page.evaluate(() => { const s = window.__shooter; if (!s || !s.debugSetBossHp || !s.debugGod || !s.debugBeat || !s.bossMaxHp) return null;
            s.debugGod(true); const hp = s.debugSetBossHp(Math.round(s.bossMaxHp * 0.45)); const bt = s.debugBeat(); return { hp, t0: bt ? bt.time : 0 }; });
          if (half) {
            await page.waitForFunction(t0 => { const bt = window.__shooter.debugBeat(); return !bt || bt.time > t0 + 1.3; }, half.t0, { timeout: 6000 }).catch(() => {});
            await page.waitForTimeout(300); await shot('boss-' + b + '-half');
          } else skip('boss-' + b + '-half', 'no __shooter.debugSetBossHp / debugGod / debugBeat');
        }
        catch (e) { errors.push({ kind: 'scene', viewport: vp.name, message: tag(`boss ${b}: ${e.message}`) }); }
      }
    } else skip('bosses', 'no __v5.debugStartBoss');

    // Battles: one normal enemy and any boss-like enemy, then win.
    if (await has('debugStartBattle')) {
      const types = await page.evaluate(() => {
        const e = (window.__v5.GAME_DATA && window.__v5.GAME_DATA.enemies) || {};
        const keys = Object.keys(e);
        const boss = keys.filter(k => e[k] && (e[k].boss || /king|boss/i.test(k)));
        const normal = keys.filter(k => !boss.includes(k));
        return [...normal.slice(0, 1), ...boss].map(k => ({ type: k, kind: boss.includes(k) ? 'boss' : 'smoke' }));
      });
      for (const b of types.slice(0, MAX_BATTLES)) {
        try {
          await call('debugWarp', ['town', 5, 5]).catch(() => {});
          await settle();
          await knowTutorialWords();
          await call('debugStartBattle', [b.type, b.kind]);
          await sleep(900);
          const s = await state();
          if (s.screen !== 'battle') { skip('battle-' + b.type, `screen=${s.screen} after debugStartBattle`); continue; }
          await shot('battle-' + b.type);
          const hpCard = await page.evaluate(() => { const c = document.getElementById('word-card'), t = document.getElementById('word-title');
            return c && !c.hidden && t && /HP/.test(t.textContent) ? t.textContent.trim() : ''; });
          if (hpCard) errors.push({ kind: 'scene', viewport: vp.name, message: tag(`battle ${b.type}: the HP word card from the tutorial shows again after the tutorial: ${hpCard}`) });
          // R808: win() goes back to the field 1.9s after the win (v5/index.html win()); the shot waited 1.5s, so on the phone run it landed
          // after the switch and showed the field with an empty dialogue box holding one letter 「B」 (mobile-52). The win text is shown at once,
          // so the shot now comes 0.8s after the win, and the run fails if the battle screen is already gone by then.
          if (await has('debugWin')) { await call('debugWin'); await sleep(800); const ws = await state();
            if (ws.screen !== 'battle') errors.push({ kind: 'scene', viewport: vp.name, message: tag(`battle ${b.type}: the win shot came after the battle screen closed (screen=${ws.screen})`) });
            await shot('battle-' + b.type + '-win'); await settle(); }
        } catch (e) { errors.push({ kind: 'scene', viewport: vp.name, message: tag(`battle ${b.type}: ${e.message}`) }); }
      }
    } else skip('battles', 'no __v5.debugStartBattle');

    // Text overflow check: visible text boxes whose content is wider/taller than the box.
    const overflow = await page.evaluate(() => {
      const out = [];
      for (const el of document.querySelectorAll('#dialogue-text, #battle-log, #quest, #map-label, #modal-copy, #toast, button')) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') continue;
        if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflowX === 'visible') out.push(el.id || el.textContent.slice(0, 20));
      }
      return out;
    }).catch(() => []);
    if (overflow.length) scenes.push({ name: 'text-overflow', warning: overflow });
  } catch (e) {
    errors.push({ kind: 'runner', viewport: vp.name, message: tag(String(e && e.message || e).slice(0, 600)) });
    try { await shot('runner-error'); } catch (_) { /* page may be gone */ }
  } finally {
    try {
      const bad = await page.evaluate(() => (window.__smokeStorage || []).slice(0, 10));
      for (const b of [...new Set(bad)]) errors.push({ kind: 'storage', viewport: vp.name, message: tag(`${b}: 保存のキーは ${STORAGE_PREFIX} で始め、clear() は使わない`) });
    } catch (_) { /* page may be gone */ }
    await context.close();
  }
  return scenes;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const report = { result: 'fail', url: '', at: new Date().toISOString(), viewports: {}, errors: [], shots: [], out: OUT };
  let server = null, browser = null;
  try {
    let chromium;
    try { ({ chromium } = require('playwright')); }
    catch (e) { throw new Error('playwright is not installed (npm i playwright / set NODE_PATH): ' + e.message); }
    if (!EXTERNAL_URL) {
      if (!fs.existsSync(path.join(ROOT, 'v5', 'index.html'))) throw new Error(`v5/index.html not found under ${ROOT}`);
      server = await serve(ROOT, PORT);
    }
    report.url = EXTERNAL_URL || `http://127.0.0.1:${server.address().port}/v5/index.html`;
    browser = await launch(chromium);
    for (const vp of VIEWPORTS) report.viewports[vp.name] = await runViewport(browser, report.url, vp, report.errors, report.shots);
    report.result = report.errors.length ? 'fail' : 'pass';
  } catch (e) {
    report.errors.push({ kind: 'runner', message: String(e && e.message || e).slice(0, 600) });
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) server.close();
  }
  fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify(report, null, 2) + '\n');
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  process.exitCode = report.result === 'pass' ? 0 : 1;
})();
