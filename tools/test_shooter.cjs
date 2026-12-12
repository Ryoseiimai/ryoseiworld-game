#!/usr/bin/env node
// v5/js/shooter.js の画面なしの部分（ボスの仕掛けの数値・武器の効き・きずな0での撃破時間）を Node だけで確かめる。
// 使い方: node tools/test_shooter.cjs   （--verbose で時間の表を細かく出す）
'use strict';
const path = require('path');
const shooterPath = path.join(__dirname, '..', 'v5', 'js', 'shooter.js');
const legacyShooter = require(shooterPath);
require(path.join(__dirname, '..', 'v5', 'data', 'words.js'));
globalThis.RYW.setMode('kids');
delete require.cache[require.resolve(shooterPath)];
const Shooter = require(shooterPath);
const sim = Shooter._sim;
const DT = 1 / 60;
const verbose = process.argv.includes('--verbose');
let failed = 0, passed = 0;
function check(name, cond, detail) {
  if (cond) { passed++; if (verbose) console.log('ok   ' + name); }
  else { failed++; console.log('FAIL ' + name + (detail !== undefined ? '  ' + JSON.stringify(detail) : '')); }
}
const IDLE = { ax: 0, ay: 0, dx: 0, dy: 0, skill: false, press: false, release: false };
function toPlay(w) { let n = 0; while (w.state === 'intro' && n++ < 1000) sim.step(w, DT, IDLE); return w; }
// Runs until the game clock moved by sec (hit-stop frames do not move the clock).
function run(w, sec, inp) { const end = w.t + sec - 1e-9; let guard = 0; while (w.t < end && guard++ < 1e6) sim.step(w, DT, typeof inp === 'function' ? inp(w) : (inp || IDLE)); }
function world(cfg) { return toPlay(sim.createWorld(Object.assign({ seed: 7 }, cfg))); }
function clearBullets(w) { w.eb = []; w.bugs = []; }

// R42 keeps every combat number; only names and brief visual explanations change.
check('words.jsなしでも旧名で動く', legacyShooter._sim.WEAPONS[0].name === 'フクの ひかりだま' && legacyShooter._sim.createWorld({}).p.hearts === 3);
check('新しい武器名8種（こどもモード）', sim.WEAPONS.map(w => w.name).join('|') === ['フク・ショット','クールダウン チップ','ベクトル チップ','あたりはんてい チップ','if バリア','ライフ+1 おにぎり','ホーミング レター','フクの チャージショット'].join('|'));
// SPEC_V7_MANABU.md 9・9.1: weapon names follow RYW.mode, so an adult-mode game session shows adult words here too.
globalThis.RYW.setMode('adult'); Shooter.syncWeaponNames();
// R474: おとなの武器名は語の間を詰める（こどもは空いたまま）
check('新しい武器名8種（おとなモード）', sim.WEAPONS.map(w => w.name).join('|') === ['フク・ショット','クールダウンチップ','ベクトルチップ','当たり判定チップ','ifバリア','ライフ+1おにぎり','ホーミングレター','フクのチャージショット'].join('|'));
globalThis.RYW.setMode('kids'); Shooter.syncWeaponNames();
globalThis.RYW.setMode('adult');
check('R122: おとなモードの待ち時間は「秒」で出す', Shooter.cooldownLabel() === sim.FIRE_INTERVAL.toFixed(2) + '→' + sim.RAPID_INTERVAL.toFixed(2) + '秒');
globalThis.RYW.setMode('kids');
check('R122: こどもモードの待ち時間は「びょう」のまま', Shooter.cooldownLabel() === Shooter.cooldownText());
check('クールダウンの実値を表示', Shooter.cooldownText() === sim.FIRE_INTERVAL.toFixed(2) + '→' + sim.RAPID_INTERVAL.toFixed(2) + ' びょう' && sim.WEAPONS[1].desc.includes(Shooter.cooldownText()));
(() => {
  const w = world({boss:'jibun',weapons:['twin','barrier']});
  w.p.fireCd = 0; sim.step(w, DT, IDLE); const first = w.vectorHint;
  check('初めて撃つとベクトルの矢印を0.5秒', !!first && Math.abs(first.until - w.t - .5) < 1e-9);
  const until = first.until; run(w,1); check('連射しても矢印の時間は延長しない', w.vectorHint.until === until && w.t > until);
  sim.hurt(w); check('if バリアの説明は0.6秒', Math.abs(w.ifUntil - w.t - .6) < 1e-9 && w.p.hearts === 3);
})();

// ---- 1. 5体のボスと背景 ----
const B = sim.BOSSES;
check('5体のボスがいる', ['bugking', 'kateino', 'hikaku', 'jibun', 'zero'].every(id => B[id]));
check('背景が仕様どおり', B.bugking.bg === 'bg_town' && B.kateino.bg === 'bg_minamo' && B.hikaku.bg === 'bg_neon' && B.jibun.bg === 'bg_tower' && B.zero.bg === 'bg_tower');
check('HPの節目の一行が4つずつある', ['bugking', 'kateino', 'hikaku'].every(id => [75, 50, 25, 0].every(t => B[id].lines.bursts[t])));
check('カテイノジジョウの親の本音（rpg.html と同じ）', B.kateino.lines.bursts[60] === undefined && B.kateino.lines.bursts[0] === '…すごいじゃない');
check('カテイノジジョウの でんたくが 右はしで 切れない（R209: 絵の右はしは中心から 145/281、ゆれ10と のけぞり5と よこの のびる 1.14 を足す）', B.kateino.x + 10 + 5 + 1.14 * B.kateino.drawH * 145 / 281 <= 540);
check('ゼロの みぎうでが 右はしで 切れない（R210: 絵の右はしは いちばん広いコマで中心から 166/330、ゆれ10と のけぞり5を足す。ゼロは よこに のびない）', B.zero.x + 10 + 5 + B.zero.drawH * 166 / 330 <= 540);
check('R210: ゼロの わの たまは 主人公が とどく所に 出ない（spawnX を通す）', /ring\(w, spawnX\(w, -30, 9\), b\.y,/.test(require('fs').readFileSync(shooterPath, 'utf8')));
check('ヒカクマオウの マントが 右はしで 切れない（R211: 絵の右はしは いちばん広いコマで中心から 168/326、ゆれ10と のけぞり5と よこの のびる 1.14 を足す）', B.hikaku.x + 10 + 5 + 1.14 * B.hikaku.drawH * 168 / 326 <= 540);
check('R211: ヒカクマオウの ほしの わも 主人公が とどく所に 出ない（spawnX を通す）', /ring\(w, spawnX\(w, -20, 10\), b\.y,/.test(require('fs').readFileSync(shooterPath, 'utf8')));
check('BUG KING の 攻撃の コマが 右はしで 切れない（R212: 絵の右はしは いちばん広いコマで中心から 171/288、ゆれ10と のけぞり5と よこの のびる 1.14 を足す）', B.bugking.x + 10 + 5 + 1.14 * B.bugking.drawH * 171 / 288 <= 540);

(() => {
  const w = sim.createWorld({ boss: 'kateino', lines: { intro: 'テスト', bursts: { 50: 'まんなか' } } });
  check('lines で台詞を上書きできる（残りは元のまま）', w.lines.intro[1] === 'テスト' && w.lines.intro[0] === 'カテイノジジョウ' && w.lines.bursts[50] === 'まんなか' && w.lines.bursts[75] === B.kateino.lines.bursts[75]);
  const z = sim.createWorld({ boss: 'zero', lines: { voices: [{ name: 'A', text: 'a', spirit: 'nao' }, { name: 'B', text: 'b', spirit: 'spirit:3' }] } });
  check('ゼロの こえ を差し替えられる', z.m.voices.length === 2 && z.m.voices[1].spirit === 'spirit:3');
  check('知らないボスは BUG KING', sim.createWorld({ boss: 'nanika' }).bossId === 'bugking');
})();

// ---- 2. 武器8種 ----
check('武器は8種', sim.WEAPONS.length === 8);
const all = sim.normalizeWeapons('all');
check('weapons=all で8種すべて', sim.WEAPONS.every(wp => all[wp.id]));
check('別名が通る（pierce/heart/tame）', (() => { const n = sim.normalizeWeapons(['pierce', 'heart', 'tame']); return n.rainbow && n.letter && n.charge && n.fuku; })());
check('知らない武器名は無視', Object.keys(sim.normalizeWeapons(['nanika'])).join() === 'fuku');

function shotsIn(cfg, sec) {
  const w = world(Object.assign({ boss: 'jibun' }, cfg)); // jibun: shots pass through, nothing is consumed
  w.stats.shots = 0; run(w, sec); return w;
}
const base = shotsIn({}, 2), rapid = shotsIn({ weapons: ['rapid'] }, 2), twin = shotsIn({ weapons: ['twin'] }, 2);
check('フクの ひかりだま: 2秒で10発前後', base.stats.shots >= 9 && base.stats.shots <= 11, base.stats.shots);
check('れんしゃ: 間隔が短くなる（1.35倍以上）', rapid.stats.shots >= base.stats.shots * 1.35, [rapid.stats.shots, base.stats.shots]);
check('2ほうこう: 3方向（3倍）', twin.stats.shots === base.stats.shots * 3, [twin.stats.shots, base.stats.shots]);
check('2ほうこう: 上下ななめの弾がある', twin.shots.some(s => s.vy < -100) && twin.shots.some(s => s.vy > 100));
(() => {
  const w = world({ boss: 'bugking', weapons: ['letter'] }); clearBullets(w);
  let homing = 0, turned = false;
  run(w, 2, w => { const h = w.shots.filter(s => s.kind === 'heart' && s.homing); homing = Math.max(homing, h.length); if (h.some(s => s.age > 0.2 && Math.abs(s.vy) < 200)) turned = true; return IDLE; });
  check('ハートの てがみ: 追いかけるハートが出る', homing >= 1 && turned, { homing, turned });
})();
(() => {
  const w = world({ boss: 'bugking', weapons: ['charge'] }); clearBullets(w);
  sim.step(w, DT, { ...IDLE, skill: true, press: true });
  run(w, 1.0, { ...IDLE, skill: true });
  sim.step(w, DT, { ...IDLE, release: true });
  const tiger = w.shots.find(s => s.kind === 'tiger');
  check('フクの ためうち: 0.9秒ためると大きな虎の弾', !!tiger && tiger.dmg >= 20 && tiger.r >= 40, tiger);
  const w2 = world({ boss: 'bugking', weapons: ['charge'] }); clearBullets(w2);
  sim.step(w2, DT, { ...IDLE, skill: true, press: true });
  run(w2, 0.3, { ...IDLE, skill: true });
  sim.step(w2, DT, { ...IDLE, release: true });
  check('ためが足りないと虎は出ない', !w2.shots.some(s => s.kind === 'tiger'));
  // tiger hits BUG KING once for 30
  const w3 = world({ boss: 'bugking', weapons: ['charge'] }); clearBullets(w3);
  const only = o => w => { w.p.fireCd = 99; w.m.blockT = 99; return o; }; // only the tiger
  const hp0 = w3.b.hp;
  sim.step(w3, DT, only({ ...IDLE, skill: true, press: true })(w3));
  run(w3, 1.0, only({ ...IDLE, skill: true }));
  w3.p.y = w3.b.y;
  sim.step(w3, DT, only({ ...IDLE, release: true })(w3));
  run(w3, 1.2, only(IDLE));
  check('虎の弾は1回だけ大ダメージ', hp0 - w3.b.hp >= 23 && hp0 - w3.b.hp <= 25, hp0 - w3.b.hp);
  sim.step(w3, DT, { ...IDLE, skill: true, press: true }); run(w3, 1.0, only({ ...IDLE, skill: true }));
  check('撃ったあと4秒は ためられない（フクが やすむ）', w3.p.charge < 0.5, w3.p.charge);
  sim.step(w3, DT, only({ ...IDLE, release: true })(w3));
})();
(() => {
  // にじいろ: shots go through a block, normal shots stop there
  function blockTest(weapons) {
    const w = world({ boss: 'jibun', weapons }); clearBullets(w);
    w.p.x = 100; w.p.y = 400; w.m.ballT = 99; w.m.makeAt = 999;
    sim.addBullet(w, { kind: 'block', x: 260, y: 394, vx: 0, vy: 0, hw: 17, hh: 17, hp: 99 });
    w.p.fireCd = 0; w.shots = [];
    run(w, 0.5, w => { w.m.ballT = 99; w.b.y = 700; return IDLE; });
    return w.shots.filter(s => s.x > 300).length;
  }
  check('ふつうの弾は砂嵐のブロックで止まる', blockTest([]) === 0);
  check('にじいろ: 敵の弾をつらぬく', blockTest(['rainbow']) > 0);
})();
(() => {
  const w = world({ boss: 'bugking', weapons: ['barrier'] });
  const h0 = w.p.hearts;
  sim.hurt(w);
  check('おまもりバリア: 1回目はハートが減らない', w.p.hearts === h0 && !w.p.barrier.up);
  w.p.inv = 0; sim.hurt(w);
  check('バリアが無いと減る', w.p.hearts === h0 - 1);
  clearBullets(w); run(w, sim.BARRIER_BACK + 0.2, w => { clearBullets(w); w.p.inv = 5; return IDLE; });
  check('バリアは15秒で戻る', w.p.barrier.up);
})();
check('てづくり おにぎり: ハート+1', world({ weapons: ['onigiri'] }).p.maxHearts === 4 && world({ hearts: 5, weapons: ['onigiri'] }).p.maxHearts === 6);
check('ハートは最初3', world({}).p.hearts === 3);
(() => {
  const w = world({ boss: 'bugking' });
  sim.hurt(w); sim.hurt(w);
  check('当たると1秒無敵（続けて当たっても1つだけ減る）', w.p.hearts === 2);
  run(w, 1.05, w => { clearBullets(w); return IDLE; });
  sim.hurt(w);
  check('1秒たつとまた当たる', w.p.hearts === 1);
  w.p.inv = 0; sim.hurt(w);
  check('ハート0で負け', w.state === 'lose');
})();
(() => {
  const w = world({ boss: 'bugking', options: 3 });
  check('options=3 で3体', w.options.length === 3);
  check('おともは最大3体', sim.normalizeOptions(['nao', 'code', 'search', 'paint']).length === 3);
  check('spirit:5 の形が使える', sim.normalizeOptions(['spirit:5'])[0].frame.join() === '1,1');
  clearBullets(w); w.stats.shots = 0;
  run(w, 2, w => { clearBullets(w); return IDLE; });
  check('おともが撃つ', w.stats.shots >= 20, w.stats.shots);
})();

// ---- 3. ボスごとの仕掛け ----
(() => {
  const w = world({ boss: 'bugking' });
  w.b.hp = w.b.maxHp * 0.49;
  run(w, 10, w => { w.p.inv = 5; return IDLE; });
  check('BUG KING: HP半分から広がる弾', w.stats.enemyBullets > 0 && w.eb.some(e => e.kind === 'orb') || w.b.phase2, w.eb.map(e => e.kind));
  const w2 = world({ boss: 'bugking' }); w2.b.hp = w2.b.maxHp * 0.49;
  let sawBug = false;
  run(w2, 12, w => { w.p.inv = 5; if (w.bugs.length) sawBug = true; return IDLE; });
  check('BUG KING: HP半分から小さいバグ', sawBug);
  const w3 = world({ boss: 'bugking' });
  run(w3, 10, w => { w.p.inv = 5; return IDLE; });
  check('BUG KING: 砂嵐のブロックをねらって撃つ', w3.stats.enemyBullets >= 3 && !w3.b.phase2);
})();
(() => {
  const w = world({ boss: 'kateino' });
  check('カテイノジジョウ: ふだんはダメージ半分', sim.dmgMult(w) === 0.5);
  check('とくぎは みせる', sim.skillMode(w) === 'show');
  sim.step(w, DT, { ...IDLE, skill: true, press: true });
  sim.step(w, DT, { ...IDLE, release: true });
  check('みせる で ダメージ2倍', sim.dmgMult(w) === 2);
  run(w, 9.5, w => { w.p.inv = 5; return IDLE; });
  check('9.5秒後も2倍', sim.dmgMult(w) === 2);
  run(w, 0.7, w => { w.p.inv = 5; return IDLE; });
  check('10秒で元にもどる', sim.dmgMult(w) === 0.5);
  check('すぐには もう一度 みせられない', sim.skillMode(w) === 'wait');
  run(w, sim.SHOW_COOLDOWN + 0.2, w => { w.p.inv = 5; return IDLE; });
  check('しばらくすると また みせられる', sim.skillMode(w) === 'show');
  const w2 = world({ boss: 'kateino' });
  let maxWall = 0, minGap = 1e9, bubbles = 0;
  let pushed = true;
  run(w2, 16, w => { w.p.inv = 5; maxWall = Math.max(maxWall, w.m.wall); const g = sim.gap(w); minGap = Math.min(minGap, g.bottom - g.top); bubbles = Math.max(bubbles, w.eb.filter(e => e.kind === 'bubble').length); if (w.p.y < g.top + 47) pushed = false; return { ...IDLE, ay: -1 }; });
  check('上と下から壁がせまる', maxWall >= 120 && minGap <= 470, { maxWall, minGap });
  check('壁がせまると主人公が押される（壁の中に入らない）', pushed);
  check('吹き出しの弾が来る', bubbles >= 1);
  const w3 = world({ boss: 'kateino' });
  w3.b.hp = w3.b.maxHp * 0.74; w3.p.y = w3.b.y;
  run(w3, 1, w => { w.p.inv = 5; return IDLE; });
  check('HPの節目で親の本音の一行', w3.b.shown[75] && (w3.burst || w3.burstQ[0] || {}).text === B.kateino.lines.bursts[75] || w3.burstQ.some(b => b.text === B.kateino.lines.bursts[75]) || (w3.burst && w3.burst.text === B.kateino.lines.bursts[75]));
  // R35: 吹き出しは画面の左端で切れずに はじける。上の かべ の名前は、台詞やお知らせと重ならない。
  const w4 = world({ boss: 'kateino' }); clearBullets(w4);
  sim.addBullet(w4, { kind: 'bubble', x: 140, y: 400, y0: 400, vx: -140, vy: 0, hw: 101, hh: 26, hp: 3, text: 'テストの ことば', amp: 0, freq: 2, ph: 0 });
  let minLeft = 1e9;
  run(w4, 1, w => { w.p.inv = 5; w.p.y = sim.PLAY_B - 70; w.eb.forEach(e => { if (e.kind === 'bubble') minLeft = Math.min(minLeft, e.x - e.hw); }); return IDLE; });
  check('吹き出しは左端で はじけて消える（文字が切れない）', !w4.eb.some(e => e.text === 'テストの ことば') && minLeft >= 0, minLeft);
  const w5 = world({ boss: 'kateino' });
  let cut = 0, labelOver = 0, labelSeen = 0;
  run(w5, 40, w => {
    w.p.inv = 5;
    w.eb.forEach(e => { if (e.kind === 'bubble' && e.x - e.hw < 0) cut++; });
    const L = sim.wallLabels(w);
    if (L.top) labelSeen++;
    if (L.top && (w.burst || w.toast)) labelOver++;
    return IDLE;
  });
  check('40秒の間、左端で切れた吹き出しが無い', cut === 0, cut);
  check('上の かべ の名前は、台詞やお知らせが出ている間は出ない', labelOver === 0 && labelSeen > 0, { labelOver, labelSeen });
  const w6 = world({ boss: 'kateino' }); w6.m.wall = 125; w6.stateT = 10; w6.burst = null; w6.burstQ = []; w6.toast = null;
  const l1 = sim.wallLabels(w6); w6.toast = { text: 'テスト', t: w6.t, dur: 2 };
  const l2 = sim.wallLabels(w6);
  check('お知らせが出ると上の かべ の名前が消え、下は残る', l1.top && l1.bottom && !l2.top && l2.bottom, { l1, l2 });
  w6.stateT = 1;
  check('うごき方の説明が出ている間は下の かべ の名前が出ない', !sim.wallLabels(w6).bottom);
})();
(() => {
  const w = world({ boss: 'hikaku' });
  check('ヒカクマオウ: はじめは1倍', sim.dmgMult(w) === 1);
  for (let i = 0; i < 5; i++) { w.p.inv = 0; sim.addBullet(w, { kind: 'number', x: w.p.x, y: w.p.y, vx: 0, vy: 0, hw: 30, hh: 20, hp: 3, text: '1い' }); sim.step(w, DT, IDLE); }
  check('数字のブロックで弾が弱くなる（3段まで）', w.m.down === 3, w.m.down);
  check('3段で0.4倍', Math.abs(sim.dmgMult(w) - 0.4) < 1e-9);
  check('数字ではハートは減らない', w.p.hearts === 3);
  sim.spawnPickup(w, 'pace'); const pk = w.pickups[w.pickups.length - 1]; pk.x = w.p.x; pk.y0 = w.p.y;
  sim.step(w, DT, IDLE);
  check('「じぶんの ペース」で1段もどる', w.m.down === 2);
  check('フクロウなしでは冠も1倍', sim.dmgMult(w, true) === sim.dmgMult(w, false));
  const wo = world({ boss: 'hikaku', options: ['search'] });
  check('サーチフクロウがいると冠は2倍', wo.hasOwl && sim.dmgMult(wo, true) === 2 && sim.dmgMult(wo, false) === 1);
  const wp = world({ boss: 'hikaku' }); let paced = false;
  run(wp, 14, w => { w.p.inv = 5; if (w.pickups.some(p => p.kind === 'pace')) paced = true; return IDLE; });
  check('「じぶんの ペース」の光が出る', paced);
  // R428: before any number hit, the pace light does not say 「1だん もどった」.
  const w0 = world({ boss: 'hikaku' }); sim.spawnPickup(w0, 'pace'); const pk0 = w0.pickups[w0.pickups.length - 1]; pk0.x = w0.p.x; pk0.y0 = w0.p.y;
  sim.step(w0, DT, IDLE);
  check('R428: 下がっていない時に拾うと「さがって いない」と出る', w0.m.down === 0 && w0.toast && w0.toast.text === sim.noticeText('paceKeep') && !/もどった/.test(w0.toast.text), w0.toast);
  const w1 = world({ boss: 'hikaku' }); w1.m.down = 1; sim.spawnPickup(w1, 'pace'); const pk1 = w1.pickups[w1.pickups.length - 1]; pk1.x = w1.p.x; pk1.y0 = w1.p.y;
  sim.step(w1, DT, IDLE);
  check('R428: 下がっている時は今までどおり「1だん もどった」', w1.m.down === 0 && w1.toast && w1.toast.text === sim.noticeText('pace'), w1.toast);
})();
(() => {
  const w = world({ boss: 'jibun', options: 2 }); w.m.ballT = 99; w.m.makeAt = 999;
  w.p.y = w.b.y; w.p.fireCd = 0;
  run(w, 1.5, w => { w.m.ballT = 99; return IDLE; });
  check('ジブン: 弾はすり抜ける', w.shots.some(s => s.ghost) && w.stats.hits === 0);
  for (let i = 0; i < 3; i++) sim.debugCollect(w);
  check('「つくる」を3つで勝ち', w.state === 'win' && w.m.made === 3);
  const w2 = world({ boss: 'jibun', options: 3 }); let blocked = 0;
  run(w2, 20, w => { w.p.inv = 5; blocked = w.events.filter(e => e === 'block').length; return IDLE; });
  check('守護霊が敵の弾を少し受け止める', w2.events.includes('block'));
  const w3 = world({ boss: 'jibun' }); let made = false;
  run(w3, 32, w => { w.p.inv = 5; if (w.pickups.some(p => p.kind === 'make')) made = true; return IDLE; });
  check('「つくる」の光が出る', made);
})();
(() => {
  const w = world({ boss: 'zero' });
  w.p.y = w.b.y; run(w, 2, w => { w.p.inv = 5; return IDLE; });
  check('ゼロ: 弾が効かない', w.b.hp === 0 && w.stats.hits === 0 && w.m.toldImmune);
  const n = w.m.voices.length;
  check('こえは6人', n === 6);
  for (let i = 0; i < n; i++) sim.debugCollect(w);
  check('全員つながると とくぎが みんなの こえ', w.m.ready && sim.skillMode(w) === 'voices' && w.m.connected.length === n);
  check('一言が流れる', w.tickers.length >= 1);
  sim.step(w, DT, { ...IDLE, skill: true, press: true });
  check('みんなの こえ で勝ち（ノイズが晴れる）', w.state === 'win');
  run(w, sim.winHold(w));
  check('最後まで進む', w.stateT >= 6);
})();

// ---- 3b. はじめて遊ぶ子どもが動き方を覚える間に負けない ----
(() => {
  const BOSSES5 = ['bugking', 'kateino', 'hikaku', 'jibun', 'zero'];
  BOSSES5.forEach(id => {
    const w = world({ boss: id });
    let firstHurt = null;
    run(w, 15, w => { if (firstHurt === null && w.stats.hurts > 0) firstHurt = w.playT; return IDLE; });
    check(`${id}: 何もしなくても 案内が出ている間（4.5秒）とその1秒あとまで当たらない`, firstHurt === null || firstHurt > 5.5, firstHurt);
    check(`${id}: 何もしなくても 15秒は負けない`, w.state === 'play', { state: w.state, hearts: w.p.hearts });
  });
  // after a hit, bullets close to the hero vanish and the next aimed shot waits
  const w = world({ boss: 'bugking' }); clearBullets(w);
  sim.addBullet(w, { kind: 'orb', x: w.p.x + 120, y: w.p.y, vx: 0, vy: 0, r: 9 });
  sim.addBullet(w, { kind: 'orb', x: w.p.x + 300, y: w.p.y, vx: 0, vy: 0, r: 9 });
  w.m.blockT = 0.1;
  sim.hurt(w); sim.step(w, DT, IDLE);
  const left = w.eb.filter(e => !e.dead);
  check('当たったあと 近くの弾は消え、遠くの弾は残る', left.length === 1 && left[0].x > w.p.x + 250, left.map(e => Math.round(e.x - w.p.x)));
  check('当たったあと 次のねらい撃ちは 点滅が終わるころまで来ない', w.m.blockT >= 1.2, w.m.blockT);
})();
(() => {
  // ためうち: a hit breaks the charge, holding the button starts it again after the short flinch
  const w = world({ boss: 'bugking', weapons: ['charge'] }); clearBullets(w);
  sim.step(w, DT, { ...IDLE, skill: true, press: true });
  run(w, 0.3, w => { clearBullets(w); return { ...IDLE, skill: true }; });
  sim.hurt(w);
  check('ためうち中に当たると ためが切れる', !w.p.charging && w.p.charge === 0);
  run(w, 0.7, w => { clearBullets(w); return { ...IDLE, skill: true }; });
  check('押したままなら またためはじめる', w.p.charging && w.p.charge > 0.1, { charging: w.p.charging, charge: w.p.charge });
})();
(() => {
  // guardians stay on screen even when the hero is at the left edge
  const w = world({ boss: 'jibun', options: 3 });
  let worst = 999;
  run(w, 3, w => { w.p.inv = 5; clearBullets(w); return { ...IDLE, ax: -1, ay: w.playT % 2 < 1 ? -1 : 1 }; });
  run(w, 2, w => { w.p.inv = 5; clearBullets(w); w.options.forEach(o => { worst = Math.min(worst, o.x); }); return { ...IDLE, ax: -1 }; });
  check('おともは 左はしでも 画面の中にいる', worst >= 30 - 1e-6 && w.p.x <= 45, { worst, px: w.p.x });
  const pos = w.options.map(o => [Math.round(o.x), Math.round(o.y)]);
  const apart = pos.every((a, i) => pos.every((b, j) => i === j || Math.hypot(a[0] - b[0], a[1] - b[1]) > 50));
  check('左はしでも おとも同士が重ならない', apart, pos);
})();
(() => {
  // lines that answer what the player just did come at once
  const w = world({ boss: 'kateino' });
  run(w, 0.3, w => { w.p.inv = 5; return IDLE; });
  check('はじめに ソラの ヒントが出ている', w.burst && w.burst.speaker === 'ソラ');
  sim.step(w, DT, { ...IDLE, skill: true, press: true }); sim.step(w, DT, { ...IDLE, release: true });
  run(w, 0.3, w => { w.p.inv = 5; return IDLE; });
  check('みせると すぐ「みせた！」が出る', w.burst && w.burst.text === B.kateino.lines.show[1], w.burst && w.burst.text);
  const w2 = world({ boss: 'kateino' });
  run(w2, 17, w => { w.p.inv = 5; return IDLE; });
  check('みせないでいると ソラが もう一度 教える', w2.burst && w2.burst.text === B.kateino.lines.hint2[1] || w2.burstQ.some(b => b.text === B.kateino.lines.hint2[1]), w2.burst && w2.burst.text);
  const j = world({ boss: 'jibun' });
  for (let i = 0; i < 3; i++) sim.debugCollect(j);
  run(j, 1, IDLE);
  const shown = [j.burst].concat(j.burstQ).filter(Boolean).map(b => b.text);
  check('ジブン: 勝ちの一行は 上の台詞には出さない（大きな字で1回だけ）', j.state === 'win' && !shown.includes(B.jibun.lines.win), shown);
})();

// ---- 4. 弾の量はハートが少ない時に少なめ ----
(() => {
  function count(h) { const w = world({ boss: 'bugking', god: true, seed: 3 }); w.b.hp = w.b.maxHp * 0.45; w.p.hearts = h; run(w, 60, w => { w.p.inv = 5; w.b.hp = Math.max(1, w.b.hp); return IDLE; }); return w.stats.enemyBullets; }
  const c3 = count(3), c1 = count(1);
  check('ハート1の弾は3のときの75%以下', c1 <= c3 * 0.75, { c3, c1 });
})();

// ---- R48/R49: a single clock, judgement, cheats and challenge ----
(() => {
  const w = world({boss:'bugking'}), t = sim.beatInfo(w);
  // No AudioContext exists in this test process: the fallback clock is live.
  w.shots = []; w.p.fireCd = 99; clearBullets(w);
  for (let i=0;i<24;i++) sim.step(w, DT, IDLE);
  check('音なしでもBPM150の1拍は0.4秒', Math.abs(w.beat.phase-t.phase-1)<1e-8 && Math.abs(w.beat.time-t.time-.4)<1e-8);
  const frozen = sim.beatInfo(w); w.paused=true;
  for (let i=0;i<60;i++) sim.step(w,DT,IDLE);
  check('一時停止で曲と判定の時計が止まる', JSON.stringify(frozen)===JSON.stringify(sim.beatInfo(w)));
  w.paused=false; w.hitstop=.1; sim.step(w,.05,IDLE);
  check('ヒットストップでも曲の拍はずれない', Math.abs(w.beat.phase-frozen.phase-.125)<1e-8);
  [0.74,0.49,0.24].forEach((hp,i)=>{
    w.b.hp=w.b.maxHp*hp; sim.step(w,DT,IDLE);
    check('HP節目でBPM+8: '+hp,w.beat.bpm===150+8*(i+1));
  });
  check('BPM表示は1秒',Math.abs(w.beat.tempoUntil-w.beat.time-1)<.02);
  const before=w.beat.phase; for(let i=0;i<60;i++)sim.step(w,DT,IDLE);
  check('加速後の時計はBPM174',Math.abs(w.beat.phase-before-174/60)<1e-8);
  check('同じ節目では二度加速しない',w.beat.bpm===174);
})();
for (const boss of Object.keys(B)) {
  const w=world({boss,god:true}); let seen=0, off=0;
  w.p.fireCd=999; w.p.inv=999;
  for(let i=0;i<1800;i++) {
    sim.step(w,DT,IDLE);
    for(const e of w.eb) if(!e.checked) { e.checked=true; seen++; if(Math.abs(e.bornBeat-Math.round(e.bornBeat))>w.beat.bpm/60*DT+.00001)off++; }
  }
  check(boss+': 攻撃が拍にそろう',seen>0&&off===0,{seen,off});
}
for(const offset of [-161,-81,-79,79,81,161]) {
  const w=world({boss:'bugking'}), j=sim.pressBeat(w,offset);
  const want=Math.abs(offset)<=80?'perfect':Math.abs(offset)<=160?'good':'miss';
  check(offset+'msの判定',j===want,j);
  check(offset+'msの威力',want==='miss'?w.shots.length===0:w.shots.at(-1).dmg===(want==='perfect'?4:2));
  check('同じ拍の連打では判定もコンボも増えない '+offset,sim.pressBeat(w,offset)===null&&w.beat.combo===(want==='miss'?0:1));
}
(() => {
  const learned=[], old=globalThis.RYW.learnQuiet; globalThis.RYW.learnQuiet=id=>learned.push(id);
  const w=world({boss:'bugking'}); w.p.inv=999;
  for(let i=0;i<8;i++){w.beat.phase=10+i;sim.pressBeat(w,0);}
  check('8コンボで4拍フィーバー',w.beat.combo===8&&w.beat.feverUntil-w.beat.phase===4);
  w.shots=[];w.p.fireCd=0;sim.step(w,DT,IDLE);
  check('フィーバーの自動弾は2倍で虹色',w.shots.some(s=>!s.beatShot&&s.dmg===2&&s.fever));
  w.beat.phase=w.beat.feverUntil;w.shots=[];w.p.fireCd=0;sim.step(w,DT,IDLE);
  check('4拍後は通常の自動弾',w.shots.some(s=>s.dmg===1&&!s.fever));
  sim.pressBeat(w,161);check('ミスでコンボ0・最高は残る',w.beat.combo===0&&w.beat.bestCombo===8);
  sim.setCombo(w,4);w.p.inv=0;sim.hurt(w);check('被弾でコンボ0',w.beat.combo===0);
  w.b.hp=w.b.maxHp*.2;sim.step(w,DT,IDLE);
  check('戦闘中の言葉は各1回だけquietで記録',learned.join(',')==='timing,combo,bpm',learned);
  globalThis.RYW.learnQuiet=old;
})();
(() => {
  const normal=world({}), slow=world({options:{cheats:{timescale:true}}});
  [normal,slow].forEach(w=>{w.hitstop=0;w.p.fireCd=999;w.p.inv=999;w.shots=[];sim.addBullet(w,{x:400,y:300,vx:-100,vy:0,r:9});});
  const phase=slow.beat.phase, time=slow.beat.time;
  for(let i=0;i<60;i++){sim.step(normal,DT,IDLE);sim.step(slow,DT,IDLE);}
  check('タイムスケールは弾を0.7倍',Math.abs(normal.eb[0].x-300)<1e-6&&Math.abs(slow.eb[0].x-330)<1e-6);
  check('タイムスケールは拍と判定の時計も0.7倍',Math.abs(slow.beat.time-time-.7)<1e-8&&Math.abs(slow.beat.phase-phase-1.75)<1e-8);
  const god=world({cheats:{godmode:true}});sim.hurt(god);
  check('ゴッドモードでライフは減らない',god.p.hearts===3&&god.stats.hurts===1);
  const wide=world({cheats:{widejudge:true}});
  check('はんていワイドで159msもパーフェクト',sim.pressBeat(wide,159)==='perfect');
  const wide2=world({boss:'jibun',cheats:{widejudge:true}});
  check('はんていワイドのグッド幅',sim.pressBeat(wide2,200)==='good');
  const boxes=world({cheats:{showhitbox:true}});sim.addBullet(boxes,{x:300,y:200,r:9,vx:0,vy:0});
  const rects=sim.hitboxes(boxes);
  check('見える当たり判定は主人公と弾の実際の大きさ',rects.length===2&&rects[0].width===sim.P_HIT_R*2&&rects[0].y===boxes.p.y-4-sim.P_HIT_R&&rects[1].width===18);
  check('4つのチートが結果に残る',[slow,god,wide,boxes].every(w=>sim.result(w).cheated)&&!sim.result(normal).cheated);
  const opts=['search'];opts.proto={jump:9};opts.cheats={widejudge:true};const legacy=world({options:opts});
  check('守護霊配列＋proto＋cheatsが共存',legacy.hasOwl&&legacy.settings.proto.jump===9&&legacy.cheats.widejudge);
})();
(() => {
  const fresh=sim.createWorld({seed:7,mode:'challenge'});
  check('ステージ1の開始からBPM表示が出る',fresh.beat.tempoUntil>fresh.beat.time,fresh.beat.tempoUntil);
  const w=world({mode:'challenge'});check('チャレンジの開始はBPM100・ライフ3',w.stage===1&&w.beat.bpm===100&&w.p.hearts===3);
  const hp=w.b.maxHp;w.p.hearts=1;sim.setCombo(w,12);sim.win(w);
  check('次のステージで姿・HP・BPM・ライフが変わる',w.stage===2&&w.bossId==='kateino'&&w.b.maxHp>hp&&w.beat.bpm===106&&w.p.hearts===2);
  check('ステージを越えてコンボとスコアを保持',w.beat.bestCombo===12&&w.score===1000);
  [4,5,6,10,20,100].forEach(n=>{
    sim.setStage(w,n); check('stage '+n+' のテンポと姿',w.beat.bpm===Math.min(220,100+6*(n-1))&&w.bossId===Object.keys(B)[(n-1)%5]&&!w.def.immune&&!w.def.through);
  });
  [1,10,20].forEach(n=>{
    const c=world({mode:'challenge',startStage:n,god:true});c.p.fireCd=999;c.p.inv=999;let seen=[];
    for(let i=0;i<900;i++){sim.step(c,DT,IDLE);for(const e of c.eb)if(!e.checked){e.checked=true;seen.push(e.bornBeat);}}
    const sub=n>=20?4:n>=10?2:1, tolerance=c.beat.bpm/60*DT+.0001;
    check('stage '+n+' の'+sub+'分割攻撃',seen.length>0&&seen.every(p=>Math.abs(p-Math.round(p*sub)/sub)<=tolerance)&& (sub===1||seen.some(p=>Math.abs(p-Math.round(p))>.15)),seen.slice(0,8));
  });
  w.god=false;w.p.inv=0;sim.debugSetHearts(w,1);sim.hurt(w);
  const r=sim.result(w);check('チャレンジはライフ0で終了結果',w.state==='lose'&&r.stage===100&&r.bestCombo===12&&r.score===1000&&!r.cheated);
})();
(() => {
  const Proto=require('../v5/js/proto.js');let mini=null;
  const w=world({boss:'kateino',options:{proto:{v:1,jump:9}}});
  w.openPlaytest=done=>{mini=Proto._sim.createSession({mode:'playtest',state:w.settings.proto,onDone:done});};
  sim.step(w,DT,{...IDLE,press:true,skill:true});const frozen=sim.beatInfo(w), play=w.playT;
  check('とくぎで保存したプロトタイプを開く',mini&&mini.state.jump===9&&w.playtest.phase==='game'&&sim.dmgMult(w)===.5);
  for(let i=0;i<119;i++){sim.step(w,DT,IDLE);mini.advance(DT);}
  check('2秒間はボス戦とビートが停止',w.playT===play&&w.beat.phase===frozen.phase&&w.playtest.phase==='game');
  mini.advance(DT);check('2秒のあと「……たのしい」の段階',w.playtest.phase==='reaction'&&sim.dmgMult(w)===.5);
  w.paused=true;sim.step(w,2,IDLE);check('感想の一行も一時停止に従う',w.playtest.left===1);w.paused=false;
  for(let i=0;i<61;i++)sim.step(w,DT,IDLE);
  check('感想のあと、元のひびと10秒2倍',!w.playtest&&sim.dmgMult(w)===2&&Math.abs(w.m.crackUntil-w.playT-10)<.02);
  const fallback=world({boss:'kateino'});sim.step(fallback,DT,{...IDLE,press:true});
  check('Protoが無い時は元のみせる',sim.dmgMult(fallback)===2&&!fallback.playtest);
})();

// Tempo changes should raise the challenge difficulty, not shorten its target beat count.
for(const stage of [1,10,20,30]) for(const rhythm of [false,true]) {
  const w=world({mode:'challenge',startStage:stage}), t=w.beat.time, bpm=w.beat.bpm;let frames=0;
  while(w.stage===stage&&frames++<10000) {
    w.p.inv=999;w.p.x=240;w.p.y=w.b.y+w.def.bodyDY;
    const beat=rhythm&&Math.round(w.beat.phase)>w.beat.lastPress&&Math.abs(w.beat.phase-Math.round(w.beat.phase))<.03;
    sim.step(w,DT,{...IDLE,beat});
  }
  const beats=(w.beat.time-t)*bpm/60;
  check('challenge '+stage+': '+(rhythm?'ビートなら約24拍':'自動なら約60拍'),w.stage===stage+1&&beats>(rhythm?19:54)&&beats<(rhythm?29:66),beats);
}

// ---- 5. きずな0での撃破時間（ボットが遊ぶ） ----
// A careful player: every 0.1 s it scores 9 moves against where the bullets will be, then heads for the boss
// (or the light to pick up). It reacts no faster than a person tapping, so the hit count is a rough difficulty number.
function bot(memo, kid) {
  const SP = 340, R = 11, THINK = kid ? 0.22 : 0.1, LOOK = kid ? 7 : 12, JITTER = kid ? 150 : 60;
  function near(e, tt) {
    const ex = e.x + e.vx * tt;
    const ey = e.kind === 'bubble' ? e.y0 + Math.sin((e.age + tt) * e.freq + e.ph) * e.amp : e.y + e.vy * tt;
    return [ex, ey];
  }
  function gapTo(e, ex, ey, px, py) {
    if (e.r) return Math.hypot(ex - px, ey - py) - e.r;
    const nx = Math.max(ex - e.hw, Math.min(px, ex + e.hw)), ny = Math.max(ey - e.hh, Math.min(py, ey + e.hh));
    return Math.hypot(nx - px, ny - py);
  }
  return function (w) {
    const p = w.p, d = w.def, g = sim.gap(w);
    memo.aimT = (memo.aimT || 0) - DT;
    if (memo.aimT <= 0) { memo.aimT = 0.35; memo.aimY = w.b.y + d.bodyDY + (d.crown && w.hasOwl ? d.crown[1] - d.bodyDY : 0) + (memo.rng() - 0.5) * JITTER; }
    let gx = 170, gy = memo.aimY;
    const pk = w.pickups[0];
    if (pk && pk.x < 600) { gx = Math.min(300, Math.max(60, pk.x - 10)); gy = pk.y; }
    memo.thinkT = (memo.thinkT || 0) - DT;
    if (memo.thinkT <= 0) {
      memo.thinkT = THINK;
      let best = null, bestScore = Infinity;
      for (const ax of [-1, 0, 1]) for (const ay of [-1, 0, 1]) {
        let danger = 0;
        for (let k = 1; k <= LOOK; k++) {
          const tt = k * 0.05;
          const px = Math.max(44, Math.min(330, p.x + ax * SP * tt)), py = Math.max(g.top + 48, Math.min(g.bottom - 48, p.y + ay * SP * tt)) - 4;
          for (const e of w.eb) { const [ex, ey] = near(e, tt); const gp = gapTo(e, ex, ey, px, py) - R; if (gp < 10) danger += (10 - gp) / k; }
          for (const b of w.bugs) { const gp = Math.hypot(b.x - 118 * tt - px, b.y - py) - b.r - R; if (gp < 10) danger += (10 - gp) / k; }
        }
        const fx = Math.max(44, Math.min(330, p.x + ax * SP * 0.15)), fy = p.y + ay * SP * 0.15;
        const score = danger * 50 + Math.hypot(fx - gx, (fy - gy) * 1.5) * 0.05;
        if (score < bestScore) { bestScore = score; best = [ax, ay]; }
      }
      memo.move = best;
    }
    const mode = sim.skillMode(w);
    let press = false, release = false, skill = false;
    if (mode === 'show' || mode === 'voices') { press = true; release = true; }
    else if (w.weapons.charge) {
      memo.chargeT = (memo.chargeT || 0) + DT;
      if (memo.chargeT > 4) { skill = true; press = !memo.holding; memo.holding = true; if (memo.chargeT > 5.1) { skill = false; release = true; memo.holding = false; memo.chargeT = 0; } }
    }
    return { ax: memo.move[0], ay: memo.move[1], dx: 0, dy: 0, skill, press, release };
  };
}
function fight(boss, cfg, kid) {
  const w = sim.createWorld(Object.assign({ boss, seed: 11, god: true }, cfg || {}));
  const memo = { rng: (() => { let a = 99; return () => (a = (a * 16807) % 2147483647) / 2147483647; })() };
  const input = bot(memo, kid);
  let real = 0;
  let downSum = 0;
  while (w.state !== 'win' && real < 400) { const inp=w.state === 'play' ? input(w) : {...IDLE}; if(cfg&&cfg.beatBot&&w.state==='play'&&Math.round(w.beat.phase)>w.beat.lastPress&&Math.abs(w.beat.phase-Math.round(w.beat.phase))*60/w.beat.bpm<.02)inp.beat=true; sim.step(w, DT, inp); real += DT; if (w.bossId === 'hikaku') downSum += w.m.down * DT; }
  return { boss, win: w.state === 'win', play: Math.round(w.playT), real: Math.round(real), hurts: w.stats.hurts, hitRate: w.stats.shots ? Math.round(w.stats.hits / w.stats.shots * 100) : 0, down: w.bossId === 'hikaku' ? Math.round(downSum / Math.max(1, real) * 100) / 100 : undefined };
}
const rows = ['bugking', 'kateino', 'hikaku', 'jibun', 'zero'].map(id => fight(id));
const fullRows = ['bugking', 'kateino', 'hikaku', 'jibun', 'zero'].map(id => fight(id, { weapons: 'all', options: 3 }));
// A less careful player (thinks every 0.22 s, looks less far ahead, aims loosely). Hearts never run out here,
// so the hit count shows how many hearts such a player would need.
const kidRows = ['bugking', 'kateino', 'hikaku', 'jibun', 'zero'].map(id => fight(id, {}, true));
console.log('ゆっくりめの人のボット（きずな0）: ' + kidRows.map(r => `${r.boss} ${r.real}秒(当たり${r.hurts}回)`).join(' / '));
kidRows.forEach(r => check(`ゆっくりめでも ${r.boss} は4分以内に終わる`, r.win && r.real <= 240, r));
console.log('きずな0（武器なし・おとも0）のボット: ' + rows.map(r => `${r.boss} ${r.real}秒(当たり${r.hurts}回)`).join(' / '));

console.log('武器ぜんぶ＋おとも3のボット: ' + fullRows.map(r => `${r.boss} ${r.real}秒(当たり${r.hurts}回)`).join(' / '));
rows.forEach(r => check(`きずな0で ${r.boss} に勝てる（2〜3分）`, r.win && r.real >= 120 && r.real <= 190, r));
fullRows.forEach((r, i) => check(`きずなを上げると ${r.boss} が楽になる`, r.win && (r.real <= rows[i].real || ['jibun', 'zero'].includes(r.boss)) && r.hurts <= rows[i].hurts + 3, [r, rows[i]]));
// The scripted bosses do not get faster with weapons, but the guardians take bullets for you (ジブン).
check('ジブン: おともがいると当たる回数が減る', fullRows[3].hurts <= rows[3].hurts, [fullRows[3].hurts, rows[3].hurts]);

const rhythmRows=['bugking','kateino','hikaku'].map(id=>fight(id,{beatBot:true}));
console.log('ビートを押すボット: '+rhythmRows.map(r=>r.boss+' '+r.real+'秒').join(' / '));
rhythmRows.forEach((r,i)=>check(r.boss+': ビートで押すと自動だけより早い',r.win&&r.real<rows[i].real*.8,[r,rows[i]]));

// ---- 6. タメ→のび→つぶれ・当たり判定・危ないごほうび（VID4） ----
(() => {
  const w = world({ boss: 'bugking' });
  check('移動を始めると のび が入る', (() => { sim.step(w, DT, { ax: 1, ay: 0, dx: 0, dy: 0 }); return w.p.sqT > 0 && w.p.sqSign === 1; })());
  run(w, 0.2, { ax: 1, ay: 0, dx: 0, dy: 0 }); check('のびは時間で消える', w.p.sqT === 0);
  sim.step(w, DT, { ax: 0, ay: 0, dx: 0, dy: 0 });
  check('止まると つぶれ が入る', w.p.sqT > 0 && w.p.sqSign === -1);
  run(w, 0.2, { ax: 0, ay: 0, dx: 0, dy: 0 });
  sim.hurt(w);
  check('被弾すると つぶれ が入る', w.p.sqT > 0 && w.p.sqSign === -1);
  const sNeutral = sim.squashScale({ sqT: 0 });
  check('タメが無ければ拡大縮小は1倍', sNeutral.sx === 1 && sNeutral.sy === 1);
  const sStretch = sim.squashScale({ sqT: 0.06, sqDur: 0.12, sqSign: 1 });
  check('のび中はたてに伸びてよこが細い', sStretch.sy > 1 && sStretch.sx < 1);
  const sSquash = sim.squashScale({ sqT: 0.06, sqDur: 0.12, sqSign: -1 });
  check('つぶれ中はたてに縮んでよこが太い', sSquash.sy < 1 && sSquash.sx > 1);
})();
(() => {
  const w = world({ boss: 'bugking' });
  w.b.tell = 0; w.b.tellSquashed = false;
  w.b.tell = 0.99; sim.step(w, DT, IDLE);
  check('タメが山場に来るとボスにも のび が入る', w.b.sqT > 0 && w.b.sqSign === 1);
})();
check('主人公の当たり判定は見た目(P_R=11)より小さい', sim.P_HIT_R < 11 && Math.abs(sim.P_HIT_R - 11 * 0.7) < 1e-9);
// R465: the partner's lines use the name the player chose (the word card on the same screen already does).
{
  for (const [boss, aiName] of [['kateino', 'ほし'], ['hikaku', '  ほし '], ['bugking', '']]) {
    const w = sim.createWorld({ seed: 7, boss, aiName, lines: { intro: ['ソラ', 'いっしょに なおそう！'] } }), got = [];
    let n = 0; while (n++ < 60 * 30) { sim.step(w, DT, IDLE); if (w.burst && got[got.length - 1] !== w.burst) got.push(w.burst); }
    const who = got.map(b => b.speaker);
    check('ボス戦の台詞の名前が付けた名前になる: ' + boss, who.includes(aiName.trim() || 'ソラ') && (!aiName.trim() || !who.includes('ソラ')), who);
  }
}
(() => {
  // 弾のすぐそばに当たっても、見た目の大きさならアウトだが、小さくした実際の判定ならまだ大丈夫な距離を確かめる
  const w = world({ boss: 'bugking' });
  clearBullets(w);
  w.p.x = 200; w.p.y = 200; w.p.inv = 0;
  sim.addBullet(w, { kind: 'orb', x: 200 + 11 + 6, y: 200, vx: 0, vy: 0, r: 9 });
  const heartsBefore = w.p.hearts;
  sim.step(w, DT, IDLE);
  check('見た目より小さい当たり判定のおかげで際どい弾をすり抜けられる', w.p.hearts === heartsBefore);
})();
(() => {
  const w = world({ boss: 'bugking' });
  clearBullets(w);
  w.rng = () => 0; // 常に「近くに出す」側・「先頭の弾を選ぶ」側を通す
  sim.addBullet(w, { kind: 'orb', x: 300, y: 500, vx: 0, vy: 0, r: 9 });
  sim.spawnPickup(w, 'pace');
  const pk = w.pickups[w.pickups.length - 1];
  check('ごほうびが敵の弾の近くに出ることがある', Math.abs(pk.y - 500) <= 30);
  w.rng = () => 0.99; // 常に「近くに出さない」側を通す
  sim.spawnPickup(w, 'pace');
  const pk2 = w.pickups[w.pickups.length - 1];
  check('近くに出さない時は弾と無関係な場所に出る', Math.abs(pk2.y - 500) > 30 || pk2.y !== pk.y);
})();

// Exercise the public browser adapter without launching a browser or adding a dependency.
// AudioContext and RAF have separate clocks so an accidental return to frame-time music fails.
async function browserAdapterChecks() {
  const fs=require('node:fs'),vm=require('node:vm');
  const drawn=[], tones=[], frames=new Map(), sources=[];let fid=0, now=0, fakeFetch=async()=>({ok:false}), decoded={};
  function events(o){o.events={};o.addEventListener=(k,f)=>(o.events[k]||(o.events[k]=[])).push(f);o.removeEventListener=(k,f)=>o.events[k]=(o.events[k]||[]).filter(x=>x!==f);o.fire=(k,extra={})=>{const e={type:k,target:o,preventDefault(){},stopPropagation(){},stopImmediatePropagation(){},...extra};for(const f of o.events[k]||[])f(e);};return o;}
  function canvasContext(){const c={font:'24px sans-serif',measureText(t){return{width:[...String(t)].reduce((a,ch)=>a+(ch.charCodeAt(0)<128?.58:1),0)*(parseFloat(this.font.match(/([\d.]+)px/)?.[1])||24)};},fillText(t,x,y){drawn.push({text:t,x,y,font:this.font});},beginPath(){this._pts=[];},moveTo(x,y){(this._pts||(this._pts=[])).push([x,y]);},arc(x,y,r){(this._pts||(this._pts=[])).push([x-r,y-r],[x+r,y+r]);},lineTo(x,y){(this._pts||(this._pts=[])).push([x,y]);},fill(){const p=this._pts||[];if(p.length)drawn.push({fill:String(this.fillStyle),top:Math.min(...p.map(q=>q[1])),bottom:Math.max(...p.map(q=>q[1])),left:Math.min(...p.map(q=>q[0])),right:Math.max(...p.map(q=>q[0]))});},createLinearGradient(){return{addColorStop(){}};},createRadialGradient(){return{addColorStop(){}};},createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)};}};return new Proxy(c,{get:(t,k)=>k in t?t[k]:()=>{}});}
  class El {
    constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.style={};this.className='';this.hidden=false;this.attrs={};events(this);}
    appendChild(c){c.parentNode=this;this.children.push(c);return c;}
    removeChild(c){this.children=this.children.filter(x=>x!==c);c.parentNode=null;}
    remove(){if(this.parentNode)this.parentNode.removeChild(this);}
    replaceChildren(...kids){this.children=[];kids.forEach(c=>this.appendChild(c));}
    setAttribute(k,v){this.attrs[k]=v;if(k==='class')this.className=v;}
    getAttribute(k){return this.attrs[k];}
    focus(){doc.activeElement=this;}
    setPointerCapture(){}
    getContext(){return this.ctx||(this.ctx=canvasContext());}
    getBoundingClientRect(){return{left:0,top:0,right:540,bottom:960,width:540,height:960};}
    matches(s){if(s==='button[data-choice]')return this.tagName==='BUTTON'&&this.attrs['data-choice'];return s[0]==='.'?this.className.split(' ').includes(s.slice(1)):this.tagName===s.toUpperCase();}
    closest(s){return this.matches(s)?this:this.parentNode?.closest(s);}
    querySelectorAll(s){const parts=s.split(' ');const all=[];const walk=n=>{for(const c of n.children){if(c.matches(parts.at(-1))&&(parts.length===1||c.parentNode?.closest(parts[0])))all.push(c);walk(c);}};walk(this);return all;}
    querySelector(s){return this.querySelectorAll(s)[0]||null;}
    set innerHTML(html){this.children=[];const stack=[this];for(const m of html.matchAll(/<([^>]+)>/g)){const token=m[1];if(token[0]==='/'){stack.pop();continue;}const el=new El(token.split(/\s/)[0]);for(const a of token.matchAll(/([\w-]+)="([^"]*)"/g))el.setAttribute(a[1],a[2]);el.hidden=/\bhidden\b/.test(token);stack.at(-1).appendChild(el);stack.push(el);}}
  }
  const doc=events({hidden:false,currentScript:{src:'https://test.invalid/v5/js/shooter.js'},createElement:t=>new El(t)});
  doc.body=new El('body');doc.head=new El('head');doc.querySelector=s=>doc.body.querySelector(s);
  class Audio {
    constructor(){this.currentTime=0;this.state='running';this.sampleRate=1000;Audio.instances.push(this);}
    resume(){this.state='running';return Promise.resolve();} suspend(){this.state='suspended';return Promise.resolve();}close(){this.state='closed';return Promise.resolve();}
    createGain(){const g={value:0,ramps:[],setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(v,t){g.ramps.push({v,t});},cancelScheduledValues(){}};return{gain:g,connect(){}};}
    createBuffer(){return{getChannelData:()=>new Float32Array(500)};}
    createOscillator(){const n={frequency:{setValueAtTime(f){n.freq=f;},exponentialRampToValueAtTime(){}},connect(){},start(at){tones.push({at,freq:n.freq,type:n.type});},stop(){},disconnect(){}};return n;}
    createBufferSource(){const c=this,n={connect(g){n.out=g;},start(at,offset){if(n.buffer&&n.buffer.url){n.at=at;n.offset=offset;n.now=c.currentTime;n.beat=win.__shooter.debugBeat();sources.push(n);}},stop(at){n.stoppedAt=at==null?c.currentTime:at;}};return n;}
    decodeAudioData(bytes,ok,fail){const d=decoded[bytes.url];if(!(d>0)){fail?.(Error('decode'));return Promise.reject(Error('decode'));}const b={duration:d,url:bytes.url};ok?.(b);return Promise.resolve(b);}
    createBiquadFilter(){return{frequency:{value:0},connect(){}};}
  }
  Audio.instances=[];
  const win=events({document:doc,console,URL,location:{href:'https://test.invalid/v5/'},innerWidth:540,innerHeight:960,devicePixelRatio:1,
    performance:{now:()=>now},AudioContext:Audio,requestAnimationFrame:f=>{frames.set(++fid,f);return fid;},cancelAnimationFrame:id=>frames.delete(id),
    setTimeout:()=>0,fetch:(...a)=>fakeFetch(...a),Image:class{set src(v){queueMicrotask(()=>this.onerror?.());}}});
  win.window=win;const ctx=vm.createContext(win);
  for(const f of ['v5/data/words.js','v5/js/proto.js','v5/js/shooter.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),ctx);
  const R=win.RYW;let audioOn=false,paused=[] ,resumed=[],changed=[];
  const platform={isAudioEnabled:()=>audioOn,onPause:f=>paused.push(f),onResume:f=>resumed.push(f),onAudioChange:f=>changed.push(f)};
  async function ready(){for(let i=0;i<40;i++)await Promise.resolve();}
  function tick(ms,ams=ms){now+=ms;Audio.instances.forEach(a=>{if(a.state==='running')a.currentTime+=ams/1000;});const queue=[...frames.values()];frames.clear();for(const f of queue)f(now);}
  async function advance(sec){for(let i=0;i<Math.ceil(sec*60);i++){tick(1000/60);await ready();}}
  const learned=[],cards=[];R.learnQuiet=id=>learned.push(id);R.prepareBossWords=ids=>{cards.push(ids.slice());return [];};
  let ended=null,won=null;
  let handle=R.Shooter.start({boss:'bugking',platform,options:{cheats:{timescale:true}},onWin:r=>won=r});await ready();await advance(4);
  check('公開入口はbeat/notesを最初の2語にする',cards[0].slice(0,2).join(',')==='beat,notes');
  const before=win.__shooter.debugBeat();await advance(1);const after=win.__shooter.debugBeat();
  check('公開入口は音オフでもビートが進む',Math.abs(after.time-before.time-.7)<.001);
  paused.forEach(f=>f());const hold=win.__shooter.debugBeat();win.fire('keydown',{code:'KeyZ'});doc.querySelector('.rs-beat').fire('pointerdown');await advance(1);
  check('公開入口のpauseは入力と時計を止める',win.__shooter.debugBeat().time===hold.time&&win.__shooter.debugBeat().combo===0);
  resumed.forEach(f=>f());await advance(.1);check('pause中のビートが復帰後に発射されない',win.__shooter.debugBeat().combo===0);
  audioOn=true;changed.forEach(f=>f(true));win.fire('keydown',{code:'ArrowUp'});tick(1000/60);win.fire('keyup',{code:'ArrowUp'});
  const at=win.__shooter.debugBeat();for(let i=0;i<30;i++)tick(1000/60,1000/30);
  check('音ありではRAFではなくAudioContextの時刻が進む',Math.abs(win.__shooter.debugBeat().time-at.time-.7)<.001);
  const p0=win.__shooter.player;doc.querySelector('.rs-beat').fire('pointerdown',{pointerId:1});tick(1000/60);
  check('ビートボタンでは主人公が移動しない',JSON.stringify(win.__shooter.player)===JSON.stringify(p0));
  const startTone=tones.length;await advance(2);const bass=tones.slice(startTone).filter(t=>t.type==='triangle'&&t.freq<300);
  check('musicTickはタイムスケール込みの半拍間隔',bass.length>=5&&bass.slice(1).every((t,i)=>Math.abs(t.at-bass[i].at-30/150/.7)<.025),bass.map(t=>t.at));
  win.__shooter.debugSetBossHp(280);await advance(.1);const fastStart=tones.length;await advance(2);const fast=tones.slice(fastStart).filter(t=>t.type==='triangle'&&t.freq<300);
  check('BPMが上がると曲の間隔も縮む',win.__shooter.debugBeat().bpm===158&&fast.length>=5&&fast.slice(1).every((t,i)=>Math.abs(t.at-fast[i].at-30/158/.7)<.025));
  const shotStart=tones.length;await advance(1.5);const shots=tones.slice(shotStart).filter(t=>t.type==='sine'&&t.freq>900&&t.freq<1150);
  check('FUN-VID2: れんしゃのピュン音は毎回ピッチが少し変わる',shots.length>=3&&new Set(shots.map(t=>t.freq)).size>1&&shots.every(t=>t.freq>=1040*0.93&&t.freq<=1040*1.07),shots.map(t=>t.freq));
  const bulletsBefore=win.__shooter.bullets;const tellSamples=[];
  for(let i=0;i<400;i++){tick(1000/60);await ready();tellSamples.push(win.__shooter.bossTell);if(win.__shooter.bullets>bulletsBefore)break;}
  check('FUN-VID3: タメ(発射前の予告)は発射が近づくほど強くなる',tellSamples[0]<0.5&&Math.max(...tellSamples)>0.7,tellSamples);
  win.__shooter.debugWin();await advance(7);check('onWinにcheatedが入る',won&&won.cheated===true&&handle.state==='closed');
  // R242: the entrance lines said the board floated while the hero still stood on the ground; they now wait for the rise.
  // R426: these checks read the kids words of the band, so they pin kids mode; the adult words are checked below (R426).
  const modeBeforeIntro=R.mode;R.setMode('kids');
  {handle=R.Shooter.start({boss:'kateino',platform});await ready();drawn.length=0;await advance(.3);
   const early=drawn.some(d=>d.text==='キックボードが うかんだ！');
   drawn.length=0;await advance(.5);const late=drawn.some(d=>d.text==='キックボードが うかんだ！');
   check('R242: 登場の2行は主人公が浮く('+R.Shooter._sim.INTRO.riseT+'秒)前には出ず、浮いた後に出る',!early&&late&&R.Shooter._sim.INTRO.riseT===0.45,{early,late});
   handle.stop();}
  // R290: on a phone the lines were up while the hero still stood on the road (it rose from 0.5 s over 1.1 s). Now the first frame
  // with the lines has the hero at least a quarter of the way up, and the rise is done before the lines go away.
  {handle=R.Shooter.start({boss:'bugking',platform});await ready();const y0=win.__shooter.player.y;let firstY=null,steps=0;
   while(firstY===null&&steps++<120){drawn.length=0;tick(1000/60);await ready();if(drawn.some(d=>d.text==='キックボードが うかんだ！'))firstY=win.__shooter.player.y;}
   const I=R.Shooter._sim.INTRO;await advance(I.riseT+I.riseDur+.05-I.linesT);const topY=win.__shooter.player.y,endY=Math.round((116+826)/2+40);
   check('R290: 「うかんだ！」が出た時、主人公はもう4分の1以上浮いていて、字が消える前に浮き終わる',firstY!==null&&y0-firstY>=(y0-endY)/4&&Math.abs(topY-endY)<=1&&I.riseT+I.riseDur<I.textEnd,{y0,firstY,topY,endY});
   handle.stop();}
  // R75: the entrance lines sit on a dark plate, so they stay readable over the bright neon city.
  drawn.length=0;handle=R.Shooter.start({boss:'hikaku',platform});await ready();await advance(1.2);
  {const l1=drawn.filter(d=>d.text==='フクの ちからで').at(-1),l2=drawn.filter(d=>d.text==='キックボードが うかんだ！').at(-1);
   const plate=l1&&l2&&drawn.filter(d=>d.fill&&/^rgba\(8,14,34/.test(d.fill)).find(d=>d.top<=l1.y-15&&d.bottom>=l2.y+15&&d.left<=l2.x-180&&d.right>=l2.x+180);
   check('R75: 登場の2行の後ろに暗い下じきがある',!!plate,{l1,l2});}
  // R426: the entrance band is a screen notice, so adult mode reads it in kanji; kids keep the kana.
  {handle.stop();R.setMode('adult');drawn.length=0;handle=R.Shooter.start({boss:'hikaku',platform});await ready();await advance(1.2);
   const a1=drawn.filter(d=>d.text==='フクの力で').at(-1),a2=drawn.filter(d=>d.text==='キックボードが浮かんだ！').at(-1),kana=drawn.some(d=>d.text==='キックボードが うかんだ！');
   const plate=a1&&a2&&drawn.filter(d=>d.fill&&/^rgba\(8,14,34/.test(d.fill)).find(d=>d.top<=a1.y-15&&d.bottom>=a2.y+15&&d.left<=a2.x-180&&d.right>=a2.x+180);
   check('R426: おとなモードでは登場の2行が「フクの力で／キックボードが浮かんだ！」で、暗い下じきの上に出る',!!(a1&&a2&&plate)&&!kana,{a1,a2,kana});
   handle.stop();R.setMode(modeBeforeIntro);drawn.length=0;handle=R.Shooter.start({boss:'hikaku',platform});await ready();await advance(1.2);}
  // R480: ライフ sat at the hearts' top edge and read like a superscript; its middle now lines up with the hearts' middle (within 3px).
  {const life=drawn.filter(d=>d.text==='ライフ').at(-1),hearts=drawn.filter(d=>(d.fill==='#ff5c7a'||d.fill==='rgba(255,255,255,0.08)')&&d.top>=826&&d.top<860);
   const mid=hearts.length?(Math.min(...hearts.map(d=>d.top))+Math.max(...hearts.map(d=>d.bottom)))/2:NaN;
   check('R480: 「ライフ」の高さがハートの真ん中にそろう',!!life&&hearts.length>0&&Math.abs(life.y-mid)<=3&&life.y>826+24,{y:life&&life.y,mid});}
  // R453: the boss-fight hearts had no name and read like the きずな ♥. R497: ライフ now sits left of them at x 22 (like 武器 on the next row), the hearts start after it and stop before the skill button (left 338).
  {const life=drawn.filter(d=>d.text==='ライフ').at(-1),hearts=drawn.filter(d=>(d.fill==='#ff5c7a'||d.fill==='rgba(255,255,255,0.08)')&&d.top>=826&&d.top<860),hl=hearts.length?Math.min(...hearts.map(d=>d.left)):0,hr=hearts.length?Math.max(...hearts.map(d=>d.right)):999;
   check('R453・R497: ボス戦の「ライフ」は武器と同じ左の x 22 に出て、ハートはその右から始まり、とくぎのボタンにかからない',!!life&&life.x===22&&hl>=22+3*24&&hr<=334&&/700 24px/.test(life.font),{life,hl,hr});}
  // R298: the row moved up (name 29, bar 50..70, label at 92) so the label keeps 6px from both the bar and the line.
  // R102: the right-hand label (こうげき / ダメージ はんぶん) sat on the band's bottom line (y 113..116); the HP bar moved up to 58..80 so its 24px letters and 5px outline fit between the bar and the line.
  // R327: the label follows RYW.mode (adult here), so the layout checks run in both modes and read the drawn words from bandLabel.
  for(const mode of ['adult','kids']){handle.stop();R.setMode(mode);drawn.length=0;handle=R.Shooter.start({boss:'hikaku',platform});await ready();await advance(1.2);
  const POW=R.Shooter._sim.bandLabel('power'),HALF=R.Shooter._sim.bandLabel('half');const fits=t=>{const d=drawn.filter(d=>d.text===t).at(-1);return !!d&&d.y-12-2.5>=70+6&&d.y+12+2.5<=113-6;};
   check('R102: '+POW+' の字が上の帯の線にかからない',fits(POW),drawn.filter(d=>d.text===POW).at(-1));
   {const lab=drawn.filter(d=>d.text===POW).at(-1);check('R169: '+POW+' の字は棒(x=440から)の手前で止まる',!!lab&&lab.x+2.5<=440-4,lab);}
   const src=fs.readFileSync(shooterPath,'utf8');
   check('R102: こうげき の棒は線の上で止まり、HPの枠にもかからない',/var LABEL_Y = 92;/.test(src)&&/var x = 20, y = 50, bw = W - 40, bh = 20;/.test(src)&&/bh = 8 \+ i \* 5/.test(src)&&/LABEL_Y \+ 11 - bh/.test(src));
   check('R102: チャレンジのステージの字も同じ段、BPM の帯は上がったHPの枠を隠す',/'ステージ ' \+ w\.stage, 20, LABEL_Y,/.test(src)&&/fillRect\(12, 45, 516, 30\)/.test(src));
   // R298: the BPM / フィーバー banners hold their 24px word (60±14.5) inside 45..75, stay clear of the label row, and the boss name (29+13+2.5) stays above them.
   check('R298: BPM とフィーバーの帯は字を中に収め、右の字の段にかからない',(src.match(/fillRect\(12, 45, 516, 30\)/g)||[]).length===2&&/'BPM ' \+ r\.bpm \+ '！', W \/ 2, 60,/.test(src)&&/'フィーバー！', W \/ 2, 60,/.test(src)&&45+30<=92-12-2.5&&45<=60-14.5&&60+14.5<=75);
   check('R298: ボスの名前とコンボは帯とHPの枠の上で止まる',/d\.name, 20, 29,/.test(src)&&/'コンボ ' \+ r\.combo, 520, 29,/.test(src)&&29+13+2.5<=45&&29+13+2.5<=50-1-3);
   handle.stop();drawn.length=0;handle=R.Shooter.start({boss:'kateino',platform});await ready();await advance(1.2);
   check('R102: '+HALF+' の字が上の帯の線にかからない',fits(HALF),drawn.filter(d=>d.text===HALF).at(-1));
   // R169: the label said only ダメージ はんぶん / こうげき; it now names whose damage and attack it means, and stays clear of the boss name and the HP bar.
   {const lab=drawn.filter(d=>d.text===HALF).at(-1),labLeft=lab&&lab.x-[...lab.text].reduce((a,ch)=>a+(ch.charCodeAt(0)<128?.58:1),0)*24;
    check('R169: '+HALF+' の字は画面の中に収まる',!!lab&&labLeft>=20&&lab.x<=540-20,{labLeft,x:lab&&lab.x});}}
  R.setMode('adult');
  // R104: with 7 or 8 voices the circles ran into the つながり label on the right of the top band.
  for(const n of [6,8]){handle.stop();drawn.length=0;const voices=Array.from({length:n},(_,i)=>({name:'v'+i,text:'こえ'+i}));
   handle=R.Shooter.start({boss:'zero',platform,lines:{voices}});await ready();await advance(1.2);
   const lab=drawn.filter(d=>d.text==='つながり 0/'+n).at(-1),circles=drawn.filter(d=>d.fill==='rgba(0,0,0,0.5)'&&d.top>=60&&d.bottom<=104&&d.right-d.left<=40);
   const labLeft=lab&&lab.x-[...lab.text].reduce((a,ch)=>a+(ch.charCodeAt(0)<128?.58:1),0)*24;
   check('R104: こえが'+n+'つでも、丸の列が「つながり」の字の手前で止まる',!!lab&&circles.length>=n&&Math.max(...circles.map(c=>c.right))<=labLeft-8&&circles.every(c=>c.right-c.left>=30),{labLeft,right:Math.max(...circles.map(c=>c.right)),k:circles.length});}
  handle.stop();
  handle=R.Shooter.start({boss:'kateino',platform,options:{proto:{jump:9}}});await ready();await advance(3);
  win.fire('keydown',{code:'KeyX'});tick(1000/60);win.fire('keyup',{code:'KeyX'});await ready();
  const mini=doc.querySelector('.ryw-proto');const bt=win.__shooter.debugBeat();
  check('公開プレイテストは保存の状態・前面・下帯上のrectを使う',mini&&mini.style.zIndex==='2147483001'&&mini.style.clipPath.includes('356px')&&win.__proto.debugState().jump===9);
  await advance(1);check('実際のProto表示中にボス時計が止まる',win.__shooter.debugBeat().time===bt.time&&!win.__proto.debugState().closed);
  paused.forEach(f=>f());const miniTime=win.__proto.debugState().elapsed;await advance(1);
  check('ホストpauseはProtoにも届く',win.__proto.debugState().elapsed===miniTime);resumed.forEach(f=>f());
  await advance(1.2);check('2秒でProtoを閉じて感想を表示',!doc.querySelector('.ryw-proto')&&drawn.some(d=>d.text==='……たのしい')&&win.__shooter.crack===0);
  await advance(1);check('感想のあと10秒の効果が始まる',win.__shooter.crack>9);
  handle.stop();
  for(const n of [1,2,3,4,5,10,20]){
    drawn.length=0;handle=R.Shooter.start({mode:'challenge',startStage:n,platform,onEnd:r=>ended=r});await ready();tick(1000/60);await ready();
    const bpm=Math.min(220,100+6*(n-1)),stageLabel=drawn.find(d=>d.text==='ステージ '+n),bpmLabel=drawn.find(d=>d.text==='BPM '+bpm+'！');
    check('stage '+n+' は開始時にBPMを見せる',!!bpmLabel,bpm);
    check('stage '+n+' の「ステージ」はBPM帯(y45-75)の下、帯の線(113)の上に出る',!!stageLabel&&stageLabel.y-12-2.5>=75&&stageLabel.y+12+2.5<=113,stageLabel);
    await advance(3);
    check('stage '+n+' は通常戦の誤説明を描かない',!drawn.some(d=>/ダメージ はんぶん|ダメージ 半分|ダメージは半分|攻撃力|つながり|たまは とどかない|こうげきが きかない|攻撃が効かない/.test(d.text)));
    check('stage '+n+' は不要なとくぎを隠す',doc.querySelector('.rs-skill').hidden);
    if(n===20){win.__shooter.debugCombo(12);win.__shooter.debugSetHearts(0);await advance(1.2);check('onEndは到達stage/コンボ/score/cheatedを返す',ended&&ended.stage===20&&ended.bestCombo===12&&typeof ended.score==='number'&&ended.cheated===false);}
    handle.stop();
  }
  handle=R.Shooter.start({boss:'kateino',platform});await ready();await advance(2.8);
  const wordCardShown=doc.querySelector('.rs-word')&&!doc.querySelector('.rs-word').hidden;
  check('ことばカードが出ていても とうじょう は2.5秒で終わる（FUN10）',win.__shooter.state==='play',{wordCardShown,state:win.__shooter.state});
  win.fire('keydown',{code:'KeyX'});tick(1000/60);handle.stop();
  check('stopは開いているProtoも閉じる',!doc.querySelector('.ryw-proto'));

  // SPEC_V9_MUSIC 2 and 4: recorded boss music with a fake ledger, fake files and fake decoded lengths.
  const bars=bpm=>8*4*60/bpm,T=(n,file)=>{const bpm=150+8*n;return{file:'assets/music/'+(file||'bug_s'+n)+'.mp3',bpm,loopStart:4*60/bpm,loopEnd:4*60/bpm+bars(bpm),gain:.8};};
  const ledgerOf=list=>{const tracks={};list.forEach((t,n)=>{if(t)tracks['shooter_bugking_s'+n]=t;});return{version:1,tracks};};
  let ledger=ledgerOf([0,1,2,3].map(n=>T(n)));
  const MURL='https://test.invalid/v5/';
  fakeFetch=async url=>{if(url===MURL+'data/music.json')return{ok:true,json:async()=>ledger};if(url.startsWith(MURL+'assets/music/'))return{ok:true,arrayBuffer:async()=>({url:url.slice(MURL.length)})};return{ok:false};};
  for(let n=0;n<4;n++)decoded['assets/music/bug_s'+n+'.mp3']=bars(150+8*n)+3*4*60/(150+8*n);
  const expectOffset=src=>{const t=src.track,bpm=t.bpm,beats=Math.round((t.loopEnd-t.loopStart)*bpm/60),ph=src.beat.phase+(src.at-src.now)*bpm/60;return t.loopStart+(((ph%beats)+beats)%beats)*60/bpm;};
  const tag=src=>{const n=+src.buffer.url.match(/_s(\d)/)[1];src.track=ledger.tracks['shooter_bugking_s'+n];return n;};
  // Sound comes on 3s into the fight: the recording starts from the beat reached by then, not from its top.
  audioOn=false;sources.length=0;handle=R.Shooter.start({boss:'bugking',platform});await ready();await advance(3);
  check('録音: 音が使えるまでは鳴らさない',sources.length===0);
  audioOn=true;changed.forEach(f=>f(true));win.fire('keydown',{code:'ArrowUp'});win.fire('keyup',{code:'ArrowUp'});await advance(.1);
  const s0=sources[0];
  check('録音: ストーリーのボス戦は台帳の4段で録音を使う',win.__shooter.debugMusic().mode==='rec'&&!!s0&&tag(s0)===0,win.__shooter.debugMusic());
  check('録音: 開始はloop・loopStart/loopEndが台帳どおり',s0&&s0.loop===true&&Math.abs(s0.loopStart-T(0).loopStart)<1e-9&&Math.abs(s0.loopEnd-T(0).loopEnd)<1e-9);
  check('録音: 開始のoffsetは拍の位置の式どおり(1ms以内)',s0&&s0.beat.phase>1&&Math.abs(s0.offset-expectOffset(s0))<.001,s0&&[s0.offset,expectOffset(s0)]);
  const synthBefore=tones.filter(t=>t.type==='triangle').length;await advance(1);
  check('録音: 録音中は合成の曲を予約しない',tones.filter(t=>t.type==='triangle').length===synthBefore);
  win.__shooter.debugSetBossHp(Math.floor(win.__shooter.bossMaxHp*.74));await advance(.1);
  const s1=sources.find(s=>s!==s0&&tag(s)===1);
  check('録音: HP75%で s1 に切り替わる',!!s1&&win.__shooter.debugBeat().bpm===158&&win.__shooter.debugMusic().stage===1);
  check('録音: s1 のoffsetは新しいbpmの式どおり(1ms以内)',s1&&Math.abs(s1.offset-expectOffset(s1))<.001,s1&&[s1.offset,expectOffset(s1)]);
  check('録音: 古い音は重ねてから止まる(30〜50ms)',s1&&s0.stoppedAt!=null&&s0.stoppedAt-s1.now>=.03&&s0.stoppedAt-s1.now<=.1,s0.stoppedAt-(s1&&s1.now));
  const outRamp=s0.out.gain.ramps.at(-1),inRamp=s1&&s1.out.gain.ramps.at(-1);
  check('録音: 古い音が下がる間に新しい音が上がる(重ねる長さ30〜50ms)',s1&&outRamp.v===0&&Math.abs(outRamp.t-inRamp.t)<1e-9&&inRamp.v===.8&&inRamp.t-s1.at>=.03&&inRamp.t-s1.at<=.05,{outRamp,inRamp,at:s1&&s1.at});
  check('録音: 切り替えは同じ時刻に重なる',s1&&s1.at<=s0.stoppedAt);
  const count=sources.length;paused.forEach(f=>f());await advance(.5);
  const stoppedOnPause=sources.slice(0,count).every(s=>s.stoppedAt!=null);
  check('録音: 一時停止で止まる',stoppedOnPause&&sources.length===count);
  resumed.forEach(f=>f());await advance(.5);const sr=sources[count];
  check('録音: 再開は拍の位置から頭出しする',!!sr&&tag(sr)===1&&Math.abs(sr.offset-expectOffset(sr))<.001,sr&&[sr.offset,expectOffset(sr)]);
  check('録音: 再開は頭から鳴らさない',!!sr&&Math.abs(sr.offset-sr.track.loopStart)>.05);
  win.__shooter.debugWin();await advance(.5);
  check('録音: ボス戦の終わりで止まる',sources.every(s=>s.stoppedAt!=null));
  await advance(7);
  const synthCase=async(name,cfg,fn)=>{fn&&fn();sources.length=0;handle=R.Shooter.start({platform,...cfg});await ready();await advance(3);const t0=tones.filter(t=>t.type==='triangle').length;await advance(1.5);
    check('録音: '+name+'は合成のまま',win.__shooter.debugMusic().mode==='synth'&&sources.length===0&&tones.filter(t=>t.type==='triangle').length-t0>=5,{m:win.__shooter.debugMusic(),n:sources.length});handle.stop();ledger=ledgerOf([0,1,2,3].map(n=>T(n)));};
  await synthCase('チャレンジモード',{mode:'challenge',startStage:1,onEnd:()=>{}});
  await synthCase('時間のチート中',{boss:'bugking',options:{cheats:{timescale:true}}});
  await synthCase('4段がそろわないとき',{boss:'bugking'},()=>{ledger=ledgerOf([T(0),T(1),T(2),null]);});
  await synthCase('読み込み失敗のとき',{boss:'bugking'},()=>{ledger=ledgerOf([T(0),T(1),T(2),T(3,'broken_s3')]);});
  await synthCase('ループが整数小節から2msずれるとき',{boss:'bugking'},()=>{ledger=ledgerOf([T(0),{...T(1),loopEnd:T(1).loopEnd+.002},T(2),T(3)]);});
  await synthCase('bpmが段とちがうとき',{boss:'bugking'},()=>{ledger=ledgerOf([T(0),T(1),{...T(2),bpm:170},T(3)]);});
  fakeFetch=async()=>({ok:false});
  // R90: the first boss card says "press with the beat"; the beat button must not look switched off then.
  R.prepareBossWords=ids=>ids.slice(0,2).map(id=>({id,kind:'game',word:id,sora:'ビートに合わせて押してみて',speaker:'ソラ'}));
  handle=R.Shooter.start({boss:'bugking',platform});await ready();await advance(.2);
  // R94: the boss's first card reads like the town card (R93): line 1 is the dot and the word, the speaker sits in its own tag.
  {const card=doc.querySelector('.rs-word'),head=card&&card.children[0],kids=head?head.children:[];
   check('R94: ボス戦のことばの札は1行目にことばと名前の札を並べる',card&&!card.hidden&&head.className==='rs-word-head'&&kids.length===2&&kids[0].className==='rs-word-title'&&kids[1].className==='rs-word-who'&&card.children.length===2,card&&card.children.map(c=>c.className));
   check('R94: 1行目はことばだけで、名前は右端の札に出る',kids[0]&&/^● \S/.test(kids[0].textContent)&&!kids[0].textContent.includes('　')&&kids[1].textContent.length>0&&!kids[0].textContent.includes(kids[1].textContent),kids.map&&kids.map(k=>k.textContent));
   const css=(doc.head.children.find(c=>/rs-word-who/.test(c.textContent||''))||{}).textContent||'',who=(css.match(/\.rs-word \.rs-word-who\{([^}]*)\}/)||[])[1]||'',hd=(css.match(/\.rs-word \.rs-word-head\{([^}]*)\}/)||[])[1]||'';
   check('R94: 名前の札は右端に寄り、24pxの文字のまま',/display:flex/.test(hd)&&/space-between/.test(hd)&&who&&!/font-size/.test(who),{hd,who});
   check('R300: 名前に枠を付けず、ボタンに見えない',who&&!/border/.test(who),who);
   check('R498: 名前の字は台詞の名前の札と同じ金色',/color:#f1cd7c/.test(who),who);}
  // R95: index.html sets button{min-height:58px}; the skill button must undo it, or it grows from 44px down over the beat button.
  {const css=(doc.head.children.find(c=>/rs-skill/.test(c.textContent||''))||{}).textContent||'',sk=(css.match(/\.rs-skill\{([^}]*)\}/)||[])[1]||'',bt=(css.match(/\.rs-beat\{([^}]*)\}/)||[])[1]||'',n=(r,k)=>+((r.match(new RegExp('(?:^|;)'+k+':(\\d+)px'))||[])[1]);
   check('R95: とくぎのボタンは高さを44pxのまま保ち、ビートのボタンに重ならない',/min-height:0/.test(sk)&&n(sk,'top')+n(sk,'height')+5<n(bt,'top'),{sk,bt});
   // The 44px button centres its 24px label, so the gauge at the bottom must fit under the label: label + 2 gauges <= the 38px inside.
   {const lh=+((sk.match(/line-height:([\d.]+)/)||[])[1]),gi=(css.match(/\.rs-skill i\{([^}]*)\}/)||[])[1]||'',gh=n(gi,'height');
    check('R95: とくぎのゲージは文字の下に重ならない',lh>0&&gh>0&&24*lh+2*gh<=44-6,{lh,gh});}
   // R135: the skill button keeps clear of the stage's bottom line (PLAY_B) and the beat button stays on the 960px screen.
   {const pb=+((win.__shooter&&win.__shooter.PLAY_B)||826);check('R135: とくぎのボタンは戦う場所の下の線から8px以上はなれ、ビートは画面の中',n(sk,'top')>=pb+8&&n(bt,'top')+n(bt,'height')<=960-6&&n(bt,'height')>=56,{sk,bt});}
   // R375: the skill button keeps at least 16px from the beat button, so tapping the beat in rhythm does not hit the skill.
   check('R375: とくぎのボタンとビートのボタンの間は16px以上',n(bt,'top')-(n(sk,'top')+n(sk,'height'))>=16,{sk,bt});
   // R598: プレイテスト ran into the 20px corners and the gold bar lay on the bottom border; the corner is 14px or less, the bar stays 3px+ above the edge and 8px+ in from each side.
   {const gi=(css.match(/\.rs-skill i\{([^}]*)\}/)||[])[1]||'',rad=n(sk,'border-radius');
    check('R598: とくぎのボタンの角は14px以下で、金色の棒は縁から離れる',rad>0&&rad<=14&&n(gi,'left')>=8&&n(gi,'bottom')>=3&&/max-width:calc\(100% - (\d+)px\)/.test(gi)&&+gi.match(/max-width:calc\(100% - (\d+)px\)/)[1]>=2*n(gi,'left'),{rad,gi});}
   // R842: a 26px line moved 4px up put the ink of プレイテスト 2.5px under the top border but 6px over the bar. A 24px line moved 2px up leaves about 4px on each side.
   {const sp=(css.match(/\.rs-skill span\{([^}]*)\}/)||[])[1]||'',gi=(css.match(/\.rs-skill i\{([^}]*)\}/)||[])[1]||'',lh=+((sk.match(/line-height:([\d.]+)/)||[])[1]),
     up=+((sp.match(/top:-(\d+)px/)||[])[1]||0),bw=+((sk.match(/border:(\d+)px/)||[])[1]),pad=+((sk.match(/padding:(\d+)px/)||[])[1]),
     inner=n(sk,'height')-2*bw,line=24*lh,lineTop=pad+(inner-2*pad-line)/2-up,barTop=inner-n(gi,'bottom')-n(gi,'height'),above=lineTop,below=barTop-(lineTop+line);
    check('R842: とくぎの字の行は上の縁から3px以上はなれ、金色の棒との間とほぼ同じ（差2px以内）',lh>0&&bw>0&&above>=3&&below>=3&&Math.abs(above-below)<=2,{above,below,sk,sp,gi});}
   {const src=require('fs').readFileSync(require('path').join(__dirname,'../v5/js/shooter.js'),'utf8');check('R598: ゲージの幅は内側の溝（100% - 24px）に合わせて伸びる',/btnGauge\.style\.width = 'calc\(\(100% - 24px\) \* '/.test(src));}
   // R132: a skill button that cannot be used yet (こえ 2/5, フク やすみ) keeps its words readable: no fading of the whole button, only a dark plate.
   {const off=(css.match(/\.rs-skill\.rs-off\{([^}]*)\}/)||[])[1]||'';check('R132: 押せない時のとくぎのボタンは全体を薄くせず、字が読める',off&&!/opacity/.test(off)&&/color:#e6dfc4/.test(off)&&/background:#0f2030/.test(off),off);}}
  const beatBtn=doc.querySelector('.rs-beat'),combo0=win.__shooter.debugBeat().combo;
  check('R90: カードが出ている間もビートのボタンは押せる見た目',win.__shooter.cards===2&&!beatBtn.disabled,[win.__shooter.cards,beatBtn.disabled]);
  beatBtn.fire('pointerdown',{pointerId:1});await advance(.05);
  check('R90: ビートのボタンでカードが次へ進む',win.__shooter.cards===1&&!beatBtn.disabled,[win.__shooter.cards,beatBtn.disabled]);
  beatBtn.fire('pointerdown',{pointerId:1});await advance(.05);
  check('R90: カードを送った押し方はビートに数えない',win.__shooter.cards===0&&win.__shooter.debugBeat().combo===combo0,[win.__shooter.cards,win.__shooter.debugBeat().combo]);
  paused.forEach(f=>f());await advance(.05);
  check('R90: 一時停止の間はビートのボタンを押せない',beatBtn.disabled);
  // R155: before the fight starts (no cards) the beat button cannot be pressed; it keeps its word readable on a dark plate, not faded to .45.
  {const css=(doc.head.children.find(c=>/rs-beat/.test(c.textContent||''))||{}).textContent||'',off=(css.match(/\.rs-beat:disabled\{([^}]*)\}/)||[])[1]||'';
   check('R155: 押せない時のビートのボタンは全体を薄くせず、字が読める',/opacity:1/.test(off)&&/color:#e6dfc4/.test(off)&&/background:#0f2030/.test(off)&&css.indexOf('.rs-beat:disabled')>css.indexOf('.rs-beat.rs-lit'),off);}
  {handle=R.Shooter.start({boss:'hikaku',platform});await ready();let lit=0,off=0;for(let i=0;i<20;i++){await advance(.1);const b=doc.querySelector('.rs-beat');if(b.disabled){off++;if(b.className.includes('rs-lit'))lit++;}}
   check('R155: 始めの間（押せない間）のビートのボタンは金色に光らない',off>0&&lit===0,{off,lit});handle.stop();}
  resumed.forEach(f=>f());handle.stop();
  // R553: while a line by the card's speaker shows under the word card, the card's name tag is not drawn (ソラ was written twice);
  // a line by someone else (the boss) leaves the tag as it is.
  {const keep=R.prepareBossWords;R.prepareBossWords=ids=>ids.slice(0,2).map(id=>({id,kind:'game',word:id,sora:'ビートに合わせて押してみて',speaker:'ミナ'}));
   const tag=()=>{const c=doc.querySelector('.rs-word'),h=c&&!c.hidden&&c.children[0];return h&&h.children[1];};
   const seen=async who=>{for(let i=0;i<60;i++){const l=win.__shooter.line;if(l&&l.speaker===who&&tag())return true;await advance(.1);}return false;};
   // The partner is renamed ミナ: the line's 'ソラ' becomes ミナ like the card's name, so the two still match.
   handle=R.Shooter.start({boss:'bugking',platform,aiName:'ミナ',lines:{intro:['ソラ','いっしょに なおそう！']}});await ready();
   const same=await seen('ミナ'),vSame=tag()&&tag().style.visibility;
   handle.stop();
   handle=R.Shooter.start({boss:'bugking',platform,aiName:'ミナ'});await ready();
   const other=await seen('BUG KING'),vOther=tag()&&tag().style.visibility;handle.stop();
   check('R553: ソラの台詞が札の下に出ている間、札の右のソラの名前は隠れる（名前を変えても）',same&&vSame==='hidden',{same,vSame});
   check('R553: ボスの台詞のときは札の右の名前はそのまま見える',other&&vOther==='',{other,vOther});
   R.prepareBossWords=keep;}
  // R557: a line by the boss itself does not repeat the boss name on its gold tag (the top band already shows it); ソラ's lines keep the tag.
  // R728: the opening line is the exception (the first words of the fight name who says them), so R557 is checked on the 75% line.
  {const keep0=R.prepareBossWords;R.prepareBossWords=()=>[];
   const tagged=async (boss,re)=>{handle=R.Shooter.start({boss,platform});await ready();let got=null;const name=win.__shooter.boss&&{kateino:'カテイノジジョウ',hikaku:'ヒカクマオウ'}[boss];
    for(let i=0;i<60&&!got;i++){drawn.length=0;await advance(.05);const l=win.__shooter.line;if(l&&l.speaker===name&&drawn.some(d=>d.text&&re.test(d.text)))got=drawn.slice();}
    handle.stop();return got?got.filter(d=>d.text===name):null;};
   // The top band's name sits at y 29; the line panel starts under the field top (116). Far below, a sprite without art writes its name as a stand-in.
   for(const [boss,re] of [['kateino',/しょうらい|将来/],['hikaku',/おなじ としで|同じ年で/]]){const names=await tagged(boss,re);
    check('R728: '+boss+' の最初の台詞の上に、ソラの台詞と同じ金色の名前の札が出る',!!names&&names.some(d=>d.y<60)&&names.some(d=>d.y>116&&d.y<116+200),names&&names.map(d=>d.y));}
   handle=R.Shooter.start({boss:'kateino',platform});await ready();let got=null;
   for(let i=0;i<40&&!(win.__shooter.state==='play');i++)await advance(.1);
   win.__shooter.debugSetBossHp(Math.floor(win.__shooter.bossMaxHp*0.74));
   for(let i=0;i<80&&!got;i++){drawn.length=0;await advance(.05);const l=win.__shooter.line;if(l&&l.speaker==='カテイノジジョウ'&&drawn.some(d=>d.text&&/しんぱい|心配/.test(d.text)))got=drawn.slice();}
   const names=got?got.filter(d=>d.text==='カテイノジジョウ'):[];
   check('R557: ボスの途中の台詞では、上の見出しのボス名だけが出て、台詞の札に同じ名前を重ねない',!!got&&names.some(d=>d.y<60)&&!names.some(d=>d.y>116&&d.y<116+200),names.map(d=>d.y));
   handle.stop();
   handle=R.Shooter.start({boss:'bugking',platform,lines:{intro:['ソラ','いっしょに なおそう！']}});await ready();let sora=null;
   for(let i=0;i<60&&!sora;i++){drawn.length=0;await advance(.05);const l=win.__shooter.line;if(l&&l.speaker==='ソラ'&&drawn.some(d=>d.text==='ソラ'))sora=true;}
   check('R557: ソラの台詞の札には、ソラの名前がそのまま出る',!!sora);handle.stop();R.prepareBossWords=keep0;
   // With a word card (ソラ's name on its right) between the band and the line, the boss line keeps its tag so it does not read as ソラ's.
   const keep=R.prepareBossWords;R.prepareBossWords=ids=>ids.slice(0,2).map(id=>({id,kind:'game',word:id,sora:'ビートに合わせて押してみて',speaker:'ソラ'}));
   handle=R.Shooter.start({boss:'kateino',platform});await ready();let withCard=null;
   for(let i=0;i<60&&!withCard;i++){drawn.length=0;await advance(.05);const l=win.__shooter.line,c=doc.querySelector('.rs-word');if(l&&l.speaker==='カテイノジジョウ'&&c&&!c.hidden&&drawn.some(d=>d.text&&/しょうらい|将来/.test(d.text)))withCard=drawn.slice();}
   check('R557: ことばの札が間にある時は、ボスの台詞にボスの名札が残る',!!withCard&&withCard.some(d=>d.text==='カテイノジジョウ'&&d.y>116&&d.y<116+400),withCard&&withCard.filter(d=>d.text==='カテイノジジョウ').map(d=>d.y));
   handle.stop();R.prepareBossWords=keep;}
  R.prepareBossWords=ids=>{cards.push(ids.slice());return [];};
}

// R72: while a word card stops the fight, a boss line or notice caught mid-fade is held at full strength (not left see-through).
(() => {
  const w = world({ boss: 'hikaku' });
  const alpha = o => Math.max(0, Math.min(1, Math.min((w.t - o.t) * 6, (o.dur - (w.t - o.t)) * 3)));
  const out = { speaker: 'ヒカクマオウ', text: 'おなじ としで もう しゃちょう', dur: 2.0, t: w.t - 1.85 };
  const into = { text: 'すうじに あたった', dur: 2.2, t: w.t - 0.05 };
  w.burst = out; w.toast = into;
  check('R72: 消えかけの台詞は半透明', alpha(out) < 0.5 && alpha(into) < 0.5, [alpha(out), alpha(into)]);
  sim.holdTextsForCards(w);
  check('R72: カードの間は台詞とお知らせが濃いまま', alpha(out) === 1 && alpha(into) === 1, [alpha(out), alpha(into)]);
  const mid = { text: 'まんなか', dur: 2.6, t: w.t - 1.0 }; w.burst = mid; sim.holdTextsForCards(w);
  check('R72: 途中の台詞の残り時間は変えない', Math.abs(w.t - mid.t - 1.0) < 1e-9);
  w.burst = out; w.toast = null; run(w, 0.5);
  check('R72: カードが消えたら台詞は消えていく', w.burst !== out);
})();

// R119: the standalone boss opening lines (used when the game passes none) fit the 476px line panel without wrapping mid-phrase, like ch*.js.
(() => {
  const wd = s => [...s].reduce((a, c) => a + (c === ' ' ? 12 : 24), 0);
  for (const [id, b] of Object.entries(B)) {
    const intro = b.lines && b.lines.intro; if (!intro) continue;
    const ok = intro[1].split('\n').every((para, i) => wd(para) <= 476 - (i ? 0 : wd(intro[0]) + 14));
    check('R119: ' + id + ' の始めの台詞が言葉の途中で折り返されない', ok, intro);
  }
})();

// R120: the boss's HP-milestone lines (bursts, said with the boss's name in front) also keep each phrase on one line.
(() => {
  const wd = s => [...s].reduce((a, c) => a + (c === ' ' ? 12 : 24), 0);
  for (const [id, b] of Object.entries(B)) {
    for (const [at, text] of Object.entries((b.lines && b.lines.bursts) || {})) {
      const ok = text.split('\n').every((para, i) => wd(para) <= 476 - (i ? 0 : wd(b.name) + 14));
      check('R120: ' + id + ' の ' + at + '% の台詞が言葉の途中で折り返されない', ok, text);
    }
  }
})();

// R86: ソラのヒントは下の「ゆびを すべらせて うごく」より長く出る（3.2秒で消えて、読む前に薄くなっていた）。
(() => {
  for (const boss of ['kateino', 'hikaku']) {
    const w = world({ boss, god: true });
    let g = 0; while (!(w.burst && w.burst.speaker === 'ソラ') && g++ < 1000) sim.step(w, DT, IDLE);
    const hint = w.burst;
    check('R86: ' + boss + ' のヒントが出る', hint && hint.speaker === 'ソラ', hint && hint.speaker);
    run(w, 5.0);
    const a = hint ? Math.min(1, (hint.dur - (w.t - hint.t)) * 3) : 0;
    check('R86: ' + boss + ' のヒントは下の案内が消えた後も読める', w.burst === hint && a > 0.9, [w.t - (hint ? hint.t : 0), hint && hint.dur, a]);
  }
  // 先に出た台詞の後ろで待ったヒントは、遊び始めから HINT_T+1 秒で終わる（押した後まで「みせて みよう」が残らない）。
  const w = sim.createWorld({ seed: 7, boss: 'kateino', god: true }); toPlay(w);
  const start = w.t; w.burst = { speaker: 'RYOSEI', text: 'みせた', dur: 3.0, t: w.t, urgent: true };
  let g = 0; while (!(w.burst && w.burst.speaker === 'ソラ') && g++ < 2000) sim.step(w, DT, IDLE);
  const late = w.burst; run(w, 0.2);
  check('R86: 待ったヒントは短くなる', late && late.speaker === 'ソラ' && late.t + late.dur <= start + 5.5 + 1e-6, late && [late.t - start, late.dur]);
})();

// R97: ボス戦の上の台詞は、文字数に合わせて読み切れる時間（短くても前の長さ）出てから消える。急ぎの台詞の割り込みはそのまま。
(() => {
  const rd = sim.readDur;
  check('R97: 短い台詞は前の長さのまま', rd('みせた', 2.4) === 2.4, rd('みせた', 2.4));
  const longText = 'あいうえおかきくけこ さしすせそたちつてと なにぬねの';
  check('R97: 長い台詞は文字数に合わせて延びる（空白は数えない）', Math.abs(rd(longText, 2.4) - (1 + 25 / 8)) < 1e-9, rd(longText, 2.4));
  const w = sim.createWorld({ seed: 7, boss: 'kateino', god: true }); toPlay(w);
  w.burst = null; w.burstQ = [];
  sim.burst(w, 'ボス', longText, 2.4); run(w, DT);
  const it = w.burst;
  check('R97: 長い台詞が出る', it && it.text === longText && Math.abs(it.dur - (1 + 25 / 8)) < 1e-9, it && it.dur);
  run(w, 3.0);
  check('R97: 前の長さを過ぎても読み切るまで残る', w.burst === it, w.burst && w.burst.text);
  run(w, 1.3);
  check('R97: 読み切る時間が過ぎたら消える', w.burst !== it);
  w.burst = null; w.burstQ = [];
  sim.burst(w, 'ボス', longText, 2.4); run(w, DT);
  const plain = w.burst; run(w, 2.6);
  sim.burst(w, 'RYOSEI', 'みせた', 2.2, true); run(w, DT);
  // 始まりの台詞は、後ろでヒントが待つので前の長さ（2.0秒）に戻り、ヒントの長さ（R86）を減らさない。
  const w2 = sim.createWorld({ seed: 7, boss: 'hikaku', god: true }); let g2 = 0, intro = null;
  while (w2.state === 'intro' && g2++ < 1000) { sim.step(w2, DT, IDLE); if (w2.burst) intro = w2.burst; }
  sim.step(w2, DT, IDLE);
  check('R97: 始まりの台詞はヒントが待つと前の長さに戻る', intro && intro.base === 2.0 && intro.dur === 2.0, intro && [intro.base, intro.dur]);
  check('R97: 延びた台詞にも急ぎの台詞が割り込む', w.burst && w.burst.text === 'みせた' && plain !== w.burst, w.burst && w.burst.text);
})();

// R87: ボス戦の始まりの「フクの ちからで／キックボードが うかんだ！」の帯（画面の真ん中）に、右から入るボスが重ならない。
(() => {
  const I = sim.INTRO;
  check('R87: 帯が消えてからボスが入りきる', I && I.textEnd <= I.end && I.bossIn < I.end, I);
  // 帯の右端: 30px の太字で「キックボードが うかんだ！」（全角12字と空白）に左右の余白48px。多めに見積もる。
  const plateR = (540 + 12 * 31 + 10 + 48) / 2;
  for (const boss of Object.keys(B)) {
    const w = sim.createWorld({ seed: 7, boss }); let worst = Infinity, g = 0, rows = 0;
    while (w.state === 'intro' && g++ < 1000) {
      sim.step(w, DT, IDLE);
      const s = w.stateT, a = sim.introBandAlpha(s); // R482: the band's own alpha
      const top = w.b.y - B[boss].drawH / 2, bottom = w.b.y + B[boss].drawH / 2;
      if (w.state !== 'intro' || a < 0.5 || bottom < I.plateT || top > I.plateT + I.plateH) continue;
      rows++; worst = Math.min(worst, w.b.x - B[boss].drawH / 2 - plateR);
    }
    check('R87: ' + boss + ' は帯がはっきり見えている間、帯の右に離れている', rows > 0 && worst >= 0, [rows, worst]);
  }
})();

// R482: 始まりの帯は、はっきり（不透明で）読める時間が0.8秒以上あり、ボスが入り始める前まで不透明のまま、帯の時間の終わりには消えている。
(() => {
  const I = sim.INTRO; let full = 0, first = null, last = null;
  for (let s = 0; s < I.end; s += 0.001) { if (sim.introBandAlpha(s) >= 0.999) { full += 0.001; if (first == null) first = s; last = s; } }
  check('R482: 帯がはっきり読める時間が0.8秒以上', full >= 0.8, [full, first, last]);
  check('R482: 帯は主人公が浮いてから出て、ボスが入り始める前まで不透明', first > I.linesT && last >= I.bossIn - 0.03, [first, last, I.bossIn]);
  check('R482: 帯は帯の時間の終わりに消えている', sim.introBandAlpha(I.textEnd) === 0 && sim.introBandAlpha(I.linesT) === 0, I.textEnd);
})();

// R158: 上にことばカードが出ている間は、ボスの始めの台詞は真ん中の帯が消えてから出る（文字の箱が3つ同時に出ない）。後ろのヒントの長さ（R86）は変えない。
(() => {
  const I = sim.INTRO;
  for (const boss of ['kateino', 'hikaku']) {
    const run1 = card => {
      const w = sim.createWorld({ seed: 7, boss, god: true }); let said = null, three = 0, g = 0;
      while (!(w.burst && w.burst.speaker === 'ソラ') && g++ < 3000) {
        w.cardUp = card && w.state === 'intro';
        sim.step(w, DT, IDLE);
        if (w.burst && said == null) said = w.stateT;
        const band = w.state === 'intro' && w.stateT > 0.2 && w.stateT < I.textEnd;
        if (w.cardUp && band && w.burst) three++;
      }
      const hint = w.burst; return { said, three, hint, w };
    };
    const a = run1(false), b = run1(true);
    check('R158: ' + boss + ' カードが無い時は台詞が今までどおり 0.7 秒で出る', a.said != null && Math.abs(a.said - 0.7) < 0.02, a.said);
    check('R158: ' + boss + ' カードと帯と台詞が同時に出ない', b.three === 0 && b.said >= I.textEnd - 1e-6, [b.three, b.said]);
    check('R158: ' + boss + ' カードがあってもヒントの長さは同じ', a.hint && b.hint && Math.abs(a.hint.dur - b.hint.dur) < 0.02, [a.hint && a.hint.dur, b.hint && b.hint.dur]);
  }
})();

// R110: 始まりの帯は、上がってくる主人公の絵の枠とネオンの看板の上に収まり、字にかからない。
(() => {
  const I = sim.INTRO, plateB = I.plateT + I.plateH;
  const w = sim.createWorld({ seed: 7, boss: 'hikaku' }); let worst = Infinity, g = 0;
  while (w.state === 'intro' && g++ < 1000) {
    sim.step(w, DT, IDLE);
    const s = w.stateT, a = sim.introBandAlpha(s); // R482: the band's own alpha
    if (w.state === 'intro' && a > 0) worst = Math.min(worst, w.p.y - I.heroH / 2 - plateB);
  }
  check('R110: 主人公の絵は帯の下に離れている', worst >= 0 && worst < Infinity, worst);
  check('R110: ネオンの看板は帯から40px以上下', I.signY - plateB >= 40, [I.signY, plateB]);
})();

// R111: 「ゆびを すべらせて うごく」の案内が出ている間、ボスの絵は案内の板より上にいて、字を隠さない。案内が消えた後もボスは飛ばない。
(() => {
  const I = sim.INTRO;
  for (const boss of Object.keys(B)) {
    if (boss === 'jibun') continue; // ジブンは主人公の高さを追う
    const w = sim.createWorld({ seed: 7, boss, god: true }); let worst = Infinity, jump = 0, prev = null, g = 0, rows = 0;
    while (g++ < 2000 && !(w.state === 'play' && w.stateT > I.hintT + 3)) {
      sim.step(w, DT, IDLE);
      if (w.state !== 'play') { prev = null; continue; }
      if (w.stateT < I.hintT) { rows++; worst = Math.min(worst, I.hintPlateT - (w.b.y + B[boss].drawH / 2)); }
      if (prev != null) jump = Math.max(jump, Math.abs(w.b.y - prev));
      prev = w.b.y;
    }
    check('R111: ' + boss + ' は案内の間、案内の板より上', rows > 0 && worst >= 0, [rows, worst]);
    check('R111: ' + boss + ' は案内が消えても飛ばない', jump < 4, jump);
  }
})();

// R462: カテイノジジョウ戦の吹き出し（しょうらい など）が、始まってすぐの「ドラッグで動く」の案内の上を通り、字と字が重なっていた。
// 案内が出ている間は、吹き出しはゆれても案内の板より上を通る。吹き出しどうしも重ならない。
(() => {
  const I = sim.INTRO;
  for (const seed of [1, 7, 42]) {
    const w = sim.createWorld({ seed, boss: 'kateino', god: true }); let g = 0, seen = 0, bad = 0, touch = 0;
    while (g++ < 3000 && !(w.state === 'play' && w.stateT > I.hintT)) {
      sim.step(w, DT, IDLE);
      if (w.state !== 'play' || sim.hintAlpha(w.stateT) <= 0) continue;
      const bs = w.eb.filter(e => !e.dead && e.kind === 'bubble');
      for (const e of bs) { seen++; if (e.x + e.hw > 60 && e.x - e.hw < 480 && e.y + e.hh + 14 > I.hintPlateT) bad++; if (e.y - e.hh < sim.gap(w).top) bad++; }
      for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
        const a = bs[i], b = bs[j];
        if (Math.abs(a.x - b.x) < a.hw + b.hw && Math.abs(a.y - b.y) < a.hh + b.hh) touch++;
      }
    }
    check('R462: 案内の間、カテイノジジョウの吹き出しはしっぽも案内の板より上で、上の壁にも入らない（seed ' + seed + '）', seen > 0 && bad === 0, { seen, bad });
    check('R462: 案内の間、吹き出しどうしも重ならない（seed ' + seed + '）', touch === 0, touch);
    const ys = [...new Set(w.eb.filter(e => e.kind === 'bubble').map(e => e.y0))].sort((a, b) => a - b);
    check('R462: 持ち上げた吹き出しも上下の間（125px以上）と上の壁からの間を保つ（seed ' + seed + '）', ys.length > 0 && ys.every((y, i) => !i || y - ys[i - 1] >= 125) && ys[0] - 26 - 48 >= 116, ys);
  }
})();

// R153: the move hint (「ゆびを すべらせて うごく」) used to spend its last 0.5 s half see-through over the city.
// Now it is full until the last moment and gone within 0.2 s, so no half-faded frame lasts long enough to read badly.
(() => {
  const I = sim.INTRO, A = sim.hintAlpha;
  check('R153: 案内は出てすぐ濃くなる', A(0.3) === 1, A(0.3));
  check('R153: 案内は消える0.2秒前まで濃いまま', A(I.hintT - 0.2) === 1, A(I.hintT - 0.2));
  check('R153: 案内は半透明の時間が短い（前は0.5秒）', I.hintOut <= 0.2 && A(I.hintT - 0.5) === 1, [I.hintOut, A(I.hintT - 0.5)]);
  check('R153: 時間が来たら案内は消える', A(I.hintT) === 0);
})();

// R502: the 「ドラッグで動く」 plate sat over the dodging lane for the whole 4.5 s even after the player had moved.
// Once the hero moves after the plate has been up 1 s, it fades out; standing still keeps it for the full time.
(() => {
  const run = (moveFrom) => {
    const w = sim.createWorld({ seed: 7, boss: 'kateino', god: true });
    for (let i = 0; i < 60 * 8 && w.state !== 'play'; i++) sim.step(w, DT, IDLE);
    const log = [];
    for (let i = 0; i < 60 * 5 && w.state === 'play'; i++) {
      sim.step(w, DT, w.stateT >= moveFrom ? { ax: 0, ay: 1, dx: 0, dy: 0 } : IDLE);
      log.push([w.stateT, sim.moveHintAlpha(w), w.m.wall > 50 ? sim.wallLabels(w).bottom : null]);
    }
    return { w, log };
  };
  const still = run(99);
  check('R502: 動かないときは、案内は前と同じ時間まで出ている', still.log.filter(r => r[0] < sim.INTRO.hintT - 0.3 && r[0] > 0.3).every(r => r[1] === 1));
  const early = run(0.2);
  check('R502: 遊び始めすぐに動いても、案内は1秒は出ている', early.log.filter(r => r[0] > 0.3 && r[0] < sim.HINT_SEEN).every(r => r[1] === 1) && early.w.hintCut >= sim.HINT_SEEN, early.w.hintCut);
  const back = early.log.filter(r => r[0] > early.w.hintCut + 0.2 && r[0] < sim.INTRO.hintT && r[2] !== null);
  check('R502: 案内が消えたら、下の壁の名前が出る', back.length > 0 && back.every(r => r[2] === true), back.length);
  check('R502: 動かないときは、案内の間は下の壁の名前を出さない', still.log.filter(r => r[0] < sim.INTRO.hintT && r[2] !== null).every(r => r[2] === false));
  check('R502: 1秒を過ぎて動いたら、案内は0.15秒ほどで消える', early.log.filter(r => r[0] > early.w.hintCut + 0.2).every(r => r[1] === 0), early.w.hintCut);
})();

// R502: a tap (1-2 px of finger shake) does not take the hint away, and a word card that comes while it fades lets it go at once.
(() => {
  const w = sim.createWorld({ seed: 7, boss: 'kateino', god: true });
  for (let i = 0; i < 60 * 8 && w.state !== 'play'; i++) sim.step(w, DT, IDLE);
  for (let i = 0; i < 90; i++) sim.step(w, DT, i % 30 === 0 ? { ax: 0, ay: 0, dx: 1.5, dy: 1 } : IDLE);
  check('R502: 指で軽く叩いたぶれでは、案内は消えない', w.hintCut == null && sim.moveHintAlpha(w) === 1, [w.hintCut, w.hintMoved]);
  for (let i = 0; i < 20 && w.hintCut == null; i++) sim.step(w, DT, { ax: 0, ay: -1, dx: 0, dy: 0 });
  const cut = w.hintCut; sim.step(w, DT, IDLE); sim.step(w, DT, IDLE);
  const mid = sim.moveHintAlpha(w);
  if (sim.holdTextsForCards) { sim.holdTextsForCards(w); check('R502: 消える途中で言葉のカードが出たら、案内はすぐ消える', cut != null && mid > 0 && mid < 1 && sim.moveHintAlpha(w) === 0, [cut, mid, sim.moveHintAlpha(w)]); }
})();

// R154: when the move hint queued behind the boss's opening line, the line's time was cut and it dropped from full to about half
// in one frame (kateino・hikaku・jibun at 2.5 s). Now it fades out smoothly from full and never vanishes while still bright.
(() => {
  for (const boss of Object.keys(B)) {
    const w = sim.createWorld({ seed: 7, boss, god: true }); let pa = null, pb = null, worst = 0, pop = 0;
    for (let i = 0; i < 60 * 20; i++) {
      sim.step(w, DT, IDLE); const b = w.burst, a = b ? sim.burstAlpha(b, w.t) : null;
      if (b && b === pb) worst = Math.max(worst, pa - a);
      // R588: a held line hands its full panel and words straight to the next line (chainIn) in one frame, like a page turning.
      if (pb && b !== pb && pa > 0.1 && !(b && b.urgent) && !(b && b.chainIn && pb.holdOut)) pop = Math.max(pop, pa);
      pa = a; pb = b;
    }
    check('R154: ' + boss + ' の台詞は1コマで薄くならない', worst <= 0.2, worst);
    check('R154: ' + boss + ' の台詞は濃いまま消えない', pop === 0, pop);
  }
  // A long line whose reading time is cut close to its end still goes away, and the waiting hint then shows.
  for (const at of [1.0, 2.3, 2.5, 3.0]) {
    const w = world({ boss: 'kateino' }); w.burst = null; w.burstQ = [];
    sim.burst(w, 'ボス', 'ながい せりふを ここで いって じかんを のばす ための ぶん', 2.4); run(w, DT);
    const line = w.burst; run(w, at);
    sim.burst(w, 'ソラ', 'ヒント', 3); w.burstQ[w.burstQ.length - 1].until = w.t + 3; run(w, 1.5);
    check('R154: ' + at + '秒で切られた台詞も消えてヒントが出る', w.burst !== line && w.burst && w.burst.text === 'ヒント', [w.burst && w.burst.text, line.dur]);
  }
  // R72 holds a cut line just inside its own (shorter) fade-out, not 1/3 s before its end.
  { const w = world({ boss: 'hikaku' }); const c = { text: 'x', dur: 2, out: 0.15, t: w.t - 1.95 }; w.burst = c; sim.holdTextsForCards(w);
    check('R154: カードの間、切られた台詞は濃いまま', sim.burstAlpha(c, w.t) === 1 && w.t - c.t > 1.8, w.t - c.t); }
  const o = { t: 0, dur: 2, out: 0.15 };
  check('R154: 短く切られた台詞は残りの時間で消えていく', sim.burstAlpha(o, 1.85) > 0.99 && sim.burstAlpha(o, 2) === 0 && sim.burstAlpha({ t: 0, dur: 2 }, 1.85) < 0.5);
})();

// R523: when one boss line hands over straight to the next, the dark panel stays up and only the words fade
// (it went see-through for about half a second between the two). Before the first and after the last line it still fades.
(() => {
  if (!sim.burstPanelAlpha) { check('R523: burstPanelAlpha がある', false); return; }
  for (const boss of ['kateino', 'hikaku']) {
    const w = world({ boss }); w.burst = null; w.burstQ = [];
    sim.burst(w, 'ボス', 'いち', 2.4); sim.burst(w, 'ソラ', 'に', 2.4); run(w, DT);
    const first = w.burst; let panelMin = 1, textMin = 1, second = null, firstIn = sim.burstPanelAlpha(w), firstWords = sim.burstWordsAlpha ? sim.burstWordsAlpha(w) : 0;
    for (let i = 0; i < 60 * 8; i++) {
      sim.step(w, DT, IDLE); if (!w.burst) break;
      if (w.burst !== first) second = second || w.burst;
      if (second && w.burst !== second) break;
      if (w.burst === first && w.t - first.t < 0.3) continue;
      if (second && w.t - second.t > 0.5) break;
      panelMin = Math.min(panelMin, sim.burstPanelAlpha(w)); textMin = Math.min(textMin, sim.burstAlpha(w.burst, w.t));
    }
    check('R523: ' + boss + ' 続けて出る台詞の間、地は濃いまま', second && second.text === 'に' && panelMin > 0.99, [second && second.text, panelMin]);
    check('R523: ' + boss + ' 入れ替わる時、文字は消えてから出る', textMin < 0.2, textMin);
    // R587: the first line no longer fades its panel in ahead of its words (that left an empty dark box); both come in together.
    check('R523/R587: ' + boss + ' 最初の台詞は、地と文字が同じコマで出る', firstIn === 1 && firstWords === 1, [firstIn, firstWords]);
    let last = 1; for (let i = 0; i < 60 * 8 && w.burst === second; i++) { last = sim.burstPanelAlpha(w); sim.step(w, DT, IDLE); }
    check('R523: ' + boss + ' 最後の台詞の地は消えていく', last < 0.2, last);
  }
  // A line queued after the words began to fade does not pull the half-faded panel back to full.
  { const w = world({ boss: 'kateino' }); w.burst = null; w.burstQ = [];
    sim.burst(w, 'ボス', 'いち', 2.4); run(w, DT); const one = w.burst;
    while (w.burst === one && w.t - one.t < one.dur - 0.15) sim.step(w, DT, IDLE);
    const before = sim.burstPanelAlpha(w); sim.burst(w, 'ソラ', 'に', 2.4); let up = 0, pa = before;
    while (w.burst === one) { sim.step(w, DT, IDLE); if (w.burst === one) { const a = sim.burstPanelAlpha(w); up = Math.max(up, a - pa); pa = a; } }
    check('R523: 消えかけた後に次が来ても、地は濃く戻らない', before < 0.9 && up <= 0, [before, up]); }
  // In every fight, the panel of one line never jumps up from one frame to the next once it is shown.
  for (const boss of Object.keys(B)) {
    const w = sim.createWorld({ seed: 7, boss, god: true }); let pb = null, pa = 0, jump = 0;
    for (let i = 0; i < 60 * 20; i++) {
      sim.step(w, DT, IDLE); const b = w.burst, a = b ? sim.burstPanelAlpha(w) : 0;
      if (b && b === pb && w.t - b.t > 0.2) jump = Math.max(jump, a - pa);
      pa = a; pb = b;
    }
    check('R523: ' + boss + ' の札の地は途中で急に濃くならない', jump <= 0.2, jump);
  }
})();

// R549: ゼロ's short opening line began to fade before Sora's hint was queued, so the panel went see-through
// between the two. In every fight with an opening hint, the panel stays dark from the opening line to the hint.
(() => {
  for (const boss of Object.keys(B)) {
    const w = sim.createWorld({ seed: 7, boss, god: true }); let intro = null, hint = null, low = 1;
    for (let i = 0; i < 60 * 6; i++) {
      sim.step(w, DT, IDLE); const b = w.burst;
      if (b && !intro) intro = b;
      if (b && intro && b !== intro) { hint = hint || b; if (b !== hint || w.t - b.t > 0.5) break; }
      if (intro && w.t - intro.t > 0.3) low = Math.min(low, b ? sim.burstPanelAlpha(w) : 0);
    }
    if (!w.lines.hint) continue;
    check('R549: ' + boss + ' 始めの台詞からソラのヒントまで、地は濃いまま', hint && low > 0.99, [hint && hint.speaker, low]);
  }
})();

// R565: between the opening line and Sora's hint the held panel stood nearly empty for about 0.2 s (the words faded over 1/3 s,
// then the hint faded in). Measured as panel strength minus word strength over time, the empty board stays short now.
(() => {
  check('R565: BURST_SWAP_OUT がある', sim.BURST_SWAP_OUT > 0 && sim.BURST_SWAP_OUT <= 0.12, sim.BURST_SWAP_OUT);
  for (const boss of Object.keys(B)) {
    const w = sim.createWorld({ seed: 7, boss, god: true }); let intro = null, hint = null, empty = 0;
    for (let i = 0; i < 60 * 6; i++) {
      sim.step(w, DT, IDLE); const b = w.burst;
      if (b && !intro) intro = b;
      if (b && intro && b !== intro) { hint = hint || b; if (b !== hint || w.t - b.t > 0.5) break; }
      if (b && intro && w.t - intro.t > 0.3) empty += Math.max(0, sim.burstPanelAlpha(w) - sim.burstAlpha(b, w.t)) * DT;
    }
    if (!w.lines.hint || !hint) continue;
    check('R565: ' + boss + ' 始めの台詞からヒントへ渡る間、空の地が長く残らない', empty < 0.16, Math.round(empty * 1000) / 1000);
  }
  const o = { t: 0, dur: 2, holdOut: true };
  // R588: the held line keeps its words through its last frame (bt == dur) and is dropped after it, so no empty box is drawn.
  check('R565: 次が待つ台詞は終わりの直前まで文字が濃い', sim.burstAlpha(o, 1.85) > 0.99 && sim.burstAlpha(o, 2) === 1 && sim.burstAlpha(o, 2.01) === 0);
  // burstAlpha is the panel's timing; since R569 the words of such a line leave earlier (burstWordsAlpha, tested below).
  check('R565: 次が無い台詞はこれまでどおり1/3秒で消える', sim.burstAlpha({ t: 0, dur: 2, holdOut: false }, 1.85) < 0.5);
})();

// R179: the first word card comes up on the first frame of play and stops the clock. The move hint was held at
// about 6% (a ghost of 「ゆびを すべらせて うごく」 over the city) for the whole card. Now it is held full, and a hint
// caught while fading out is let go instead of staying half see-through.
(() => {
  const I = sim.INTRO, A = sim.hintAlpha;
  for (const boss of Object.keys(B)) {
    const w = sim.createWorld({ seed: 7, boss, god: true }); let g = 0;
    while (w.state !== 'play' && g++ < 2000) sim.step(w, DT, IDLE);
    sim.step(w, DT, IDLE);
    const before = A(w.stateT); sim.holdTextsForCards(w);
    check('R179: ' + boss + ' のカードの間、案内は濃い', before < 0.2 && A(w.stateT) === 1, [before, A(w.stateT)]);
  }
  const w = sim.createWorld({ seed: 7, boss: 'hikaku', god: true }); let g = 0;
  while (w.state !== 'play' && g++ < 2000) sim.step(w, DT, IDLE);
  w.stateT = I.hintT - 0.05; sim.holdTextsForCards(w);
  check('R179: 消えかけの案内はカードの間に半透明で残らない', A(w.stateT) === 0, A(w.stateT));
  w.stateT = 2; sim.holdTextsForCards(w);
  check('R179: 途中の案内の時間は変えない', w.stateT === 2, w.stateT);
})();

// R278: in ミナモ the hero stood on the river's rail before the rise. He now starts at the foot of the stone bank
// (above the water, below the bank top) and still rises to the same height as in the other fights.
(() => {
  const DT = 1 / 60, IDLE = {};
  const k = sim.createWorld({ seed: 7, boss: 'kateino' }), b = sim.createWorld({ seed: 7, boss: 'bugking' });
  const feet = k.p.y + 55;
  check('R278: ミナモでは主人公が川の柵ではなく石垣の足もとに立って始まる', feet >= 630 && feet <= 670 && b.p.y + 55 === 826 - 36, { feet, town: b.p.y });
  let g = 0; while (k.state === 'intro' && g++ < 2000) sim.step(k, DT, IDLE);
  g = 0; while (b.state === 'intro' && g++ < 2000) sim.step(b, DT, IDLE);
  check('R278: 浮いた後の高さは町と同じ', Math.abs(k.p.y - b.p.y) < 1, [k.p.y, b.p.y]);
  const n = sim.createWorld({ seed: 7, boss: 'bugking', background: 'bg_minamo' }), u = sim.createWorld({ seed: 7, boss: 'kateino', background: 'bg_nothing' });
  check('R278: 背景をミナモにした時も石垣の足もとから', n.p.y + 55 === feet && u.p.y + 55 === feet && n.options.every(o => o.y === n.p.y + 10), [n.p.y, u.p.y]);
})();

// R301: on the road the hero stood with his feet 21px under the top of the road drawn in front of him, so at the start
// of BUG KING, ヒカクマオウ and the tower fights his shoes and board were hidden. His feet now stand on that top edge.
(() => {
  const ROAD = { bg_town: 826 - 36, bg_neon: 826 - 36, bg_tower: 826 - 56 };
  for (const [id, def] of Object.entries(sim.BOSSES)) {
    if (!ROAD[def.bg]) continue;
    const w = sim.createWorld({ seed: 7, boss: id }), feet = w.p.y + 55;
    check('R301: ' + id + ' の始めに主人公の足が道の上の線に乗る', feet === ROAD[def.bg] && w.options.every(o => o.y === w.p.y + 10), { feet, road: ROAD[def.bg] });
  }
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../v5/js/shooter.js'), 'utf8');
  check('R301: 道は ROAD_TOP_Y から描く', /function drawThemeFront\(ctx, S, w\) \{\s*var t = w\.t, theme = S\.theme, x, base = ROAD_TOP_Y;/.test(src));
})();

// R314: the boss fight's move hint stayed in hiragana in adult mode; adult mode reads it in kanji now, kids mode is unchanged.
(() => {
  const old = globalThis.RYW.mode;
  globalThis.RYW.setMode('adult'); const a = sim.moveHintLines();
  check('R314: おとなモードの移動の案内は漢字まじり', a[0] === 'ドラッグで動く' && a[1] === '矢印・WASDでも動く', a);
  check('R314: おとなの案内は案内の板（420px）に収まる', a.every(l => [...l].reduce((n, c) => n + (/[ -~]/.test(c) ? 15 : 24), 0) <= 400), a);
  globalThis.RYW.setMode('kids'); const k = sim.moveHintLines();
  check('R314: こどもモードの移動の案内はひらがな（R449 で「ドラッグで」に）', k[0] === 'ドラッグで うごく' && k[1] === 'やじるし・WASD でも うごく', k);
  // R449: the field's walk help starts with ドラッグで (v5/index.html walk-help); the boss fight says the same, not 「指を滑らせて」.
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '../v5/index.html'), 'utf8');
  check('R449: ボス戦の移動の案内も町と同じ「ドラッグで」で始まる', /<div id="walk-help" class="walk-help">ドラッグで/.test(html) && a[0].startsWith('ドラッグで') && k[0].startsWith('ドラッグで') && !/指|ゆび/.test(a[0] + k[0]), [a[0], k[0]]);
  globalThis.RYW.setMode(old || 'kids');
})();

// R369: the boss fight's win band and half-HP notice stayed in kana in adult mode, unlike the town battle's 「はおとなしくなった！」.
(() => {
  const old = globalThis.RYW.mode, wide = t => Math.max(...t.split('\n').map(r => [...r].reduce((n, c) => n + (c.charCodeAt(0) < 128 ? .55 : 1), 0))) * 30;
  globalThis.RYW.setMode('adult');
  const a = id => sim.createWorld({ seed: 7, boss: id }).lines;
  check('R369: おとなの BUG KING の勝ちと半分の文は漢字まじり', a('bugking').win === 'BUG KING はおとなしくなった' && a('bugking').half === 'BUG KING は焦りだした', a('bugking'));
  check('R369: おとなのカテイノジジョウとヒカクマオウの勝ちの文', a('kateino').win === 'カテイノジジョウは\nおとなしくなった' && a('hikaku').win === 'ヒカクマオウはおとなしくなった');
  check('R369: おとなの勝ちの文は1行ずつ帯（480px）に収まる', ['bugking', 'kateino', 'hikaku'].every(id => wide(a(id).win) <= 480));
  check('R369: 上書きの win があればそれを使う', sim.createWorld({ seed: 7, boss: 'bugking', lines: { win: 'X' } }).lines.win === 'X');
  check('R369: ジブンとゼロの勝ちの文（物語の地の文）はそのまま', a('jibun').win === B.jibun.lines.win && a('zero').win === B.zero.lines.win);
  globalThis.RYW.setMode('kids');
  const k = sim.createWorld({ seed: 7, boss: 'bugking' }).lines;
  check('R369: こどもモードは今までどおり', k.win === 'BUG KING は おとなしく なった' && k.half === 'BUG KING は あせりだした' && sim.createWorld({ seed: 7, boss: 'kateino' }).lines.win === 'カテイノジジョウは おとなしく なった', k);
  globalThis.RYW.setMode(old || 'kids');
})();

// R423: RULES 4: no boss line says 壊す / こわれる / 殺す, in either mode (the half-HP notice said 「こわれかけている」).
(() => {
  const old = globalThis.RYW.mode, bad = /壊|こわれ|こわす|殺|ころす/;
  const texts = l => [l.half, l.win, l.intro && l.intro[1], l.hint && l.hint[1], l.hint2 && l.hint2[1], ...Object.values(l.bursts || {})].filter(Boolean);
  for (const mode of ['kids', 'adult']) {
    globalThis.RYW.setMode(mode);
    for (const id of Object.keys(B)) {
      const t = texts(sim.createWorld({ seed: 7, boss: id }).lines);
      check('R423: ' + mode + ' の ' + id + ' の台詞に「壊す」が無い', !t.some(x => bad.test(x)), t.filter(x => bad.test(x)));
    }
  }
  globalThis.RYW.setMode(old || 'kids');
})();

// R386: Sora's hint in the ヒカクマオウ fight quoted 「じぶんの ペース」 while adult mode names the pickup 「自分のペース」.
(() => {
  const old = globalThis.RYW.mode, q = h => (h[1].match(/「([^」]*)」/) || [])[1];
  globalThis.RYW.setMode('adult');
  const a = sim.createWorld({ seed: 7, boss: 'hikaku' }).lines.hint;
  check('R386: おとなモードのヒントのかぎかっこの中は拾う物の名前と同じ', a[0] === 'ソラ' && q(a) === sim.noticeText('paceItem') && q(a) === '自分のペース', a);
  check('R386: 上書きの hint があればそれを使う', sim.createWorld({ seed: 7, boss: 'hikaku', lines: { hint: ['ソラ', 'X'] } }).lines.hint[1] === 'X');
  check('R386: ヒントの無いボスにはヒントが足されない', !sim.createWorld({ seed: 7, boss: 'bugking' }).lines.hint && !B.bugking.lines.hint);
  // R479: the ジブン and ゼロ hints were kana in adult mode; they now read kanji-kana like the pickup name 「作る」 and the notice 「攻撃が効かない…」.
  const jw = sim.createWorld({ seed: 7, boss: 'jibun' }).lines.hint, zw = sim.createWorld({ seed: 7, boss: 'zero' }).lines.hint;
  check('R479: おとなモードのジブンのヒントは漢字かな交じり', jw[0] === 'ソラ' && jw[1] === '弾は届かない。\n「作る」の光を取ろう' && q(jw) === sim.noticeText('makeItem') && !/たま|とどか|ひかり|とろう/.test(jw[1]), jw);
  check('R479: おとなモードのゼロのヒントは漢字かな交じり', zw[0] === 'ソラ' && zw[1] === '攻撃が効かない。\nみんなの「声」を集めよう' && zw[1].startsWith(sim.noticeText('immune').replace('…', '')) && !/こうげき|きかない|こえ|あつめ/.test(zw[1]), zw);
  check('R479: おとなモードのジブンとゼロのヒントは文の中に空白を入れず、。の後で2行に分け、30字まで', [jw[1], zw[1]].every(t => !/ /.test(t) && t.split('\n').length === 2 && t.split('\n')[0].endsWith('。') && t.replace('\n', '').length <= 30), [jw, zw]);
  check('R479: 上書きの hint があればジブンでもそれを使う', sim.createWorld({ seed: 7, boss: 'jibun', lines: { hint: ['ソラ', 'Z'] } }).lines.hint[1] === 'Z');
  // R478: the カテイノジジョウ hints were kana in adult mode under the kanji band 「壁が固く、ボスへのダメージは半分」; they now read kanji-kana.
  const kw = sim.createWorld({ seed: 7, boss: 'kateino' }).lines;
  check('R478: おとなモードのカテイノジジョウのヒントは漢字かな交じり', kw.hint[0] === 'ソラ' && kw.hint[1] === '壁は固い。右下の\n「' + globalThis.RYW.word('playtest') + '」でゲームを見せよう' && !/かべ|かたい|みぎした|みせよう/.test(kw.hint[1]), kw.hint);
  check('R478: おとなモードのカテイノジジョウの2つめのヒントも漢字かな交じり', kw.hint2[0] === 'ソラ' && kw.hint2[1] === '右下の「' + globalThis.RYW.word('playtest') + '」を押してみよう' && !/みぎした|おして/.test(kw.hint2[1]), kw.hint2);
  check('R478: おとなモードのカテイノジジョウのヒントは文の中に空白を入れない', !/ /.test(kw.hint[1]) && !/ /.test(kw.hint2[1]), [kw.hint, kw.hint2]);
  check('R478: おとなモードでフクロウがいる時のカテイノジジョウのヒントも漢字かな交じり', B.kateino.lines.owlHintAdult[0] === 'サーチフクロウ' && B.kateino.lines.owlHintAdult[1] === '「' + globalThis.RYW.word('playtest') + '」で見せるといい' && !/ /.test(B.kateino.lines.owlHintAdult[1]), B.kateino.lines.owlHintAdult);
  check('R478: 上書きの hint2 があればそれを使う', sim.createWorld({ seed: 7, boss: 'kateino', lines: { hint2: ['ソラ', 'Y'] } }).lines.hint2[1] === 'Y');
  // R400: the カテイノジジョウ hints name the button the player presses (its label is word('playtest')), not 「とくぎ」.
  for (const kh of [sim.createWorld({ seed: 7, boss: 'kateino' }).lines.hint, B.kateino.lines.owlHint]) check('R400: カテイノジジョウのヒントはボタンの名前「' + globalThis.RYW.word('playtest') + '」を言う', q(kh) === globalThis.RYW.word('playtest') && !kh[1].includes('とくぎ'), kh);
  globalThis.RYW.setMode('kids');
  const kk = sim.createWorld({ seed: 7, boss: 'kateino' }).lines;
  for (const id of ['jibun', 'zero']) check('R479: こどもモードの ' + id + ' のヒントはひらがなのまま', sim.createWorld({ seed: 7, boss: id }).lines.hint[1] === B[id].lines.hint[1] && /あつめよう|とろう/.test(B[id].lines.hint[1]), B[id].lines.hint);
  check('R478: こどもモードのカテイノジジョウのヒントはひらがなのまま', kk.hint[1] === B.kateino.lines.hint[1] && kk.hint2[1] === B.kateino.lines.hint2[1] && kk.hint[1].startsWith('かべは かたい。'), [kk.hint, kk.hint2]);
  const k = sim.createWorld({ seed: 7, boss: 'hikaku' }).lines.hint;
  check('R386/R427: こどもモードのヒントはひらがなの名前を引く', k[1] === 'すうじに あたると よわる。\nみどりの「じぶんの ペース」で もどる' && q(k) === sim.noticeText('paceItem'), k);
  // R427: the pickup comes up 9 s after the hint, so the hint says what to look for (みどり, the pickup's colour) and what it does (もどる).
  check('R427: ヒカクマオウのヒントは拾う物の色と、拾うと戻ることを言う', k[1].includes('みどりの「') && k[1].endsWith('で もどる') && !k[1].includes('とろう'), k);
  // R432: adult mode says it in kanji like its notices, and names what goes down (攻撃力).
  check('R427/R432: おとなモードのヒントは拾う物の色と、拾うと戻ることを漢字で言う', a[1].includes('緑の「') && a[1].endsWith('で1段戻る') && !a[1].includes('とろう'), a);
  check('R432: おとなモードのヒントは何が下がるか（攻撃力）を言い、ひらがなの「すうじ」「よわる」「もどる」を使わない', a[1].includes('攻撃力が下がる') && a[1].startsWith('数字に当たると') && !/すうじ|よわる|もどる/.test(a[1]), a);
  check('R459: おとなモードのヒカクマオウのヒントは、文の中に空白を入れない', !/ /.test(a[1]) && a[1] === '数字に当たると攻撃力が下がる。\n緑の「自分のペース」で1段戻る', a);
  // R737: the adult hint says how far the attack comes back (1段), the same word as the pickup notice 「攻撃力が1段戻った！」.
  check('R737: おとなモードのヒントの「1段」は、拾った時の知らせと同じ言葉', a[1].includes('1段戻る') && (globalThis.RYW.setMode('adult'), sim.noticeText('pace')).includes('1段戻った') && (globalThis.RYW.setMode('kids'), true), a);
  for (const h of [a, k]) check('R427: ヒカクマオウのヒントは2行で、空白をのぞいて30字まで', h[1].split('\n').length === 2 && h[1].replace(/[\s]/g, '').length <= 30, h);
  globalThis.RYW.setMode(old || 'kids');
})();

// R370: the challenge guide and the stage-clear band stayed in kana in adult mode.
(() => {
  const old = globalThis.RYW.mode, wide = t => Math.max(...t.split('\n').map(r => [...r].reduce((n, c) => n + (c.charCodeAt(0) < 128 ? .55 : 1), 0))) * 30;
  globalThis.RYW.setMode('adult');
  const a = sim.createWorld({ seed: 7, mode: 'challenge' }).lines;
  check('R370: おとなのチャレンジの案内は漢字まじり', a.intro[1] === 'ビートに合わせて 押してみよう' && a.win === '次のステージ！', a);
  // The intro band (24px) is narrow after the name tag, so the line has a space to fold at a word, not in the middle of 押して.
  check('R370: おとなの案内は語の切れ目で折れ、各部分が名札の横（265px）に収まる', a.intro[1].split(' ').every(r => wide(r) * 24 / 30 <= 265) && wide(a.win) <= 480, a.intro[1]);
  const a5 = sim.createWorld({ seed: 7, mode: 'challenge', startStage: 5 }).lines;
  check('R370: どのステージでもおとなの案内', a5.intro[1] === 'ビートに合わせて 押してみよう' && a5.win === '次のステージ！', a5);
  globalThis.RYW.setMode('kids');
  const k = sim.createWorld({ seed: 7, mode: 'challenge' }).lines;
  check('R370: こどもモードのチャレンジの案内は今までどおり', k.intro[1] === 'ビートに あわせて おしてみよう' && k.win === 'つぎの ステージ！', k);
  globalThis.RYW.setMode(old || 'kids');
})();

// R327: the boss band's hint label (ダメージ 2ばい / はんぶん / こうげき) stayed in hiragana in adult mode; adult mode reads it in kanji now.
(() => {
  const old = globalThis.RYW.mode, wide = t => [...t].reduce((n, c) => n + (c.charCodeAt(0) < 128 ? .58 : 1), 0) * 24;
  globalThis.RYW.setMode('adult'); const a = ['crack', 'half', 'power'].map(k => sim.bandLabel(k, 10));
  check('R327: おとなモードの上の帯の字は漢字まじり', a[0] === 'ボスへのダメージ2倍、残り10秒' && a[1] === '壁が固く、ボスへのダメージは半分' && a[2] === '自分の攻撃力', a);
  check('R327: おとなの字も画面の中（右端520から左へ500px）と棒の手前（430から左へ）に収まる', wide(a[0]) <= 500 && wide(a[1]) <= 500 && wide(a[2]) <= wide('きみの こうげき'), a.map(wide));
  check('R461: おとなのひびの帯は空白が無く、結果と残り時間を読点で区切る', !/[ 　]/.test(a[0]) && a[0].split('、').length === 2, a[0]);
  check('R422: おとなの「半分」の帯は、理由と結果を読点で区切った一文', a[1].split('、').length === 2 && a[1].endsWith('は半分') && !/ 半分/.test(a[1]), a[1]);
  globalThis.RYW.setMode('kids'); const k = ['crack', 'half', 'power'].map(k => sim.bandLabel(k, 10));
  check('R327/R390: こどもモードの上の帯の字は今までどおり（はんぶんの時は かたい かべ の理由つき）', k[0] === 'ボスへの ダメージ 2ばい 10' && k[1] === 'かたい かべ ボスへの ダメージ はんぶん' && k[2] === 'きみの こうげき', k);
  globalThis.RYW.setMode(old || 'kids');
})();

// R328: the notices about damage and attack power (ひびが はいった / こうげきりょく が さがった / もどった) stayed in hiragana in adult mode.
(() => {
  const old = globalThis.RYW.mode, wide = t => [...t].reduce((n, c) => n + (c.charCodeAt(0) < 128 ? .58 : 1), 0) * 24;
  globalThis.RYW.setMode('adult'); const a = ['crack', 'down', 'pace'].map(k => sim.noticeText(k));
  check('R428: おとなモードの「下がっていない」も漢字まじりで、1行が箱（440px）に収まる', sim.noticeText('paceKeep') === '自分のペースで作った。\n攻撃力は下がっていない' && sim.noticeText('paceKeep').split('\n').every(r => wide(r) <= 440));
  check('R328: おとなモードのお知らせは漢字まじり', a[0] === 'ひびが入った！\n10秒間ボスへのダメージ2倍' && a[1] === '数字に当たって攻撃力が下がった' && a[2] === '自分のペースで作った。\n攻撃力が1段戻った！', a);
  check('R461: おとなモードのひびのお知らせは、文の中に空白を入れない', !/[ 　]/.test(a[0]), a[0]);
  check('R460: おとなモードの「下がった」「戻った」のお知らせは、文の中に空白を入れない', !/[ 　]/.test(a[1]) && !/[ 　]/.test(a[2]), a);
  check('R328: おとなのお知らせは1行ずつ箱の中（440px）に収まる', a.every(t => t.split('\n').every(l => wide(l) <= 440)), a.map(t => t.split('\n').map(wide)));
  const b = ['immune', 'paceItem', 'makeItem'].map(k => sim.noticeText(k));
  check('R328: おとなモードの「攻撃が効かない」と拾う物の名前も漢字まじり', b.join('|') === '攻撃が効かない…|自分のペース|作る', b);
  globalThis.RYW.setMode('kids'); const k = ['crack', 'down', 'pace'].map(k => sim.noticeText(k));
  check('R328: こどもモードの「こうげきが きかない」と拾う物の名前は今までどおり', ['immune', 'paceItem', 'makeItem'].map(k => sim.noticeText(k)).join('|') === 'こうげきが きかない…|じぶんの ペース|つくる');
  check('R428: こどもモードの「さがって いない」も1行が箱（440px）に収まる', sim.noticeText('paceKeep') === 'じぶんの ペースで つくった。\nこうげきりょく は さがって いない' && sim.noticeText('paceKeep').split('\n').every(r => wide(r) <= 440));
  check('R328: こどもモードのお知らせは今までどおり', k[0] === 'ひびが はいった！\n10びょう ダメージ 2ばい' && k[1] === 'すうじに あたって こうげきりょく が さがった' && k[2] === 'じぶんの ペースで つくった。\nこうげきりょく が 1だん もどった！', k);
  globalThis.RYW.setMode(old || 'kids');
})();

// R329: the ジブン and ゼロ progress notices (いろが もどる / しゅごれいが つながった) stayed in hiragana in adult mode.
(() => {
  const old = globalThis.RYW.mode;
  globalThis.RYW.setMode('adult'); const a = [sim.noticeText('made', '1/3'), sim.noticeText('voice', '2/5')];
  check('R329: おとなモードの進み具合のお知らせは漢字まじり（ジブンはボスの名前なのでカタカナ）', a[0] === 'ジブンに色が戻る (1/3)' && a[1] === '守護霊がつながった (2/5)', a);
  check('R329: おとなモードのジブン戦の帯は「色」', sim.bandLabel('color') === '色');
  globalThis.RYW.setMode('kids'); const k = [sim.noticeText('made', '1/3'), sim.noticeText('voice', '2/5')];
  check('R329: こどもモードの進み具合のお知らせは今までどおり', k[0] === 'ジブンに いろが もどる (1/3)' && k[1] === 'しゅごれいが つながった (2/5)', k);
  check('R329: こどもモードのジブン戦の帯は「いろ」のまま', sim.bandLabel('color') === 'いろ');
  globalThis.RYW.setMode(old || 'kids');
})();

// R330: the skill button labels (みんなの こえ / ためる / フク やすみ ...) and the ゼロ ready notice stayed in hiragana in adult mode.
(() => {
  const old = globalThis.RYW.mode, wide = t => [...t].reduce((n, c) => n + (c.charCodeAt(0) < 128 ? .58 : 1), 0) * 24, keys = ['voices', 'rest', 'release', 'charging', 'broke', 'top'];
  globalThis.RYW.setMode('adult'); const a = keys.map(k => sim.skillLabel(k)).concat(sim.skillLabel('voice', '2/5'));
  check('R330: おとなモードのとくぎボタンの字は漢字まじり', a.join('|') === 'みんなの声|フク 休み|放す！|ため中|切れた！|特技|声 2/5', a);
  check('R330: おとなのボタンの字はボタンの中（枠と余白を除いた168px）に収まる', a.every(t => wide(t) <= 168) && wide(sim.skillLabel('voice', '12/12')) <= 168, a.map(wide));
  check('R330: おとなモードの「みんなの声」に変わったお知らせも漢字まじりで箱（440px）に収まる', sim.noticeText('ready') === '特技が「みんなの声」に変わった！' && wide(sim.noticeText('ready')) <= 440);
  const z = world({ boss: 'zero' }); for (let i = 0; i < z.m.voices.length; i++) sim.debugCollect(z);
  check('R330: おとなモードでゼロ戦の声を全部集めると、出るお知らせも漢字まじり', z.m.ready && z.toast && z.toast.text === '特技が「みんなの声」に変わった！', z.toast);
  const z2 = world({ boss: 'zero', lines: { ready: 'ちがう ことば' } }); for (let i = 0; i < z2.m.voices.length; i++) sim.debugCollect(z2);
  check('R330: 呼び出し側が lines.ready を変えた時は、その文のまま', z2.toast && z2.toast.text === 'ちがう ことば', z2.toast);
  globalThis.RYW.setMode('kids'); const k = keys.map(k => sim.skillLabel(k)).concat(sim.skillLabel('voice', '2/5'));
  check('R330: こどもモードのとくぎボタンの字は今までどおり', k.join('|') === 'みんなの こえ|フク やすみ|はなす！|ためちゅう|きれた！|とくぎ|こえ 2/5', k);
  check('R330: こどもモードのお知らせは今までどおり', sim.noticeText('ready') === 'とくぎが「みんなの こえ」に かわった！');
  globalThis.RYW.setMode(old || 'kids');
})();

// R331: the pause screen (ひとやすみ) and the choices after a loss (すぐ やりなおす / まちに もどる) stayed in hiragana in adult mode.
(() => {
  const old = globalThis.RYW.mode, keys = ['pause', 'retry', 'town'];
  globalThis.RYW.setMode('adult');
  check('R331: おとなモードの一時停止と負けた後のボタンは漢字まじり', keys.map(k => sim.panelLabel(k)).join('|') === '一休み|すぐやり直す|町に戻る', keys.map(k => sim.panelLabel(k)));
  globalThis.RYW.setMode('kids');
  check('R331: こどもモードは今までどおり', keys.map(k => sim.panelLabel(k)).join('|') === 'ひとやすみ|すぐ やりなおす|まちに もどる', keys.map(k => sim.panelLabel(k)));
  globalThis.RYW.setMode(old || 'kids');
})();

// R332: the loading screen before a boss fight (ボスせんを じゅんびちゅう…) stayed in hiragana in adult mode.
(() => {
  const old = globalThis.RYW.mode;
  globalThis.RYW.setMode('adult');
  check('R332: おとなモードのボス戦の準備中は漢字まじり', sim.panelLabel('loading') === 'ボス戦を準備中…', sim.panelLabel('loading'));
  globalThis.RYW.setMode('kids');
  check('R332: こどもモードは今までどおり', sim.panelLabel('loading') === 'ボスせんを じゅんびちゅう…', sim.panelLabel('loading'));
  globalThis.RYW.setMode(old || 'kids');
})();

// R333: the "if (バリア) → ふせぐ" line when the barrier blocks a hit stayed in hiragana in adult mode.
(() => {
  const old = globalThis.RYW.mode;
  globalThis.RYW.setMode('adult');
  check('R333: おとなモードのバリアの if は漢字まじり', sim.panelLabel('ifBarrier') === 'if (バリア) → 防ぐ', sim.panelLabel('ifBarrier'));
  globalThis.RYW.setMode('kids');
  check('R333: こどもモードは今までどおり', sim.panelLabel('ifBarrier') === 'if (バリア) → ふせぐ', sim.panelLabel('ifBarrier'));
  globalThis.RYW.setMode(old || 'kids');
})();

// R469: the lone weapon name in the boss HUD had no label, so it read like a name for the beat row.
(() => {
  const old = globalThis.RYW.mode;
  globalThis.RYW.setMode('adult');
  check('R469: おとなモードの武器のラベルはメニューと同じ「武器」', sim.weaponLabel() === '武器', sim.weaponLabel());
  globalThis.RYW.setMode('kids');
  check('R469: こどもモードは「ぶき」', sim.weaponLabel() === 'ぶき', sim.weaponLabel());
  globalThis.RYW.setMode(old || 'kids');
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../v5/js/shooter.js'), 'utf8');
  check('R469: 武器の名前の前にラベルを描く', /outlinedText\(ctx, wl, 22,[^\n]*\n[^\n]*WEAPONS\[0\]\.name, 22 \+ ctx\.measureText\(wl\)/.test(src));
})();

// R526: on a phone the move hint's plate held one line in a box made for two, so it read as an empty dark board.
(() => {
  const ph = sim.moveHintPlate(true, 168), pc = sim.moveHintPlate(false, 168);
  check('R526: スマホの案内の板は1行に合う高さ', ph.h === 54 && ph.y === sim.INTRO.hintPlateT, JSON.stringify(ph));
  check('R526: スマホの案内の板は字の幅＋左右32px で真ん中', ph.w === 232 && ph.x === (540 - 232) / 2, JSON.stringify(ph));
  check('R526: 長い字でも画面の左右60pxの内に収まる', sim.moveHintPlate(true, 900).w === 420);
  check('R526: キーボードのある所は2行の板のまま', pc.x === 60 && pc.w === 420 && pc.h === 82 && pc.y === sim.INTRO.hintPlateT, JSON.stringify(pc));
})();

// R541: the guardrail and its posts showed through the move hint's plate behind the words.
(() => {
  const m = /rgba\((\d+),(\d+),(\d+),([\d.]+)\)/.exec(sim.moveHintFill ? sim.moveHintFill() : '');
  check('R541: 案内の板はほぼ透けない（0.9以上）', !!m && Number(m[4]) >= 0.9, m && m[0]);
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../v5/js/shooter.js'), 'utf8');
  check('R541: 案内の板はこの色で塗る', /ctx\.fillStyle = moveHintFill\(\); rr\(ctx, hp\.x, hp\.y, hp\.w, hp\.h, 14\)/.test(src));
})();

// R546: on a phone the entrance band's words showed over the houses while its plate was still faint.
(() => {
  const I = sim.INTRO;
  check('R546: 始まりの帯の板は0.85以上の濃さ', sim.INTRO_PLATE_FILL >= 0.85, sim.INTRO_PLATE_FILL);
  let bad = null, full = 0;
  for (let s = 0; s < I.end; s += 0.001) {
    const b = sim.introBandAlpha(s), wds = sim.introWordsAlpha(s);
    if (wds > 0 && b * sim.INTRO_PLATE_FILL < 0.35) bad = bad || [s, b, wds];
    if (wds > b + 1e-9) bad = bad || [s, b, wds];
    if (wds >= 0.999) full += 0.001;
  }
  check('R546: 帯の字は板が出てから出て、板より先に消える', !bad, bad);
  check('R546: 帯の字がはっきり読める時間は0.8秒以上のまま', full >= 0.8, full);
})();

// R554: on a phone the band was caught going out with grey words on a half-faded plate. While the words show, the plate is at full strength.
(() => {
  const I = sim.INTRO, plateR = (540 + 12 * 31 + 10 + 48) / 2;
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../v5/js/shooter.js'), 'utf8');
  let bad = null, plateOn = 0;
  for (let s = 0; s < I.end; s += 0.001) {
    const p = sim.introPlateAlpha(s), wds = sim.introWordsAlpha(s), b = sim.introBandAlpha(s);
    if (wds > 0 && p < 0.85) bad = bad || [s, p, wds];
    if (p < b - 1e-9) bad = bad || ['plate', s, p, b];
    if (p > 0) plateOn += 0.001;
  }
  check('R554: 帯の字が出ている間、板はいつも85%以上の濃さ', !bad, bad);
  check('R554: 帯の板は帯の時間の外では出ない', sim.introPlateAlpha(I.textEnd) === 0 && sim.introPlateAlpha(I.linesT) === 0, plateOn);
  check('R554: 板を塗る前に板の濃さを使う', /ctx\.globalAlpha = introPlateAlpha\(w\.stateT\);\s*ctx\.fillStyle = 'rgba\(8,14,34,' \+ INTRO_PLATE_FILL/.test(src));
  // the plate comes in ahead of the words; the boss riding in must still keep clear of it while it is half up or more
  for (const boss of Object.keys(B)) {
    const w = sim.createWorld({ seed: 7, boss }); let worst = Infinity, g = 0, rows = 0;
    while (w.state === 'intro' && g++ < 1000) {
      sim.step(w, DT, IDLE);
      const a = sim.introPlateAlpha(w.stateT);
      const top = w.b.y - B[boss].drawH / 2, bottom = w.b.y + B[boss].drawH / 2;
      if (w.state !== 'intro' || a < 0.5 || bottom < I.plateT || top > I.plateT + I.plateH) continue;
      rows++; worst = Math.min(worst, w.b.x - B[boss].drawH / 2 - plateR);
    }
    check('R554: ' + boss + ' は板が見えている間、板の右に離れている', rows > 0 && worst >= 0, [rows, worst]);
  }
})();

// R569: the last line (nothing queued after it) faded words, gold tag and panel together, so a phone caught grey words and a
// dark lump of a tag on a see-through panel. Now the words leave while the panel is still 85% up, then the panel fades alone.
(() => {
  if (!sim.burstWordsAlpha) { check('R569: burstWordsAlpha がある', false); return; }
  for (const boss of ['kateino', 'hikaku']) {
    const w = world({ boss }); w.burst = null; w.burstQ = [];
    sim.burst(w, 'ソラ', 'さいごの ヒント', 2.4); run(w, DT); const o = w.burst;
    let thin = 0, seen = 0, panelLow = 1, wordsFull = 1;
    while (w.burst === o) {
      sim.step(w, DT, IDLE); if (w.burst !== o) break;
      const pa = sim.burstPanelAlpha(w), wa = sim.burstWordsAlpha(w), bt = w.t - o.t;
      if (bt > 0.3 && bt < o.dur - 0.4) wordsFull = Math.min(wordsFull, wa);
      if (bt > o.dur / 2 && wa > 0.02) { seen++; panelLow = Math.min(panelLow, pa); if (pa < 0.85) thin++; }
    }
    check('R569: ' + boss + ' 最後の台詞は、文字が出ている間は地が85%より濃い', seen > 0 && thin === 0 && panelLow >= 0.85, [seen, thin, panelLow]);
    check('R569: ' + boss + ' 最後の台詞も読む間は文字が濃い', wordsFull > 0.99, wordsFull);
  }
  // In every fight, the words of one line never jump up from one frame to the next once shown (o.out cuts, chainIn).
  for (const boss of Object.keys(B)) {
    const w = sim.createWorld({ seed: 7, boss, god: true }); let pb = null, pa = 0, jump = 0;
    for (let i = 0; i < 60 * 20; i++) {
      sim.step(w, DT, IDLE); const b = w.burst, a = b ? sim.burstWordsAlpha(w) : 0;
      if (b && b === pb && w.t - b.t > 0.2) jump = Math.max(jump, a - pa);
      pa = a; pb = b;
    }
    check('R569: ' + boss + ' の台詞の文字は途中で急に濃くならない', jump <= 0.2, jump);
  }
  // A line cut short while coming in never shows its words brighter than its own fade allows.
  { const o = { t: 0, dur: 0.3, out: 0.15, chainIn: true }; const w = { t: 0.16, burst: o };
    check('R569: 短く切られた台詞の文字は burstAlpha より濃くならない', sim.burstWordsAlpha(w) <= sim.burstAlpha(o, 0.16) + 1e-9, [sim.burstWordsAlpha(w), sim.burstAlpha(o, 0.16)]); }
  // A line handed over to the next keeps R565's timing: the words stay up until just before the swap.
  { const o = { t: 0, dur: 2, holdOut: true }; const w = { t: 1.85, burst: o };
    check('R569: 次が待つ台詞の文字は R565 のまま', sim.burstWordsAlpha(w) === sim.burstAlpha(o, 1.85) && sim.burstWordsAlpha(w) > 0.99); }
})();

// R572: a phone caught ヒカクマオウ's opening line in its fade-in: grey words on a see-through panel. The words now come in
// only once the panel is 85% up; a line that takes over a held panel (chainIn) keeps its timing.
(() => {
  for (const boss of Object.keys(B)) {
    const w = sim.createWorld({ seed: 7, boss, god: true }); let seen = 0, thin = 0, panelLow = 1, full = 0, pb = null;
    for (let i = 0; i < 60 * 20; i++) {
      sim.step(w, DT, IDLE); const b = w.burst; if (!b) { pb = null; continue; }
      const bt = w.t - b.t, wa = sim.burstWordsAlpha(w), pa = sim.burstPanelAlpha(w);
      if (b !== pb && b.chainIn) { pb = b; continue; }
      if (b.chainIn) continue;
      pb = b;
      if (bt < 1 / 6 && wa > 0.02) { seen++; panelLow = Math.min(panelLow, pa); if (pa < 0.85) thin++; }
      if (bt > 0.2 && bt < b.dur - 0.4 && wa > 0.99) full++;
    }
    check('R572: ' + boss + ' 出てくる台詞は、文字が出る時は地が85%より濃い', seen > 0 && thin === 0 && panelLow >= 0.85, [seen, thin, panelLow]);
    check('R572: ' + boss + ' 出た後の台詞の文字は濃い', full > 0, full);
  }
  // R587: the R572 rule (no words on a thin panel) still holds above; since R587 the panel and the words come in together,
  // so 0.1 s in there is neither a thin panel nor an empty one (the old check asserted that empty panel).
  { const o = { t: 0, dur: 2 }; const w = { t: 0.1, burst: o };
    check('R572/R587: 出始めの台詞は、地と文字が一緒に濃く出る', sim.burstPanelAlpha(w) === 1 && sim.burstWordsAlpha(w) === 1, [sim.burstPanelAlpha(w), sim.burstWordsAlpha(w)]); }
  { const o = { t: 0, dur: 2, chainIn: true }; const w = { t: 0.1, burst: o };
    // R588: the line that takes over a held panel no longer fades its words in (grey words over the neon city); they are full at once.
    check('R572/R588: 前の地を引きつぐ台詞も、出始めから字が濃い', sim.burstPanelAlpha(w) === 1 && sim.burstWordsAlpha(w) === 1, [sim.burstPanelAlpha(w), sim.burstWordsAlpha(w)]); }
})();

// R587: a phone caught an empty dark box at the top of the ヒカクマオウ fight (its opening line coming in). A line that does not take
// over a held panel now shows its panel and words in the same frame, in every boss fight, and a line cut short never jumps up.
(() => {
  for (const boss of Object.keys(B)) {
    const w = sim.createWorld({ seed: 7, boss, god: true }); let empty = 0, seen = 0;
    for (let i = 0; i < 60 * 20; i++) {
      sim.step(w, DT, IDLE); const b = w.burst; if (!b || b.chainIn) continue;
      const bt = w.t - b.t; if (bt >= b.dur - (b.out || 1 / 3)) continue; // going out keeps R569
      const pa = sim.burstPanelAlpha(w), wa = sim.burstWordsAlpha(w);
      if (pa > 0.02) { seen++; if (wa < 0.99) empty++; }
    }
    check('R587: ' + boss + ' 出てくる台詞に、字のない空の地のコマが無い', seen > 0 && empty === 0, [seen, empty]);
  }
  // 0.05 s in (inside the old 1/6 s fade-in, before the fade-out starts) a long-enough line is fully up, panel and words.
  { const o = { t: 0, dur: 0.5, out: 0.15 }; const w = { t: 0.05, burst: o };
    check('R587: 出始め0.05秒の台詞は、地も字も濃い', sim.burstPanelAlpha(w) === 1 && sim.burstWordsAlpha(w) === 1, [sim.burstPanelAlpha(w), sim.burstWordsAlpha(w)]); }
  // A line cut so short that it is already leaving inside the first 1/6 s follows its fade-out, never above it, and frame by frame never rises.
  { const o = { t: 0, dur: 0.2, out: 0.15 }; let prev = 2, rose = false;
    for (let s = 0.06; s < 0.2; s += 0.005) { const a = sim.burstPanelAlpha({ t: s, burst: o }); if (a > prev + 1e-9) rose = true; prev = a; }
    const w = { t: 0.1, burst: o };
    check('R587: 短く切られた台詞は、出始めでも消えていく時間に合わせて薄くなり、上に跳ねない', Math.abs(sim.burstPanelAlpha(w) - 0.1 / 0.15) < 1e-9 && sim.burstWordsAlpha(w) <= sim.burstPanelAlpha(w) + 1e-9 && !rose, [sim.burstPanelAlpha(w), sim.burstWordsAlpha(w), rose]); }
})();

// R573: coming in, the band's words never show half-faded: they are off until the plate is full, then fully on.
(() => {
  const I = sim.INTRO; let bad = null, sawOn = false;
  for (let s = I.linesT; s < I.textEnd; s += 0.0005) {
    const b = sim.introBandAlpha(s), wds = sim.introWordsAlpha(s), p = sim.introPlateAlpha(s);
    const leaving = (I.textEnd - s) * 6 < (s - I.linesT) * 8;
    if (leaving) break;
    if (wds > 0 && wds < 1) bad = bad || ['half', s, wds];
    if (wds > 0 && p < 0.999) bad = bad || ['plate', s, p];
    if (wds === 1) sawOn = true;
  }
  check('R573: 帯の字は入ってくる時に半分の薄さで出ない', !bad && sawOn, bad);
})();

// R576: coming in, the band's dark plate never shows without its words (a phone caught an empty plate over the stone wall).
(() => {
  const I = sim.INTRO; let bad = null, sawOn = false;
  // from one 1/60 s frame after the band's start (the band is fully in within that first frame)
  for (let s = I.linesT + 1 / 60; s < I.textEnd; s += 0.0005) {
    const wds = sim.introWordsAlpha(s), p = sim.introPlateAlpha(s);
    if ((I.textEnd - s) * 6 < 1) break;
    if (p > 0.02 && wds < 1) bad = bad || [s, p, wds];
    if (p >= 0.999 && wds === 1) sawOn = true;
  }
  check('R576: 帯の板は入ってくる時に字のない空の板で出ない', !bad && sawOn, bad);
  // in the game loop (1/60 s frames), the first frame with the band already shows plate and words together
  for (const boss of Object.keys(B)) {
    const w = sim.createWorld({ seed: 7, boss }); let empty = 0, g = 0;
    while (w.state === 'intro' && g++ < 1000) {
      sim.step(w, DT, IDLE); const s = w.stateT;
      if (s <= I.linesT || s >= I.textEnd || (I.textEnd - s) * 6 < 1) continue; // going out keeps R554
      if (sim.introPlateAlpha(s) > 0.02 && sim.introWordsAlpha(s) === 0) empty++;
    }
    check('R576: ' + boss + ' 始まりの帯に空の板のコマが無い', empty === 0, empty);
  }
})();

// R574: ソラ's gold name tag never shows half-faded (brown) while the hint's words fade in on a held, dark panel.
(() => {
  let bad = null, sawOn = false;
  for (let a = 0; a <= 1.0001; a += 0.01) {
    const v = sim.panelTagAlpha(Math.min(1, a), 1);
    if (v > 0 && v < 1) bad = bad || [a, v];
    if (v === 1) sawOn = true;
  }
  check('R574: 地が出ている間、名前の札は半分の薄さで出ない', !bad && sawOn && sim.panelTagAlpha(0.2, 1) === 0 && sim.panelTagAlpha(1, 1) === 1, bad);
  // When the panel itself is fading (not held), the tag goes with the panel, never brighter than it.
  check('R574: 地が薄い時、札は地より濃くならない', sim.panelTagAlpha(0.9, 0.6) === 0.6 && sim.panelTagAlpha(0.3, 0.3) === 0);
})();

// R575: on a tall phone the bands above and below the boss stage are plain dark, not the blurred background picture.
(() => {
  const src = require('fs').readFileSync(shooterPath, 'utf8');
  check('R575: 縦長のスマホでは、上下の帯にぼかした背景の絵を出さない',
    /\.ryw-shooter\.rs-tall \.rs-backdrop\{background-image:none!important\}/.test(src) &&
    /classList\.toggle\('rs-tall', ih \/ iw > H \/ W \+ \.02\)/.test(src));
})();

// R588: a phone caught ヒカクマオウ's opening line in its hand-over to the hint: grey words on the panel over the bright neon city.
// When one line hands the panel to the next, the words now turn over in one frame: never dim words on a held or taken-over panel.
(() => {
  let swapBosses = 0;
  for (const boss of Object.keys(B)) {
    const w = sim.createWorld({ seed: 7, boss, god: true }); let seen = 0, dim = 0, swaps = 0, prev = null;
    for (let i = 0; i < 60 * 20; i++) {
      sim.step(w, DT, IDLE); const b = w.burst;
      if (b && prev && b !== prev && b.chainIn) swaps++;
      prev = b; if (!b || !(b.holdOut || b.chainIn)) continue;
      if (!b.holdOut && w.t - b.t >= b.dur - (b.out || 1 / 3)) continue; // the last line going out keeps R569
      const pa = sim.burstPanelAlpha(w), wa = sim.burstWordsAlpha(w);
      if (pa > 0.02) { seen++; if (wa < 0.99) dim++; }
    }
    check('R588: ' + boss + ' 台詞が次へ渡る間、薄い字のコマが無い', dim === 0 && (seen === 0 || swaps > 0), [seen, dim, swaps]);
    if (swaps > 0) swapBosses++;
  }
  check('R588: 台詞が渡るボス戦が3つ以上あり、上の確かめに中身がある', swapBosses >= 3, swapBosses);
  const o = { t: 0, dur: 2, holdOut: true };
  check('R588: 次が待つ台詞は最後のコマまで字が濃く、終わると消える', sim.burstWordsAlpha({ t: 2, burst: o }) === 1 && sim.burstAlpha(o, 2.01) === 0);
})();

// R796: with many weapons the pale カテイノジジョウ looked solid white (white flash every 0.12 s plus a bright copy on every hit).
// White (whiteT) or strongly bright (flash over 0.5) in under 35% of the frames (before R796: 64 to 79%). The bright copy then fades out by 0.14 s.
(() => {
  for (const boss of ['bugking', 'kateino', 'hikaku']) {
    const w = world({ boss, god: true, weapons: ['rapid', 'twin', 'letter'] }); let fr = 0, lit = 0, hits = w.stats.hits;
    for (let i = 0; i < 60 * 6 && w.state === 'play'; i++) { sim.step(w, DT, IDLE); fr++; if (w.b.whiteT > 0 || w.b.flash > 0.5) lit++; }
    check('R796: ' + boss + ' 弾を受け続けても白く光るのは35%未満', w.stats.hits - hits > 10 && lit / fr < 0.35, [fr, lit, w.stats.hits - hits]);
  }
  check('R796: 白い光の間は0.25秒', sim.BOSS_FLASH_GAP === 0.25);
})();

// R821: on a hit the pale カテイノジジョウ turned solid white (square-46). Its white and bright copies are dimmer; the other bosses keep theirs.
(() => {
  const B = sim.BOSSES, k = sim.bossHitLight(B.kateino), d = sim.bossHitLight(B.bugking);
  check('R821: カテイノジジョウは当たった時の白と明るさを弱めるが、光は残す', k[0] >= 0.25 && k[0] <= 0.45 && k[1] >= 0.15 && k[1] <= 0.25, k);
  check('R821: ほかのボスの当たった時の光は前のまま', d[0] === 0.6 && d[1] === 0.55 && sim.bossHitLight(B.zero).join() === '0.6,0.55', d);
})();
// R830: the gold-and-red ヒカクマオウ washed out to cream on a hit (square-48), so it uses the same dim light as カテイノジジョウ.
(() => {
  const h = sim.bossHitLight(sim.BOSSES.hikaku);
  check('R830: ヒカクマオウも当たった時の白と明るさを弱めるが、光は残す', h[0] >= 0.25 && h[0] <= 0.45 && h[1] >= 0.15 && h[1] <= 0.25, h);
})();

// R803: the riding frames had a cut-off magenta stripe of key colour on rows 244-246 (a purple line under the scooter in every boss fight).
// The real PNGs are decoded here; after clearMagenta on the rows the shooter cleans, no magenta remains there, and the cyan glow stays.
(() => {
  const fs = require('fs'), zlib = require('zlib');
  function png(file) {
    const b = fs.readFileSync(file); let i = 8, w = 0, h = 0, idat = [];
    while (i < b.length) { const n = b.readUInt32BE(i), t = b.toString('latin1', i + 4, i + 8), c = b.subarray(i + 8, i + 8 + n); if (t === 'IHDR') { w = c.readUInt32BE(0); h = c.readUInt32BE(4); if (c[8] !== 8 || c[9] !== 6) throw new Error('RGBA8 only'); } if (t === 'IDAT') idat.push(c); i += 12 + n; }
    const raw = zlib.inflateSync(Buffer.concat(idat)), st = w * 4, out = new Uint8ClampedArray(w * h * 4); let o = 0;
    for (let y = 0; y < h; y++) { const f = raw[o++]; for (let x = 0; x < st; x++) { const a = x >= 4 ? out[y * st + x - 4] : 0, up = y ? out[(y - 1) * st + x] : 0, c = x >= 4 && y ? out[(y - 1) * st + x - 4] : 0; let v = raw[o++]; if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1; else if (f === 4) { const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; } out[y * st + x] = v & 255; } }
    return { w, h, d: out };
  }
  // R1143: hikaku_r0_c2 and hikaku_r2_c0 hold the scepter in the other hand, so the idle loop flipped the king every 0.6s (square-48).
  // Each idle frame as drawn (mirrored when listed) must overlap frame 0_0 more than its own mirror image does.
  {
    const mask = (r, c, flip) => { const im = png(path.join(__dirname, '..', 'v5', 'assets', 'hikaku', 'hikaku_r' + r + '_c' + c + '.png')), m = []; for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const sx = Math.floor((flip ? 31 - x : x) * im.w / 32), sy = Math.floor(y * im.h / 32); m.push(im.d[(sy * im.w + sx) * 4 + 3] > 15); } return m; };
    const iou = (a, b) => { let i = 0, u = 0; for (let k = 0; k < a.length; k++) { if (a[k] && b[k]) i++; if (a[k] || b[k]) u++; } return i / u; };
    const H = sim.BOSSES.hikaku, ref = mask(0, 0, false);
    for (let c = 0; c < 3; c++) {
      const mir = sim.bossFrameMirrored(H, [0, c]), drawn = iou(ref, mask(0, c, mir)), other = iou(ref, mask(0, c, !mir));
      check('R1143: ヒカクマオウの待ちのコマ 0_' + c + ' は 0_0 と同じ向きで描く', drawn > other, [mir, drawn, other]);
    }
    check('R1143: ヒカクマオウの当たったコマ 2_0 は杖を右に戻すため左右を返し、2_1 はそのまま', sim.bossFrameMirrored(H, [2, 0]) && !sim.bossFrameMirrored(H, [2, 1]));
    check('R1143: ほかのボスのコマは左右を返さない', ['bugking', 'kateino', 'zero'].every(id => [0, 1, 2].every(r => [0, 1, 2].every(c => !sim.bossFrameMirrored(sim.BOSSES[id], [r, c])))));
  }
  const plan = sim.keyStripe().ryosei;
  check('R803: 乗った絵（ryosei の2行目）の下の端を掃除する', plan && plan.row === 1 && Math.floor(252 * plan.from) === 241, plan);
  for (let c = 0; c < 4; c++) {
    const im = png(path.join(__dirname, '..', 'v5', 'assets', 'ryosei', 'ryosei_r1_c' + c + '.png')), y0 = Math.floor(im.h * plan.from);
    const part = im.d.slice(y0 * im.w * 4), was = part.slice(), n = sim.clearMagenta(part);
    let outside = 0, lostDark = 0, pink = 0;
    for (let i = 3; i < part.length; i += 4) { if (was[i] > 15 && !part[i]) { const y = y0 + ((i >> 2) / im.w | 0); if (y < 242 || y > 246) outside++; if (Math.max(was[i - 3], was[i - 2], was[i - 1]) < 60) lostDark++; } if (part[i] > 15 && part[i - 3] > 120 && part[i - 2] < 100 && part[i - 1] > 150) pink++; }
    const glow = Array.from(part).filter((v, i) => i % 4 === 3 && v > 15).length;
    check('R803: ryosei_r1_c' + c + ' の紫の帯（行242-246）だけが消え、黒い縁と水色の光は残る', n >= 140 && outside === 0 && lostDark === 0 && pink === 0 && glow > 0, [n, outside, lostDark, pink, glow]);
  }
  const keep = new Uint8ClampedArray([4, 176, 227, 255, 57, 237, 254, 255, 216, 255, 255, 255, 9, 4, 6, 255, 5, 0, 2, 255]);
  check('R803: 水色の光と黒に近い縁は消さない', sim.clearMagenta(keep) === 0);
  // R813: the boss fight loads bugking itself, so R810's grey box in v5/index.html never reached it (a pink line left of the crown in desktop-44).
  const bk = sim.keyStripe().bugking, html = fs.readFileSync(path.join(__dirname, '..', 'v5', 'index.html'), 'utf8');
  const box810 = html.match(/'bugking:0_0':\[([^\]]*)\]/)[1].split(',').map(Number);
  check('R813: ボス戦の BUG KING（1行目）にも R810 と同じ枠をかける', bk && bk.row === 0 && JSON.stringify(bk.box) === JSON.stringify(box810), [bk, box810]);
  const hue = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2; if (!d) return null; const h = (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60; return [h, d / (1 - Math.abs(2 * l - 1)), l]; };
  for (let c = 0; c < 3; c++) {
    const im = png(path.join(__dirname, '..', 'v5', 'assets', 'bugking', 'bugking_r0_c' + c + '.png')), was = im.d.slice();
    const c0 = Math.floor(im.w * bk.box[0]), c1 = Math.floor(im.w * bk.box[1]), r0 = Math.floor(im.h * bk.box[2]), r1 = Math.floor(im.h * bk.box[3]);
    const pinkIn = d => { let n = 0; for (let y = r0; y < r1; y++) for (let x = c0; x < c1; x++) { const i = (y * im.w + x) * 4; if (d[i + 3] < 16) continue; const q = hue(d[i], d[i + 1], d[i + 2]); if (q && q[0] >= 270 && q[0] <= bk.box[4] && q[1] > 0.25 && q[2] <= bk.box[5]) n++; } return n; };
    const before = pinkIn(was), n = sim.greyBox(im.d, im.w, im.h, bk.box);
    let outside = 0, alpha = 0;
    for (let i = 0; i < was.length; i += 4) { const x = (i >> 2) % im.w, y = (i >> 2) / im.w | 0; if (was[i + 3] !== im.d[i + 3]) alpha++; if ((x < c0 || x >= c1 || y < r0 || y >= r1) && (was[i] !== im.d[i] || was[i + 1] !== im.d[i + 1] || was[i + 2] !== im.d[i + 2])) outside++; }
    const ref = was.slice(), gm = new Function(html.match(/function hueOf[^\n]*\n/)[0] + html.match(/function greyMagenta[^\n]*\n/)[0] + 'return greyMagenta;')();
    gm(ref, im.w, im.h, bk.box[3], bk.box[2], 270, bk.box[0], bk.box[1], bk.box[4], bk.box[5]);
    check('R813: bugking_r0_c' + c + ' はコマンド戦（index.html の greyMagenta）と同じ色になる', Buffer.from(ref).equals(Buffer.from(im.d)));
    check('R813: bugking_r0_c' + c + ' の王冠の左の紫が灰色になり、枠の外と形は変わらない', before >= 100 && n === before && pinkIn(im.d) === 0 && outside === 0 && alpha === 0, [before, n, outside, alpha]);
  }
  // R832: the boss fight loads ryosei itself, so R831's grey box (v5/index.html GREY_BOX 'ryosei:0_0') never reached the standing frame at the start or the hurt/lose/win frames.
  const rp = sim.keyStripe().ryosei, box831 = html.match(/'ryosei:0_0':\[([^\]]*)\]/)[1].split(',').map(Number);
  check('R832: ボス戦の主人公の1行目と4行目にも R831 と同じ枠をかけ、2行目は R803 のまま', rp.boxRows && JSON.stringify(rp.boxRows[0]) === JSON.stringify(box831) && JSON.stringify(rp.boxRows[3]) === JSON.stringify(box831) && !rp.boxRows[1] && rp.row === 1, [rp, box831]);
  const gm832 = new Function(html.match(/function hueOf[^\n]*\n/)[0] + html.match(/function greyMagenta[^\n]*\n/)[0] + 'return greyMagenta;')();
  for (const r of [0, 3]) for (let c = 0; c < 4; c++) {
    const b = rp.boxRows[r], im = png(path.join(__dirname, '..', 'v5', 'assets', 'ryosei', 'ryosei_r' + r + '_c' + c + '.png')), was = im.d.slice(), y0 = Math.floor(im.h * b[2]);
    const pinkLow = d => { let n = 0; for (let i = y0 * im.w * 4; i < d.length; i += 4) { if (d[i + 3] < 16) continue; const q = hue(d[i], d[i + 1], d[i + 2]); if (q && q[0] >= 270 && q[0] <= b[4] && q[1] > 0.25 && q[2] <= b[5]) n++; } return n; };
    const before = pinkLow(was), n = sim.greyBox(im.d, im.w, im.h, b);
    let above = 0, alpha = 0, warm = 0;
    for (let i = 0; i < was.length; i += 4) { if (was[i + 3] !== im.d[i + 3]) alpha++; if ((i >> 2) / im.w < y0 && (was[i] !== im.d[i] || was[i + 1] !== im.d[i + 1] || was[i + 2] !== im.d[i + 2])) above++; const q = hue(was[i], was[i + 1], was[i + 2]); if (was[i + 3] > 15 && q && q[0] < 60 && q[1] > 0.5 && (was[i] !== im.d[i] || was[i + 1] !== im.d[i + 1])) warm++; }
    const ref = was.slice(); gm832(ref, im.w, im.h, b[3], b[2], 270, b[0], b[1], b[4], b[5]);
    check('R832: ryosei_r' + r + '_c' + c + ' はコマンド戦（index.html の greyMagenta）と同じ色になる', Buffer.from(ref).equals(Buffer.from(im.d)));
    check('R832: ryosei_r' + r + '_c' + c + ' の靴の下の紫が灰色になり、上の部分と形と靴のオレンジは変わらない', before >= 40 && n === before && pinkLow(im.d) === 0 && above === 0 && alpha === 0 && warm === 0, [before, n, above, alpha, warm]);
  }
})();

browserAdapterChecks().then(()=>{
  if (verbose) console.log(JSON.stringify({ rows, fullRows, kidRows }));
  console.log(`test_shooter: ${passed} ok, ${failed} failed`);
  process.exitCode=failed?1:0;
}).catch(e=>{console.error(e);process.exitCode=1;});
