// 화면 위 정보(HUD), 카드 손패, 입력, 시작·보상·제단·결과 화면
import { CFG } from './config.js';
import { Game, CARDS, CLASSES, RELICS, T } from './game.js';
import { cardText } from './data/cards.js';
import { WorldView } from './view.js';
import { IconArt } from './art/props.js';
import { creatureFrames } from './art/creatures.js';
import { sdLegacy } from './art/sd.js';
const heroArt = (k) => (CLASSES[k] ? sdLegacy(k) : creatureFrames(k));
import { illustImg } from './art/illust.js';
import { drawMotion, motionData } from './art/motion.js';
import { drawCardScene, dotHero, cardFrame, CARD_INK, CARD_INK_SOFT, DOT_ON, drawPanel, drawLdHero } from './art/dot.js';
// 초상화: 일러스트가 있으면 그 그림을 칸에 맞춰(발 기준) 그리고, 없으면 예전 그림
function drawArt(ctx, k, fr, x, y, w, h) {
  const dh = dotHero(k);
  if (dh) { const F = ['idle0', 'idle1', 'walk0', 'walk1', 'walk2', 'walk3']; let i = 0; const m = /^(idle|walk)(\d)/.exec(fr || ''); if (m) i = m[1] === 'idle' ? (+m[2] % 2) : 2 + (+m[2] % 4);
    const sc = Math.max(1, Math.floor(Math.min(w, h) / 40)); const ps = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(dh, i * 40, 0, 40, 40, Math.round(x + (w - 40 * sc) / 2), Math.round(y + h - 40 * sc), 40 * sc, 40 * sc); ctx.imageSmoothingEnabled = ps; return; }
  const im = illustImg(k);
  if (im) { const s = Math.min(w / im.width, h / im.height) * 0.92; const dw = im.width * s, dh = im.height * s; const ps = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, x + (w - dw) / 2, y + h - dh, dw, dh); ctx.imageSmoothingEnabled = ps; return; }
  ctx.drawImage(heroArt(k).frames[fr], x, y, w, h);
}
import { cheb, DIRS8 } from '../engine/path.js';
import { Sfx } from '../engine/audio.js';
import { j } from './josa.js';
import { Tutorial } from './tutorial.js';

const UNLOCK_KEY = 'dg.unlocked.v1';
function loadUnlocks() { try { return JSON.parse(localStorage.getItem(UNLOCK_KEY) || '[]'); } catch { return []; } }
function saveUnlocks(a) { try { localStorage.setItem(UNLOCK_KEY, JSON.stringify(a)); } catch { /* 무시 */ } }

const FONT = '"Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
// 도트 모드: 모든 글자를 갈무리로, 크기는 도트 칸이 맞는 배수로 맞춘다 (11칸 글꼴 → 12·24·36px, 9칸 → 10px)
if (DOT_ON && typeof CanvasRenderingContext2D !== 'undefined') {
  const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'font');
  Object.defineProperty(CanvasRenderingContext2D.prototype, 'font', { configurable: true, get() { return d.get.call(this); }, set(v) {
    const m = /^(.*?)([\d.]+)px\s+(.*)$/.exec(v);
    if (m && /Malgun/.test(m[3])) { const px = +m[2]; const bold = /bold/.test(m[1]);
      const sz = px < 11.5 ? 10 : px < 19 ? 12 : Math.round(px / 12) * 12; const fam = sz === 10 ? '"Galmuri9"' : '"Galmuri11"';
      v = `${bold && sz !== 10 ? 'bold ' : ''}${sz}px ${fam}, ${m[3]}`; }
    d.set.call(this, v); } });
  if (document.fonts) ['12px "Galmuri11"', 'bold 12px "Galmuri11"', '10px "Galmuri9"'].forEach(f => document.fonts.load(f, '가나다'));
}
const TYPE_COL = { atk: ['#7a2a26', '#c8574a'], def: ['#23406e', '#4f86c8'], skill: ['#24553a', '#4aa56a'], curse: ['#3a1a4a', '#8a4ab8'] };
const KEYDIR = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
  Numpad8: [0, -1], Numpad2: [0, 1], Numpad4: [-1, 0], Numpad6: [1, 0], Numpad7: [-1, -1], Numpad9: [1, -1], Numpad1: [-1, 1], Numpad3: [1, 1], Home: [-1, -1], PageUp: [1, -1], End: [-1, 1], PageDown: [1, 1] };

function wrap(ctx, text, maxW) { const words = text.split(' '); const lines = []; let cur = ''; for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur); return lines; }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

export class App {
  constructor(canvas) {
    this.cv = canvas; this.ctx = canvas.getContext('2d'); this.sfx = new Sfx();
    this.mode = 'title'; this.titleSel = 'warrior'; this.mouse = [0, 0]; this.hover = null; this.sel = -1; this.auto = null; this.held = null; this.holdT = 0;
    this.buttons = []; this.msgScroll = 0; this.tut = new Tutorial(); this.unlocked = new Set(['warrior', ...loadUnlocks()]); if (new URLSearchParams(location.search).get('unlock') === 'all') Object.keys(CLASSES).forEach(k => this.unlocked.add(k)); this.seedText = String(Math.floor(Math.random() * 1e6));
    addEventListener('resize', () => this.resize()); this.resize();
    addEventListener('keydown', (e) => this.onKey(e)); addEventListener('keyup', (e) => { if (this.held === e.key || this.held === e.code) this.held = null; });
    canvas.addEventListener('mousemove', (e) => { this.mouse = [e.offsetX, e.offsetY]; });
    canvas.addEventListener('mousedown', (e) => this.onClick(e));
    canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); this.cancel(); });
    canvas.addEventListener('wheel', (e) => { if (this.mode === 'play' && this.view) { this.view.zoom = Math.max(1, Math.min(3, this.view.zoom + (e.deltaY < 0 ? 0.5 : -0.5))); } }, { passive: true });
    const q = new URLSearchParams(location.search); if (q.get('seed')) this.seedText = q.get('seed'); if (q.get('cls') && CLASSES[q.get('cls')]) this.start(q.get('cls'));
    this.last = performance.now(); requestAnimationFrame((t) => this.frame(t));
  }
  // 테스트용: 화면이 숨어 있어도 프레임을 강제로 진행
  step(n = 60, ms = 33) { for (let i = 0; i < n; i++) this.frame(this.last + ms, true); }
  resize() { const dpr = window.devicePixelRatio || 1; this.dpr = dpr; this.W = innerWidth; this.H = innerHeight; this.cv.width = Math.round(this.W * dpr); this.cv.height = Math.round(this.H * dpr); this.cv.style.width = this.W + 'px'; this.cv.style.height = this.H + 'px'; }

  start(cls) {
    const seed = Number(this.seedText) || Math.floor(Math.random() * 1e6);
    const q = new URLSearchParams(location.search); this.game = new Game({ cls, seed, startTier: +q.get('tier') || 1, startFloor: +q.get('floor') || 1 }); this.view = new WorldView(this.game); this.view.zoom = this.H >= 1300 ? 2.5 : this.H >= 760 ? 1.5 : 1; this.mode = 'play'; this.sel = -1; this.auto = null;
    this.view.consume(this.game.events, (n) => this.sfx.play(n)); this.game.events.length = 0; this.sfx.play('stairs'); this.tut.reset(); this.tut.check(this.game);
  }

  // ───────── 입력 ─────────
  onKey(e) {
    this.sfx.ensure();
    if (this.mode === 'title') { if (e.key === 'Enter' && !this.isLocked(this.titleSel)) this.start(this.titleSel); const keys = Object.keys(CLASSES); const i = keys.indexOf(this.titleSel); if (e.key === 'ArrowRight') this.titleSel = keys[(i + 1) % 4]; if (e.key === 'ArrowLeft') this.titleSel = keys[(i + 3) % 4]; return; }
    if (this.mode === 'over') { if (e.key === 'Enter' || e.key === ' ') this.mode = 'title'; return; }
    if (this.mode === 'help') { this.mode = 'play'; return; }
    if (this.mode === 'deck' || this.mode === 'map') { if (['Escape', 'Tab', 'm', 'M', 'ㅡ'].includes(e.key) || e.key === 'Tab') { e.preventDefault(); this.mode = 'play'; } return; }
    if (this.mode !== 'play') return;
    const g = this.game; if (g.pendingReward) { if (e.key === 'Escape') { this._removePick = false; this._shopRemove = false; } return; }
    if (e.key === 'Tab') { e.preventDefault(); this.mode = 'deck'; return; }
    if (e.key === 'm' || e.key === 'M' || e.key === 'ㅡ') { this.mode = 'map'; return; }
    if (e.key === 'h' || e.key === 'H' || e.key === '?' || e.key === 'F1' || e.key === 'ㅗ') { e.preventDefault(); this.mode = 'help'; return; }
    if (e.key === 'Escape') { this.cancel(); return; }
    if (e.key === '+' || e.key === '=') { this.view.zoom = Math.min(3, this.view.zoom + 0.5); return; }
    if (e.key === '-') { this.view.zoom = Math.max(1, this.view.zoom - 0.5); return; }
    this.auto = null;
    const num = parseInt(e.key, 10);
    if (num >= 1 && num <= 8 && !e.code.startsWith('Numpad')) { this.pickCard(num - 1); return; }
    if (this.sel >= 0 && (e.key === 'Enter')) { const t = this.targetUnderMouse() || this.autoTarget(); if (t) this.tryPlay(t); return; }
    const dir = KEYDIR[e.code] || KEYDIR[e.key];
    if (dir) { e.preventDefault(); this.held = KEYDIR[e.code] ? e.code : e.key; this.holdT = 0.22; if (this.sel >= 0) this.cancel(); this.doAct({ type: 'move', dx: dir[0], dy: dir[1] }); return; }
    if (e.key === ' ' || e.key === '.' || e.code === 'Numpad5') { e.preventDefault(); this.doAct({ type: 'wait' }); return; }
    if (e.key === 'e' || e.key === 'E' || e.key === 'f' || e.key === 'F' || e.key === 'ㄷ' || e.key === 'ㄹ') { this.doAct({ type: 'interact' }); return; }
    if (e.key === 'q' || e.key === 'Q' || e.key === 'ㅂ') { this.doAct({ type: 'potion' }); return; }
    if (e.key === 'x' || e.key === 'X' || e.key === 'ㅌ') { this.auto = { kind: 'explore' }; return; }
    if (e.key === 'r' || e.key === 'R' || e.key === 'ㄱ') { this.auto = { kind: 'rest' }; return; }
    if (e.key === 'z' || e.key === 'Z' || e.key === 'ㅋ') { this.doAct({ type: 'wait' }); return; }
  }
  cancel() { this.sel = -1; this.auto = null; this._removePick = false; this._shopRemove = false; }
  isLocked(k) { return !this.unlocked.has(k); }
  checkUnlocks() { const g = this.game; if (!g) return; let changed = false; for (const [k, C] of Object.entries(CLASSES)) { if (this.unlocked.has(k) || !C.unlock) continue; if (g.run.bossesKilled.some(t => t >= C.unlock.tier - 1)) { this.unlocked.add(k); changed = true; g.say(`새 직업이 열렸다: ${C.name}`, 'title'); } } if (changed) saveUnlocks([...this.unlocked]); }
  pickCard(i) {
    const g = this.game; const c = g.combat;
    if (i >= c.hand.length) return;
    const card = CARDS[c.hand[i]];
    if (this.sel === i && (card.target === 'self' || card.type === 'curse')) { this.tryPlay(null); return; }
    if (c.charge < card.cost) { g.say(`기세가 모자라다 (${c.charge}/${card.cost}) — 한 턴 움직이거나 기다리면 1씩 찬다`, 'warn'); this.tut?.show('charge'); this.sfx.play('deny'); return; }
    this.sel = i; this.sfx.play('click');
    if (card.target === 'self' || card.type === 'curse') return; // 한 번 더 누르거나 클릭
    if (card.target === 'enemy') { const t = this.autoTarget(); if (t && g.enemies.filter(e => e.alive && g.cardCheck(i, [e.x, e.y]).ok).length === 1 && card.range === 1) this.tryPlay(t); }
  }
  autoTarget() { const g = this.game; const p = g.player; const list = g.enemies.filter(e => e.alive && g.isVisible(e.x, e.y) && g.cardCheck(this.sel, [e.x, e.y]).ok).sort((a, b) => cheb(a.x, a.y, p.x, p.y) - cheb(b.x, b.y, p.x, p.y)); return list[0] ? [list[0].x, list[0].y] : null; }
  targetUnderMouse() { const t = this.view.screenToTile(this.mouse[0], this.mouse[1], this.W, this.H); return t; }
  tryPlay(target) {
    const g = this.game; const chk = g.cardCheck(this.sel, target);
    if (!chk.ok) { if (!chk.needTarget) { g.say(chk.why, 'warn'); this.sfx.play('deny'); } return false; }
    const ok = this.doAct({ type: 'card', index: this.sel, target }); if (ok) this.sel = -1; return ok;
  }
  doAct(a) { const g = this.game; if (g.over || g.pendingReward) return false; const ok = g.act(a); this.flush(); if (!ok && a.type === 'move') this.auto = null; return ok; }
  flush() { const g = this.game; const hpBefore = this._hp ?? g.player.hp; this.view.consume(g.events, (n) => this.sfx.play(n)); const hadCombat = g.events.some(e => e.type === 'combat' && e.on); g.events.length = 0; if (g.player.hp < hpBefore || hadCombat) this.auto = null; this._hp = g.player.hp;
    this.checkUnlocks(); this.tut.check(g);
    if (g.over) { this.mode = 'over'; this.auto = null; } if (g.pendingReward) this.auto = null; }

  onClick(e) {
    this.sfx.ensure(); const [mx, my] = [e.offsetX, e.offsetY];
    for (const b of [...this.buttons].reverse()) if (mx >= b.x && my >= b.y && mx <= b.x + b.w && my <= b.y + b.h) { this.sfx.play('click'); b.fn(); return; }
    if (e.button !== 0) return;
    if (this.mode !== 'play') { if (this.mode === 'help' || this.mode === 'deck' || this.mode === 'map') this.mode = 'play'; return; }
    const g = this.game; if (g.pendingReward) return;
    const [tx, ty] = this.view.screenToTile(mx, my, this.W, this.H);
    if (this.sel >= 0) { this.tryPlay([tx, ty]); return; }
    const p = g.player; const d = cheb(tx, ty, p.x, p.y);
    if (d === 0) { if (g.tile(p.x, p.y) === T.EXIT) this.doAct({ type: 'interact' }); else this.doAct({ type: 'wait' }); return; }
    if (d === 1) { this.doAct({ type: 'move', dx: tx - p.x, dy: ty - p.y }); return; }
    if (!g.inb(tx, ty) || !g.seen[ty * g.level.W + tx]) return;
    const path = g.pathTo(tx, ty); if (path && path.length) this.auto = { kind: 'path', path, goal: [tx, ty] };
  }

  // 자동 이동 한 걸음
  autoStep() {
    const g = this.game, p = g.player, A = this.auto; if (!A || this.view.busy()) return;
    const seenEnemies = g.enemies.filter(e => e.alive && g.isVisible(e.x, e.y) && e.ai.state !== 'disguised' && !(e.ai.hidden && e.ai.state !== 'hunt')).length;
    if (A.enemies == null) A.enemies = seenEnemies;
    if (seenEnemies > A.enemies || g.combat.active && A.kind !== 'path') { this.auto = null; g.say('적이 보여 멈췄다', 'warn'); return; }
    A.enemies = seenEnemies;
    if (A.kind === 'rest') { if (p.hp >= p.maxHp || g.combat.active) { this.auto = null; return; } this.doAct({ type: 'wait' }); return; }
    if (A.kind === 'explore') { const t = g.exploreTarget(); if (!t) { this.auto = null; g.say('모두 둘러봤다', 'info'); return; } const path = g.pathTo(t[0], t[1]); if (!path || !path.length) { this.auto = null; return; } this.doAct({ type: 'move', dx: path[0][0] - p.x, dy: path[0][1] - p.y }); return; }
    if (A.kind === 'path') { if (g.combat.active && A.started && A.combatAt == null) { this.auto = null; return; } A.started = true; const nx = A.path.shift(); if (!nx) { this.auto = null; return; } if (!this.doAct({ type: 'move', dx: nx[0] - p.x, dy: nx[1] - p.y })) this.auto = null; if (!A.path.length) this.auto = null; }
  }

  // ───────── 루프 ─────────
  frame(t) {
    const dt = Math.max(0, Math.min(0.05, (t - this.last) / 1000)); this.last = Math.max(this.last, t);
    const ctx = this.ctx; ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); ctx.imageSmoothingEnabled = false; this.buttons = [];
    if (this.mode === 'title') { this.drawTitle(ctx, dt); this.button(ctx, this.W - 210, 16, 190, 38, '곳간 원정 (시험판)', () => { location.href = 'idle.html'; }); }
    else {
      const g = this.game;
      if (this.mode === 'play' && !g.pendingReward) {
        if (this.held && !this.view.busy()) { this.holdT -= dt; if (this.holdT <= 0) { const d = KEYDIR[this.held]; if (d) this.doAct({ type: 'move', dx: d[0], dy: d[1] }); this.holdT = 0.02; } }
        this.autoStep();
      }
      // 이 층에 나오는 몬스터 그림을 한 프레임에 하나씩 미리 굽는다 (처음 볼 때 멈칫하지 않게)
      if (this._warmLevel !== g.level) { this._warmLevel = g.level; this._warm = [...new Set(g.enemies.map(e => e.type))]; }
      if (this._warm?.length) creatureFrames(this._warm.shift());
      this.view.update(dt);
      const ui = this.computeUi();
      this.view.draw(ctx, this.W, this.H, ui);
      this.drawHud(ctx, ui);
      this.drawTip(ctx);
      if (g.pendingReward) this.drawReward(ctx);
      if (this.mode === 'deck') this.drawDeck(ctx);
      if (this.mode === 'map') this.drawBigMap(ctx);
      if (this.mode === 'help') this.drawHelp(ctx);
      if (this.mode === 'over') this.drawOver(ctx);
    }
    if (!arguments[1]) requestAnimationFrame((tt) => this.frame(tt));
  }

  computeUi() {
    const g = this.game, p = g.player; const ui = {};
    const [tx, ty] = this.view.screenToTile(this.mouse[0], this.mouse[1], this.W, this.H);
    const overHud = this.mouse[1] > this.H - 230;
    if (!overHud && g.inb(tx, ty)) ui.hoverTile = [tx, ty];
    if (this.sel >= 0 && g.combat.hand[this.sel]) {
      const card = CARDS[g.combat.hand[this.sel]]; const cells = []; const valid = new Set(); const R = card.target === 'self' ? (card.fx.aoe || 0) : (card.range || 1);
      for (let y = p.y - R; y <= p.y + R; y++) for (let x = p.x - R; x <= p.x + R; x++) { if (!g.isVisible(x, y)) continue; if (card.target === 'dir' && !(x === p.x || y === p.y || Math.abs(x - p.x) === Math.abs(y - p.y))) continue; cells.push([x, y]); if (card.target !== 'self' && g.cardCheck(this.sel, [x, y]).ok) valid.add(`${x},${y}`); }
      ui.targeting = { cells, valid };
      if (card.target === 'dir' && ui.hoverTile) ui.targeting.hoverCells = g.lineCells(ui.hoverTile, card.fx.line);
      if (card.target === 'tile' && card.fx.aoe != null && ui.hoverTile) { const out = []; for (let y = -card.fx.aoe; y <= card.fx.aoe; y++) for (let x = -card.fx.aoe; x <= card.fx.aoe; x++) out.push([ui.hoverTile[0] + x, ui.hoverTile[1] + y]); ui.targeting.hoverCells = out; }
      if (card.target === 'self' && card.fx.aoe) ui.targeting.hoverCells = cells;
    } else if (ui.hoverTile && !this.auto && !g.combat.active && cheb(tx, ty, p.x, p.y) > 1 && g.seen[ty * g.level.W + tx]) { if (!this._pp || this._pp.k !== `${tx},${ty},${p.x},${p.y}`) this._pp = { k: `${tx},${ty},${p.x},${p.y}`, path: g.pathTo(tx, ty) }; ui.pathPreview = this._pp.path; }
    else if (this.auto?.kind === 'path') ui.pathPreview = this.auto.path;
    return ui;
  }

  // ───────── HUD ─────────
  drawHud(ctx, ui) {
    const g = this.game, p = g.player, c = g.combat, W = this.W, H = this.H; const C = CLASSES[g.run.cls];
    // 왼쪽 위: 초상 + 체력
    ctx.save();
    if (DOT_ON) drawPanel(ctx, 12, 12, 360, 104); else { rr(ctx, 12, 12, 360, 104, 10); ctx.fillStyle = 'rgba(14,10,18,0.82)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,220,160,0.25)'; ctx.stroke(); }
    const art = heroArt(g.run.cls); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; drawArt(ctx, g.run.cls, 'idle' + (Math.floor(this.view.time / 0.24) % 4), 10, 18, 88, 88); ctx.imageSmoothingEnabled = false;
    ctx.font = `bold 17px ${FONT}`; ctx.fillStyle = '#ffe6c0'; ctx.fillText(`${C.hero} · ${C.name}  Lv.${g.run.level}`, 100, 36);
    const bw = 250;
    if (DOT_ON) { // 놋쇠 테 안의 핏빛 막대: 2px 칸으로 끊어 채움
      ctx.fillStyle = '#18100c'; ctx.fillRect(98, 44, bw + 4, 22); ctx.fillStyle = '#9a7034'; ctx.fillRect(100, 46, bw, 18); ctx.fillStyle = '#2a0e10'; ctx.fillRect(102, 48, bw - 4, 14);
      const fw = Math.floor((bw - 4) * Math.max(0, p.hp / p.maxHp) / 2) * 2; ctx.fillStyle = '#a02c2c'; ctx.fillRect(102, 48, fw, 14); ctx.fillStyle = '#d04a40'; ctx.fillRect(102, 48, fw, 8); ctx.fillStyle = '#f08070'; ctx.fillRect(102, 48, fw, 2);
    } else { ctx.fillStyle = '#2a0e10'; ctx.fillRect(100, 46, bw, 18); ctx.fillStyle = '#d94040'; ctx.fillRect(100, 46, bw * Math.max(0, p.hp / p.maxHp), 18); }
    ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = '#fff'; ctx.fillText(`체력 ${p.hp} / ${p.maxHp}`, 106, 60);
    if (p.block > 0) drawShield(ctx, 100 + bw + 2, 38, 34, p.block);
    { const xp = g.run.xp / g.xpToNext(); ctx.fillStyle = '#1a1430'; ctx.fillRect(100, 66, bw, 5); ctx.fillStyle = '#9a7aff'; ctx.fillRect(100, 66, bw * xp, 5); if (this.hit(100, 62, bw, 12)) this.tooltip(ctx, `레벨 ${g.run.level} · 경험치 ${g.run.xp}/${g.xpToNext()}\n레벨이 오르면 최대 체력 +4, 2레벨마다 카드 보상.\n지금 계층보다 레벨이 많이 높으면 얻는 경험치가 줄어든다.`); }
    ctx.font = `14px ${FONT}`; ctx.fillStyle = '#ffd86a'; ctx.fillText(`금화 ${g.run.gold}`, 100, 86); ctx.fillStyle = '#ff8aa0'; ctx.fillText(`물약 ${g.run.potions} (Q)`, 180, 86); ctx.fillStyle = '#c8d0ff'; ctx.fillText(`덱 ${g.run.deck.length}장 (Tab)`, 268, 86);
    // 상태
    let sx = 100; for (const [k, ic] of [['poison', 'poison'], ['burn', 'burn'], ['root', 'root'], ['stun', 'stun'], ['str', 'str']]) { const v = p.status[k]; if (v > 0) { ctx.drawImage(IconArt(ic), sx, 92, 20, 20); ctx.fillStyle = '#fff'; ctx.font = `bold 12px ${FONT}`; ctx.fillText(v, sx + 21, 108); sx += 44; } }
    if (p.status.thorns?.t > 0) { ctx.drawImage(IconArt('thorns'), sx, 92, 20, 20); ctx.fillText(p.status.thorns.v, sx + 21, 108); sx += 44; }
    if (p.status.empower > 0) { ctx.fillStyle = '#ffcc66'; ctx.fillText(`다음 공격 +${p.status.empower}`, sx, 108); }
    // 직업 자원(반동·신앙)과 지속 효과: 글자 칩. 마우스를 올리면 설명
    { let cx = 14; const cy = 152 + (g.run.relics.length ? 0 : -28); ctx.font = `bold 12px ${FONT}`;
      for (const [k, name, col, tip] of PLAYER_CHIPS) { const v = p.status[k]; if (!(v > 0)) continue; const label = typeof v === 'number' && !CHIP_FLAG.has(k) ? `${name} ${v}` : name; const w = ctx.measureText(label).width + 14;
        rr(ctx, cx, cy, w, 22, 6); ctx.fillStyle = 'rgba(20,14,24,0.85)'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = col; ctx.fillText(label, cx + 7, cy + 16);
        if (this.hit(cx, cy, w, 22)) this.tooltip(ctx, `${name}: ${tip}`); cx += w + 6; } }
    // 위 가운데: 계층·층
    const ti = g.tierInfo; ctx.textAlign = 'center'; ctx.font = `bold 18px ${FONT}`; ctx.fillStyle = '#ffe6c0'; ctx.fillText(`${g.run.tier}계층 · ${ti.name}`, W / 2, 30); ctx.font = `13px ${FONT}`; ctx.fillStyle = '#b8a890'; ctx.fillText(`${g.level.isBoss ? '보스 층' : `${g.run.floor}층 / ${CFG.FLOORS_PER_TIER}`} · ${ti.sub} · 턴 ${g.run.turns}`, W / 2, 50);
    // 보스 체력
    const boss = g.enemies.find(e => e.alive && e.boss && e.ai.state === 'hunt');
    if (boss) { const L0 = 392, R0 = W - 212; const bw2 = Math.max(160, Math.min(460, R0 - L0)); const bc = (L0 + R0) / 2; ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(bc - bw2 / 2 - 2, 64, bw2 + 4, 20); ctx.fillStyle = '#b02a2a'; ctx.fillRect(bc - bw2 / 2, 66, bw2 * boss.hp / boss.maxHp, 16); ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#fff'; ctx.fillText(`${boss.def.name} ${boss.hp}/${boss.maxHp}`, bc, 79); }
    ctx.textAlign = 'left';
    // 유물
    g.run.relics.forEach((r, i) => { const x = 14 + i * 30, y = 122; rr(ctx, x, y, 26, 26, 5); ctx.fillStyle = 'rgba(60,40,20,0.85)'; ctx.fill(); ctx.fillStyle = '#ffd86a'; ctx.font = `bold 13px ${FONT}`; ctx.fillText(RELICS[r].name[0], x + 6, y + 18); if (this.hit(x, y, 26, 26)) this.tooltip(ctx, `${RELICS[r].name}: ${RELICS[r].text}`); });
    this.drawMinimap(ctx);
    this.drawLog(ctx);
    this.drawHand(ctx);
    // 마우스 아래 적 설명
    if (ui.hoverTile && !this.sel >= 0) { const e = g.enemyAt(...ui.hoverTile); if (e && g.isVisible(e.x, e.y) && e.ai.state !== 'disguised') this.tooltip(ctx, enemyTip(g, e)); else { const it = g.itemAt(...ui.hoverTile); if (it && g.seen[it.y * g.level.W + it.x]) this.tooltip(ctx, { gold: `금화 ${it.amount} (아이템: 밟으면 줍는다)`, potion: '치유 물약 (아이템: 밟으면 줍는다) — 최대 체력 40% 회복', chest: it.opened ? '빈 상자' : '보물 상자: 부딪치면 카드 3장 중 1장', shrine: it.used ? '빛이 꺼진 제단' : '곳간의 제단 (구조물): 부딪치면 치유·유물 거래' }[it.kind]); else if (g.tile(...ui.hoverTile) === T.EXIT) this.tooltip(ctx, '내려가는 계단 (올라선 뒤 E)'); else if (g.tile(...ui.hoverTile) === T.ENTRANCE) this.tooltip(ctx, '올라가는 계단 (올라선 뒤 E) — 위층으로 돌아가 다시 사냥할 수 있다'); else if (g.tile(...ui.hoverTile) === T.PILLAR) this.tooltip(ctx, '기둥 (구조물, 지나갈 수 없음)'); } }
    ctx.restore();
  }
  drawTip(ctx) {
    const T0 = this.tut.cur; if (!T0 || this.mode !== 'play') return; const W = this.W; ctx.save(); ctx.font = `15px ${FONT}`;
    const lines = wrap(ctx, T0.text, 490); const w = 580, h = 30 + lines.length * 21, x = W / 2 - w / 2, y = (W < 1260 ? 128 : 64) + (this.game.enemies.some(e => e.alive && e.boss && e.ai.state === 'hunt') ? 26 : 0);
    rr(ctx, x, y, w, h, 10); ctx.fillStyle = 'rgba(28,22,48,0.94)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#9a8aff'; ctx.stroke();
    ctx.fillStyle = '#c8bcff'; ctx.font = `bold 13px ${FONT}`; ctx.fillText('안내', x + 14, y + 22); ctx.font = `15px ${FONT}`; ctx.fillStyle = '#f4f0ff'; lines.forEach((l, i) => ctx.fillText(l, x + 52, y + 22 + i * 21));
    const bx = x + w - 28, by = y + 6; ctx.fillStyle = this.hit(bx, by, 22, 22) ? '#fff' : '#a89acc'; ctx.font = `bold 16px ${FONT}`; ctx.fillText('×', bx + 6, by + 16); this.buttons.push({ x: bx, y: by, w: 22, h: 22, fn: () => this.tut.dismiss() });
    ctx.font = `11px ${FONT}`; ctx.fillStyle = '#7a70a0'; const ox = x + w - 120; ctx.fillText('안내 모두 끄기', ox, y + h - 8); ctx.fillText('다시 보기: H', x + 52, y + h - 8); this.buttons.push({ x: ox, y: y + h - 20, w: 80, h: 16, fn: () => this.tut.disable() }); ctx.restore();
  }
  hit(x, y, w, h) { const [mx, my] = this.mouse; return mx >= x && my >= y && mx <= x + w && my <= y + h; }
  tooltip(ctx, text) {
    if (!text) return; ctx.save(); ctx.font = `14px ${FONT}`; const lines = text.split('\n').flatMap(l => wrap(ctx, l, 340)); const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 20, h = lines.length * 19 + 14;
    let [x, y] = this.mouse; x = Math.min(this.W - w - 8, x + 18); y = Math.min(this.H - h - 8, y + 18);
    rr(ctx, x, y, w, h, 8); ctx.fillStyle = 'rgba(10,8,14,0.94)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,220,160,0.4)'; ctx.stroke();
    ctx.fillStyle = '#f0e6d8'; lines.forEach((l, i) => ctx.fillText(l, x + 10, y + 22 + i * 19)); ctx.restore();
  }

  drawMinimap(ctx) {
    const g = this.game, L = g.level; const s = Math.max(2, Math.min(4, Math.floor(230 / L.W))); const w = L.W * s, h = L.H * s; const x0 = this.W - w - 14, y0 = 14;
    ctx.fillStyle = 'rgba(8,6,12,0.75)'; ctx.fillRect(x0 - 4, y0 - 4, w + 8, h + 8);
    for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) { const i = y * L.W + x; if (!g.seen[i]) continue; const t = L.tiles[i]; let c = null;
      if (t === T.WALL) c = '#5a5060'; else if (t === T.WATER) c = '#2f6f8a'; else if (t === T.EXIT) c = '#ffcc33'; else if (t === T.ENTRANCE) c = '#88aaff'; else if (t !== T.VOID && t !== T.PILLAR) c = g.visible[i] ? '#b8aa98' : '#6e6458';
      if (c) { ctx.fillStyle = c; ctx.fillRect(x0 + x * s, y0 + y * s, s, s); } }
    for (const it of g.items) if (g.seen[it.y * L.W + it.x]) { ctx.fillStyle = it.kind === 'chest' ? '#ffb84a' : it.kind === 'shrine' ? '#c08aff' : '#ffe680'; ctx.fillRect(x0 + it.x * s, y0 + it.y * s, s, s); }
    for (const e of g.enemies) if (e.alive && g.isVisible(e.x, e.y) && e.ai.state !== 'disguised') { ctx.fillStyle = e.rare || e.boss ? '#ffcc00' : '#ff4040'; ctx.fillRect(x0 + e.x * s - 1, y0 + e.y * s - 1, s + 2, s + 2); }
    ctx.fillStyle = '#5aff7a'; ctx.fillRect(x0 + g.player.x * s - 1, y0 + g.player.y * s - 1, s + 2, s + 2);
    ctx.font = `12px ${FONT}`; ctx.fillStyle = '#a89a88'; ctx.fillText('M 큰 지도 · H 도움말', x0, y0 + h + 18);
  }

  drawLog(ctx) {
    const g = this.game; const lines = g.log.slice(-6); const y0 = this.H - 250 - lines.length * 20;
    ctx.font = `14px ${FONT}`;
    lines.forEach((l, i) => { const age = g.run.turns - l.turn; const a = Math.max(0.35, 1 - age * 0.05); const col = { bad: '255,120,110', good: '140,240,150', warn: '255,210,110', gold: '255,220,110', title: '255,236,200', info: '220,214,204' }[l.kind] || '220,214,204';
      ctx.fillStyle = `rgba(0,0,0,${0.45 * a})`; const w = ctx.measureText(l.text).width + 14; ctx.fillRect(12, y0 + i * 20 - 15, w, 19); ctx.fillStyle = `rgba(${col},${a})`; ctx.fillText(l.text, 19, y0 + i * 20); });
  }

  drawExploreBar(ctx) {
    const g = this.game; const W = this.W, H = this.H;
    rr(ctx, W / 2 - 330, H - 70, 660, 56, 10); ctx.fillStyle = 'rgba(14,10,18,0.8)'; ctx.fill();
    ctx.textAlign = 'center'; ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#ffe6c0';
    ctx.fillText(`탐험 중 · 덱 ${g.run.deck.length}장은 전투가 시작되면 섞여서 ${g.handSize}장을 뽑는다`, W / 2, H - 46);
    ctx.font = `13px ${FONT}`; ctx.fillStyle = '#b8a890'; ctx.fillText('클릭: 그곳으로 걷기 · X 자동 탐험 · R 쉬기 · 숫자키: 보이는 적에게 먼저 덮치기(기세 가득)', W / 2, H - 25); ctx.textAlign = 'left';
  }

  drawHand(ctx) {
    const g = this.game, c = g.combat; const W = this.W, H = this.H; const n = c.hand.length; const gap = 8; const avail = W - 150 - 40;
    const cw = Math.max(90, Math.min(128, Math.floor((avail - (n - 1) * gap) / Math.max(1, n)))), ch = Math.round(cw * 1.4);
    const total = Math.max(cw, n * cw + (n - 1) * gap); const x0 = 150 + Math.max(0, (avail - total) / 2);
    // 손패는 평소에 아래로 반쯤 내려가 있다가 (전투 밖은 더 많이), 마우스를 올리거나 카드를 고르면 올라온다 — 화면을 덜 가린다
    const peek = c.active ? 0.5 : 0.3; const handTop = H - Math.round(ch * peek) - 8;
    const [mx, my] = this.mouse; const over = n > 0 && my >= (this._handUp ? H - ch - 24 : handTop - 10) && mx >= x0 - 10 && mx <= x0 + total + 10;
    this._handUp = this.sel >= 0 || over; const yBase = this._handUp ? H - ch - 12 : handTop;
    // 기세: 작은 구슬 한 줄
    const cap = g.chargeCap; const nOrb = Math.max(cap, c.charge); const ox = 16, oy = H - 50; const pw = Math.max(122, 20 + nOrb * 28);
    if (DOT_ON) drawPanel(ctx, ox - 6, oy - 26, pw, c.active ? 66 : 50); else { rr(ctx, ox - 6, oy - 26, pw, c.active ? 66 : 50, 10); ctx.fillStyle = 'rgba(14,10,18,0.72)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,200,120,0.25)'; ctx.lineWidth = 1; ctx.stroke(); }
    ctx.textAlign = 'left'; ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = '#ffd890'; ctx.fillText(`기세 ${c.charge}/${cap}`, ox + 2, oy - 10);
    if (DOT_ON) { for (let i = 0; i < nOrb; i++) { const cx = ox + 2 + i * 28, cy = oy - 2; const on = i < c.charge; ctx.fillStyle = '#18100c'; ctx.fillRect(cx + 2, cy, 16, 20); ctx.fillRect(cx, cy + 2, 20, 16); ctx.fillStyle = on ? '#e0b44a' : '#3a2a20'; ctx.fillRect(cx + 2, cy + 2, 16, 16); ctx.fillStyle = on ? '#fadc80' : '#4a382a'; ctx.fillRect(cx + 4, cy + 4, 8, 4); ctx.fillStyle = on ? '#a07a26' : '#2a1e16'; ctx.fillRect(cx + 8, cy + 12, 8, 4); } } else { for (let i = 0; i < nOrb; i++) { const cx = ox + 12 + i * 28, cy = oy + 8; ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fillStyle = i < c.charge ? '#ffb340' : '#3a2a20'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = i < c.charge ? '#fff0b0' : '#6a5040'; ctx.stroke(); if (i < c.charge) { ctx.beginPath(); ctx.arc(cx - 3, cy - 3, 3, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,220,0.8)'; ctx.fill(); } } }
    // 더미: 전투 중에만, 한 줄로 (마우스를 올리면 자세히)
    if (c.active) { ctx.font = `11px ${FONT}`; ctx.fillStyle = '#b8c0f0'; ctx.fillText(`뽑기 ${c.draw.length} · 버림 ${c.discard.length} · 소멸 ${c.exhaust.length}`, ox + 2, oy + 32);
      if (this.hit(ox - 6, oy - 26, pw, 66)) this.tooltip(ctx, [`뽑을 더미 ${c.draw.length}장${c.draw.length === 0 ? ' (다음 뽑기 때 버린 더미를 섞음)' : ''}`, `버린 더미 ${c.discard.length}장`, `소멸 ${c.exhaust.length}장 (이번 전투에서 사라짐)`, '기세: 턴마다 +1, 카드를 쓰면 줄어든다'].join('\n')); }
    if (!c.active && !this.tut.seen('combat') && !this._handUp) { ctx.textAlign = 'center'; ctx.font = `13px ${FONT}`; ctx.fillStyle = '#b8a890'; ctx.fillText(n ? '탐험 중에도 카드를 쓸 수 있다 · 새 카드 뽑기는 전투 중에만' : '손패가 비었다 — 다음 전투가 시작되면 다시 채운다', x0 + total / 2, handTop - 12); ctx.textAlign = 'left'; }
    // 카드
    let hoverIdx = -1;
    for (let i = 0; i < n; i++) { const x = x0 + i * (cw + gap); if (this.hit(x, yBase - 10, cw, ch + 10)) hoverIdx = i; }
    for (let i = 0; i < n; i++) {
      const id = c.hand[i], card = CARDS[id]; const x = x0 + i * (cw + gap); const raise = this.sel === i ? 34 : hoverIdx === i ? 22 : 0; const y = yBase - raise;
      this.drawCard(ctx, card, x, y, cw, ch, { playable: c.charge >= card.cost, selected: this.sel === i, key: i + 1 });
      this.buttons.push({ x, y, w: cw, h: ch, fn: () => this.pickCard(i) });
    }
    if (this.sel >= 0 && c.hand[this.sel]) { const card = CARDS[c.hand[this.sel]]; ctx.textAlign = 'center'; ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#ffe680'; ctx.fillText(card.target === 'self' || card.type === 'curse' ? `${card.name}: 같은 숫자를 한 번 더 누르거나 카드를 다시 클릭 · 우클릭 취소` : `${card.name}: 노란 칸의 대상을 클릭 (Enter = 가장 가까운 대상) · 우클릭 취소`, W / 2, yBase - 48); }
    ctx.textAlign = 'left';
  }

  drawCard(ctx, card, x, y, w, h, { playable = true, selected = false, key = null, dim = false } = {}) {
    if (DOT_ON) return this.drawCardDot(ctx, card, x, y, w, h, { playable, selected, key, dim });
    const [c1, c2] = TYPE_COL[card.type] || TYPE_COL.skill; const g = this.game;
    ctx.save(); if (!playable || dim) ctx.globalAlpha = 0.6;
    rr(ctx, x, y, w, h, 10); const gr = ctx.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, c2); gr.addColorStop(1, c1); ctx.fillStyle = gr; ctx.fill();
    ctx.lineWidth = selected ? 4 : 2; ctx.strokeStyle = selected ? '#ffe680' : card.rarity === 'rare' ? '#ffcf4a' : card.rarity === 'uncommon' ? '#9ad0ff' : 'rgba(255,240,220,0.6)'; ctx.stroke();
    rr(ctx, x + 8, y + 30, w - 16, 54, 6); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
    const icon = card.type === 'curse' ? 'curse' : card.fx.burn ? 'burn' : card.fx.poison ? 'poison' : card.fx.holy ? 'crown' : card.fx.root ? 'root' : card.type === 'def' ? 'shield' : card.fx.dash || card.fx.blink || card.fx.retreat ? 'charge' : (card.range || 1) > 1 || card.target === 'dir' ? 'bow' : card.type === 'atk' ? 'sword' : card.fx.str ? 'str' : 'alert';
    const cid = card.id || Object.keys(CARDS).find(k => CARDS[k] === card);
    if (!drawCardScene(ctx, cid, card, x + 8, y + 30, w - 16, 54)) { ctx.imageSmoothingEnabled = false; ctx.drawImage(IconArt(icon), x + w / 2 - 24, y + 33, 48, 48); }
    // 비용
    ctx.beginPath(); ctx.arc(x + 16, y + 16, 15, 0, Math.PI * 2); ctx.fillStyle = '#2a1a0a'; ctx.fill(); ctx.strokeStyle = '#ffb340'; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = 'center'; ctx.font = `bold 17px ${FONT}`; ctx.fillStyle = '#ffd890'; ctx.fillText(card.cost, x + 16, y + 22);
    ctx.font = `bold ${card.name.length > 4 || w < 120 ? 13 : 15}px ${FONT}`; ctx.fillStyle = '#fff6e6'; ctx.fillText(card.name, x + w / 2 + 12, y + 22, w - 40);
    ctx.font = `12.5px ${FONT}`; ctx.fillStyle = '#f4ece0'; const lines = wrap(ctx, cardText(card, g?.player ? { status: g.player.status } : null), w - 16); const maxL = Math.max(1, Math.floor((h - 104 - 18) / 16) + 1); const narrow = w < 120; lines.slice(0, maxL).forEach((l, i) => ctx.fillText(l, x + w / 2, y + 104 + i * 16));
    if (lines.length < maxL) { ctx.font = `11px ${FONT}`; ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillText({ atk: '공격', def: '방어', skill: '기술', curse: '저주' }[card.type] + (narrow ? '' : card.rarity === 'rare' ? ' · 희귀' : card.cls ? ` · ${CLASSES[card.cls].name}` : ''), x + w / 2 - (narrow ? 12 : 0), y + h - 10); }
    if (key) { ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillText(`[${key}]`, x + w - 16, y + h - 10); }
    ctx.restore(); ctx.textAlign = 'left';
  }

  // 증서 카드 (그림 구상: 곳간 장부에서 찢은 양피지 + 금화 도장)
  drawCardDot(ctx, card, x, y, w, h, { playable = true, selected = false, key = null, dim = false } = {}) {
    const g = this.game; x = Math.round(x); y = Math.round(y);
    ctx.save(); const off = !playable || dim;
    if (selected) { ctx.fillStyle = '#f4d67a'; ctx.fillRect(x - 4, y - 4, w + 8, h + 8); ctx.fillStyle = '#1a120c'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4); }
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x + 4, y + 6, w, h);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(cardFrame(card.type, card.rarity, w, h, (card.id || '').length), x, y, Math.floor(w / 2) * 2, Math.floor(h / 2) * 2);
    drawCardScene(ctx, card.id, card, x + 8, y + 30, w - 16, 54);
    ctx.textAlign = 'center'; ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#4a2c0a'; ctx.fillText(card.cost, x + 17, y + 22); ctx.fillStyle = '#fff4d0'; ctx.fillText(card.cost, x + 16, y + 21);
    ctx.font = `bold ${card.name.length > 4 || w < 120 ? 13 : 14}px ${FONT}`; ctx.fillStyle = '#1a0e0a'; ctx.fillText(card.name, x + w / 2 + 11, y + 19, w - 40); ctx.fillStyle = card.type === 'curse' ? '#e0c8f0' : '#fbf0dc'; ctx.fillText(card.name, x + w / 2 + 10, y + 18, w - 40);
    const ink = card.type === 'curse' ? '#e8dcf0' : CARD_INK, soft = card.type === 'curse' ? '#b8a0c8' : CARD_INK_SOFT;
    ctx.font = `12.5px ${FONT}`; ctx.fillStyle = ink; const lines = wrap(ctx, cardText(card, g?.player ? { status: g.player.status } : null), w - 18); const maxL = Math.max(1, Math.floor((h - 104 - 18) / 16) + 1); const narrow = w < 120;
    lines.slice(0, maxL).forEach((l, i) => ctx.fillText(l, x + w / 2, y + 104 + i * 16));
    if (lines.length < maxL) { ctx.font = `11px ${FONT}`; ctx.fillStyle = soft; ctx.fillText({ atk: '공격', def: '방어', skill: '기술', curse: '저주' }[card.type] + (narrow ? '' : card.rarity === 'rare' ? ' · 희귀' : card.cls ? ` · ${CLASSES[card.cls].name}` : ''), x + w / 2 - (narrow ? 12 : 0), y + h - 12); }
    if (key) { ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = soft; ctx.fillText(`[${key}]`, x + w - 18, y + h - 12); }
    if (off) { ctx.fillStyle = 'rgba(20,14,18,0.5)'; ctx.fillRect(x, y, w, h); }
    ctx.restore(); ctx.textAlign = 'left';
  }

  // ───────── 큰 화면들 ─────────
  modal(ctx, title, w = 760, h = 420) { const x = this.W / 2 - w / 2, y = this.H / 2 - h / 2; ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, this.W, this.H); rr(ctx, x, y, w, h, 14); ctx.fillStyle = 'rgba(20,14,24,0.97)'; ctx.fill(); ctx.strokeStyle = '#c8a060'; ctx.lineWidth = 2; ctx.stroke(); ctx.textAlign = 'center'; ctx.font = `bold 22px ${FONT}`; ctx.fillStyle = '#ffe6c0'; ctx.fillText(title, this.W / 2, y + 40); ctx.textAlign = 'left'; return { x, y, w, h }; }
  button(ctx, x, y, w, h, label, fn, { primary = false } = {}) { const hov = this.hit(x, y, w, h); if (DOT_ON) { drawPanel(ctx, x, y, w, h, primary ? (hov ? 'gold' : 'hot') : (hov ? 'hot' : 'panel')); ctx.textAlign = 'center'; ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#1a0e08'; ctx.fillText(label, x + w / 2 + 1, y + h / 2 + 6); ctx.fillStyle = '#fff0d0'; ctx.fillText(label, x + w / 2, y + h / 2 + 5); ctx.textAlign = 'left'; this.buttons.push({ x, y, w, h, fn }); return; } rr(ctx, x, y, w, h, 8); ctx.fillStyle = hov ? (primary ? '#c8862a' : '#4a3a5a') : (primary ? '#8a5a1a' : '#2e2438'); ctx.fill(); ctx.strokeStyle = '#d8b070'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.textAlign = 'center'; ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#fff0d8'; ctx.fillText(label, x + w / 2, y + h / 2 + 5); ctx.textAlign = 'left'; this.buttons.push({ x, y, w, h, fn }); }

  drawReward(ctx) {
    const g = this.game, R = g.pendingReward;
    if (R.kind === 'shrine') {
      const rel = R.relics || []; const m = this.modal(ctx, R.title, 820, rel.length ? 330 : 200); ctx.textAlign = 'center'; ctx.font = `14px ${FONT}`; ctx.fillStyle = '#c8b8a0';
      if (!rel.length) {
        ctx.fillText('"가져가는 만큼, 내놓아라." 금화 60을 바치면 유물 셋이 떠오르고, 그중 하나를 가져갈 수 있다.', this.W / 2, m.y + 70);
        ctx.fillText(`무엇이 나올지는 바치기 전엔 모른다. 대신 기도하면 상처를 메워 준다. (가진 금화 ${g.run.gold})`, this.W / 2, m.y + 94);
        const by = m.y + m.h - 64; const can = g.run.gold >= 60;
        this.button(ctx, m.x + 50, by, 230, 42, can ? '금화 60 바치기' : '금화 60 바치기 (모자람)', () => { if (can) g.resolveReward({ pay: true }); else { g.say('금화가 모자라다 (60 필요)', 'warn'); this.sfx?.play('deny'); } }, { primary: can });
        this.button(ctx, m.x + 295, by, 230, 42, `기도하기 (체력 35% 회복)`, () => g.resolveReward({ pray: true }));
        this.button(ctx, m.x + 540, by, 230, 42, '그냥 떠나기', () => g.resolveReward(null));
        ctx.textAlign = 'left'; return;
      }
      ctx.fillText('제단 위로 유물 셋이 떠올랐다. 하나만 가져갈 수 있다.', this.W / 2, m.y + 68);
      rel.forEach((r, i) => { const x = m.x + 40 + i * 250, y = m.y + 86; const hov = this.hit(x, y, 230, 150); const mine = RELICS[r].cls;
        rr(ctx, x, y, 230, 150, 10); ctx.fillStyle = hov ? 'rgba(110,70,30,0.95)' : 'rgba(60,40,24,0.9)'; ctx.fill(); ctx.strokeStyle = mine ? '#9ad0ff' : '#ffd86a'; ctx.lineWidth = hov ? 2.5 : 1.5; ctx.stroke();
        ctx.fillStyle = '#ffe6a0'; ctx.font = `bold 17px ${FONT}`; ctx.fillText(RELICS[r].name, x + 115, y + 30);
        ctx.font = `13px ${FONT}`; ctx.fillStyle = '#e8dcc8'; wrap(ctx, RELICS[r].text, 206).forEach((l, k) => ctx.fillText(l, x + 115, y + 58 + k * 18));
        ctx.font = `12px ${FONT}`; ctx.fillStyle = mine ? '#9ad0ff' : '#c8b8a0'; ctx.fillText(mine ? `${CLASSES[mine].name} 전용` : '공통', x + 115, y + 138);
        this.buttons.push({ x, y, w: 230, h: 150, fn: () => g.resolveReward({ buy: r }) }); });
      ctx.textAlign = 'left'; return;
    }
    if (R.kind === 'shop') {
      const st = R.item.stock; const price = g.removePrice();
      if (this._shopRemove) { const m = this.modal(ctx, `지울 카드를 고른다 — 금화 ${price} (Esc 또는 우클릭: 돌아가기)`, 900, 560); const uniq = [...new Set(g.run.deck)]; const cw = 92, chh = 128; const cols = Math.min(8, uniq.length);
        uniq.forEach((id, i) => { const x = m.x + m.w / 2 - (cols * (cw + 8)) / 2 + (i % cols) * (cw + 8), y = m.y + 70 + Math.floor(i / cols) * (chh + 8); this.miniCard(ctx, CARDS[id], x, y, cw, chh, g.run.deck.filter(d => d === id).length); this.buttons.push({ x, y, w: cw, h: chh, fn: () => { this._shopRemove = false; g.resolveReward({ remove: id }); } }); });
        this.button(ctx, this.W / 2 - 90, m.y + m.h - 54, 180, 38, '돌아가기', () => { this._shopRemove = false; }); return; }
      const m = this.modal(ctx, R.title, 820, 470); ctx.textAlign = 'center'; ctx.font = `14px ${FONT}`; ctx.fillStyle = '#c8b8a0';
      ctx.fillText(`"필요 없는 건 내가 맡아 주지. 공짜는 아니고." (가진 금화 ${g.run.gold})`, this.W / 2, m.y + 68);
      const cw = 150, ch = 210, xs = this.W / 2 - (3 * cw + 40) / 2;
      st.cards.forEach((s, i) => { const x = xs + i * (cw + 20), y = m.y + 86; const hov = !s.sold && this.hit(x, y, cw, ch);
        this.drawCard(ctx, CARDS[s.id], x, y - (hov ? 8 : 0), cw, ch, { dim: s.sold || g.run.gold < s.price, selected: hov });
        ctx.textAlign = 'center'; ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = s.sold ? '#7a6a5a' : g.run.gold >= s.price ? '#ffd86a' : '#a08060'; ctx.fillText(s.sold ? '팔렸다' : `금화 ${s.price}`, x + cw / 2, y + ch + 22);
        if (!s.sold) this.buttons.push({ x, y, w: cw, h: ch, fn: () => g.resolveReward({ buyCard: s.id }) }); });
      const by = m.y + m.h - 64;
      this.button(ctx, m.x + 40, by, 240, 42, `카드 지우기 (금화 ${price})`, () => { if (g.run.gold < price) { g.say(`금화가 모자라다 (${price} 필요)`, 'warn'); this.sfx?.play('deny'); } else this._shopRemove = true; }, { primary: g.run.gold >= price });
      this.button(ctx, m.x + 295, by, 230, 42, st.potion ? '치유 물약 (금화 30)' : '물약 다 팔림', () => g.resolveReward({ buyPotion: true }));
      this.button(ctx, m.x + 540, by, 240, 42, '떠나기', () => g.resolveReward(null));
      ctx.textAlign = 'left'; return;
    }
    if (this._removePick) { const m = this.modal(ctx, '지울 카드를 고른다 (Esc 또는 우클릭: 돌아가기)', 900, 560); const uniq = [...new Set(g.run.deck)]; const cw = 92, chh = 128; const cols = Math.min(8, uniq.length);
      uniq.forEach((id, i) => { const x = m.x + m.w / 2 - (cols * (cw + 8)) / 2 + (i % cols) * (cw + 8), y = m.y + 70 + Math.floor(i / cols) * (chh + 8); this.miniCard(ctx, CARDS[id], x, y, cw, chh, g.run.deck.filter(d => d === id).length); this.buttons.push({ x, y, w: cw, h: chh, fn: () => { this._removePick = false; g.resolveReward({ removeInstead: id, relic: this._relicPick }); this._relicPick = null; this.flush(); } }); });
      this.button(ctx, this.W / 2 - 90, m.y + m.h - 54, 180, 38, '돌아가기', () => { this._removePick = false; }); return; }
    const m = this.modal(ctx, R.title, 820, R.relics ? 520 : 470);
    ctx.textAlign = 'center'; ctx.font = `14px ${FONT}`; ctx.fillStyle = '#c8b8a0'; ctx.fillText('카드 한 장을 덱에 넣는다 — 건너뛰어 덱을 가볍게 유지하는 것도 전략이다', this.W / 2, m.y + 66);
    const cw = 160, ch = 220; const xs = m.x + m.w / 2 - (R.cards.length * (cw + 20) - 20) / 2;
    this._relicPick = this._relicPick ?? (R.relics ? R.relics[0] : null);
    R.cards.forEach((id, i) => { const x = xs + i * (cw + 20), y = m.y + 86; const hov = this.hit(x, y, cw, ch); this.drawCard(ctx, CARDS[id], x, y - (hov ? 8 : 0), cw, ch, { selected: hov }); this.buttons.push({ x, y, w: cw, h: ch, fn: () => { g.resolveReward({ card: id, relic: this._relicPick }); this._relicPick = null; } }); });
    if (R.relic) { ctx.textAlign = 'center'; ctx.fillStyle = '#ffd86a'; ctx.font = `bold 15px ${FONT}`; ctx.fillText(`함께 얻는 유물: ${RELICS[R.relic].name} — ${RELICS[R.relic].text}  (+금화 40)`, this.W / 2, m.y + 336); }
    if (R.relics) { ctx.textAlign = 'center'; ctx.fillStyle = '#ffd86a'; ctx.font = `bold 15px ${FONT}`; ctx.fillText('유물 하나를 고른다 (먼저 유물을 누르고 카드를 고르세요)', this.W / 2, m.y + 336); R.relics.forEach((r, i) => { const x = m.x + 60 + i * 240, y = m.y + 350; this.button(ctx, x, y, 220, 44, `${this._relicPick === r ? '✔ ' : ''}${RELICS[r].name}`, () => { this._relicPick = r; }, { primary: this._relicPick === r }); ctx.textAlign = 'center'; ctx.font = `12px ${FONT}`; ctx.fillStyle = '#d8ccb8'; ctx.fillText(RELICS[r].text, x + 110, y + 62, 228); }); }
    if (R.canRemove) { ctx.textAlign = 'center'; ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = '#ff9ad0'; ctx.fillText('드문 기회! 카드를 받는 대신 덱의 카드 1장을 지울 수 있다', this.W / 2, m.y + m.h - 104); this.button(ctx, this.W / 2 + 130, m.y + m.h - 60, 220, 40, '대신 카드 1장 지우기', () => { this._removePick = true; }); }
    this.button(ctx, this.W / 2 - 120 - (R.canRemove ? 110 : 0), m.y + m.h - 60, 240, 40, R.skipGold ? `건너뛰기 (+금화 ${R.skipGold})` : '카드 건너뛰기', () => { g.resolveReward({ relic: this._relicPick }); this._relicPick = null; });
    ctx.textAlign = 'left';
  }
  miniCard(ctx, card, x, y, w, h, count) {
    const [c1, c2] = TYPE_COL[card.type] || TYPE_COL.skill; const hov = this.hit(x, y, w, h); rr(ctx, x, y, w, h, 8); const gr = ctx.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, c2); gr.addColorStop(1, c1); ctx.fillStyle = gr; ctx.fill(); ctx.strokeStyle = hov ? '#ffe680' : 'rgba(255,255,255,0.4)'; ctx.lineWidth = hov ? 3 : 1; ctx.stroke();
    ctx.textAlign = 'center'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#fff'; ctx.fillText(card.name, x + w / 2, y + 22); ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = '#ffd890'; ctx.fillText(`기세 ${card.cost}`, x + w / 2, y + 40);
    ctx.drawImage(IconArt(card.type === 'def' ? 'shield' : card.type === 'curse' ? 'curse' : card.type === 'atk' ? 'sword' : 'str'), x + w / 2 - 16, y + 48, 32, 32);
    if (count > 1) { ctx.fillStyle = '#ffe6c0'; ctx.fillText(`×${count}`, x + w / 2, y + h - 12); }
    if (hov) this.tooltip(ctx, `${card.name}: ${cardText(card)}`); ctx.textAlign = 'left';
  }
  drawDeck(ctx) {
    const g = this.game; const m = this.modal(ctx, `덱 ${g.run.deck.length}장 (Tab 닫기)`, Math.min(this.W - 40, 1100), Math.min(this.H - 40, 640));
    const uniq = [...new Set(g.run.deck)]; const cw = 120, ch = 168; const cols = Math.floor((m.w - 40) / (cw + 10));
    uniq.forEach((id, i) => { const x = m.x + 20 + (i % cols) * (cw + 10), y = m.y + 60 + Math.floor(i / cols) * (ch + 10); this.drawCard(ctx, CARDS[id], x, y, cw, ch, {}); const n = g.run.deck.filter(d => d === id).length; if (n > 1) { ctx.font = `bold 16px ${FONT}`; ctx.fillStyle = '#ffe680'; ctx.fillText(`×${n}`, x + cw - 30, y + 50); } });
    if (g.combat.active) { ctx.font = `14px ${FONT}`; ctx.fillStyle = '#c8b8a0'; ctx.fillText(`전투 중: 손 ${g.combat.hand.length} · 뽑을 더미 ${g.combat.draw.length} · 버린 더미 ${g.combat.discard.length} · 소멸 ${g.combat.exhaust.length}`, m.x + 20, m.y + m.h - 16); }
  }
  drawBigMap(ctx) {
    const g = this.game, L = g.level; const m = this.modal(ctx, '지도 (M 닫기)', Math.min(this.W - 40, 1100), Math.min(this.H - 40, 760));
    const s = Math.floor(Math.min((m.w - 40) / L.W, (m.h - 80) / L.H)); const x0 = m.x + m.w / 2 - L.W * s / 2, y0 = m.y + 56;
    for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) { const i = y * L.W + x; if (!g.seen[i]) continue; const t = L.tiles[i];
      const c = t === T.WALL ? '#4a4050' : t === T.WATER ? '#2f6f8a' : t === T.GRASS ? '#4a7a3a' : t === T.EXIT ? '#ffcc33' : t === T.ENTRANCE ? '#88aaff' : t === T.DOOR || t === T.ARCH ? '#a07040' : t === T.PILLAR ? '#30283a' : t === T.CARPET ? '#8a3a4a' : (g.visible[i] ? '#c8baa8' : '#857a6c'); ctx.fillStyle = c; ctx.fillRect(x0 + x * s, y0 + y * s, s, s); }
    for (const it of g.items) if (g.seen[it.y * L.W + it.x]) { ctx.fillStyle = it.kind === 'chest' ? '#ffb84a' : it.kind === 'shrine' ? '#c08aff' : it.kind === 'potion' ? '#ff6a8a' : '#ffe680'; ctx.fillRect(x0 + it.x * s + 1, y0 + it.y * s + 1, s - 2, s - 2); }
    ctx.fillStyle = '#5aff7a'; ctx.fillRect(x0 + g.player.x * s - 1, y0 + g.player.y * s - 1, s + 2, s + 2);
  }
  drawHelp(ctx) {
    const m = this.modal(ctx, '조작과 규칙 (아무 키나 누르면 닫힘)', 960, 680); ctx.font = `15px ${FONT}`; ctx.fillStyle = '#efe4d4';
    const lines = [
      '이동: 방향키/WASD (누르고 있으면 계속) · 대각선: 숫자패드 7·9·1·3 · 마우스 클릭: 그 칸까지 걷기',
      '1~8: 카드 고르기 → 노란 칸의 대상 클릭 (Enter = 가장 가까운 대상) · 우클릭/Esc: 취소',
      'E: 계단 오르내리기·상자 열기 · Q: 물약 · Space: 한 턴 쉬기 · X: 자동 탐험 · R: 체력 찰 때까지 쉬기',
      'Tab: 덱 · M: 지도 · 휠 또는 +/-: 확대',
      '',
      '■ 모든 행동은 한 턴. 턴마다 기세가 1 찬다 (최대 3). 카드는 보통 기세 1~2. 화면 안내는 판마다 한 번씩만 뜬다.',
      '■ 카드는 언제든 쓸 수 있다 — 멀리서 먼저 쏘면 기습이 된다. 손패는 전투가 끝나도 그대로 남는다.',
      '■ 새 카드 뽑기와 덱 다시 섞기는 전투 중에만. 전투가 시작되면 손패를 가득 채운다.',
      '■ 파란 방패 숫자 = 방어막. 다음 내 턴이 시작될 때까지 그만큼 피해를 먼저 막는다.',
      '■ 반짝이며 떠 있는 것 = 줍는 아이템(금화·물약). 바닥에 붙은 상자·제단·기둥 = 구조물.',
      '■ 적은 맵을 돌아다니고, 나를 보면 끝까지 쫓아온다. 시간이 지나면 새 적이 나타난다.',
      '■ 올라가는 계단(E)으로 위층에 돌아가 사냥할 수 있다. 레벨이 너무 높으면 경험치가 준다.',
      '■ 붉게 깜빡이는 칸 = 다음 턴 큰 공격. 머리 위 숫자 = 적의 다음 공격량.',
      '■ 시작 덱은 공격 4 · 방어 4, 그리고 직업마다 다른 시작 유물 하나. 시작 카드는 보상에 안 나온다. 같은 덱 방향 카드가 더 자주 나온다.',
      '■ 전사 반동(움직인 칸) · 도적 표식과 덫 · 마법사 빙결과 거리 · 성기사 성역과 신앙. 적 이름표 아래 칩 = 걸린 상태.',
      '■ 단단한 적은 한 대마다 피해가 줄어든다 — 독·화상·덫·성역·벽 충돌로 뚫어라.',
      '■ 제단: 금화 60을 바치면 유물 셋이 드러나고 하나를 가져간다. 상인: 카드 사기·지우기·물약.',
      '■ 침식: 깊이 내려갈수록 모든 회복이 준다. 전투가 끝나면 최대 체력 25%까지만 천천히 차오른다 — 물약을 아껴라.',
    ];
    lines.forEach((l, i) => ctx.fillText(l, m.x + 30, m.y + 76 + i * 30));
  }
  drawOver(ctx) {
    const g = this.game; const win = g.over.win; const m = this.modal(ctx, win ? '곳간의 셈법을 깨뜨렸다!' : '곳간이 당신을 거두어 갔다', 640, 330);
    ctx.textAlign = 'center'; ctx.font = `16px ${FONT}`; ctx.fillStyle = '#efe4d4';
    ctx.fillText(win ? '마왕을 쓰러뜨리고 살아 나왔다.' : `${g.run.tier}계층 ${g.run.floor}층에서 ${g.over.by}에게 쓰러졌다.`, this.W / 2, m.y + 90);
    ctx.fillText(`처치 ${g.run.kills} · 희귀 몹 ${g.run.rareKills} · 금화 ${g.run.gold} · ${g.run.turns}턴 · 덱 ${g.run.deck.length}장`, this.W / 2, m.y + 124);
    ctx.fillStyle = '#a89a88'; ctx.fillText(`시드 ${g.seed} (같은 시드로 같은 던전을 다시 할 수 있다)`, this.W / 2, m.y + 156); ctx.textAlign = 'left';
    this.button(ctx, this.W / 2 - 110, m.y + 220, 220, 46, '처음으로 (Enter)', () => { this.mode = 'title'; }, { primary: true });
  }

  // 도트 모드 첫 화면: 어두운 돌방, 횃불 두 개, LD 주인공 넷이 숨쉬며 서 있다. 고른 캐릭터는 무기를 든다.
  drawTitleLd(ctx, dt) {
    const W = this.W, H = this.H; this._tt = (this._tt || 0) + dt; const t = this._tt;
    ctx.fillStyle = '#0c0a0e'; ctx.fillRect(0, 0, W, H);
    const bw = 64, bh = 32; for (let y = 0, r = 0; y < H * 0.78; y += bh, r++) for (let x = -(r % 2) * bw / 2; x < W; x += bw) { const n = ((x * 7 + y * 13) >> 3) % 5; ctx.fillStyle = ['#1c1a22', '#201e26', '#1a1820', '#22202a', '#1e1c24'][n]; ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4); ctx.fillStyle = '#26242e'; ctx.fillRect(x + 2, y + 2, bw - 4, 2); }
    ctx.fillStyle = '#16141a'; ctx.fillRect(0, H * 0.78, W, H); for (let x = 0; x < W; x += 48) { ctx.fillStyle = '#1e1c22'; ctx.fillRect(x + 2, H * 0.78 + 2, 44, 20); }
    const fl = (k) => 0.9 + Math.sin(Math.floor(t * 10) / 10 * 9 + k * 2) * 0.06;
    for (const [k, tx] of [[0, W * 0.08], [1, W * 0.92]]) { // 횃불
      const ty = H * 0.34; const gr = ctx.createRadialGradient(tx, ty, 4, tx, ty, 340 * fl(k)); gr.addColorStop(0, 'rgba(255,170,90,0.30)'); gr.addColorStop(0.5, 'rgba(255,140,70,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#4a3020'; ctx.fillRect(tx - 4, ty, 8, 28); ctx.fillStyle = '#6a6a72'; ctx.fillRect(tx - 8, ty + 6, 16, 4);
      const f = Math.floor(t * 8 + k * 3) % 3; ctx.fillStyle = '#e06a2a'; ctx.fillRect(tx - 6, ty - 14 - f * 2, 12, 14 + f * 2); ctx.fillStyle = '#ffc860'; ctx.fillRect(tx - 4, ty - 10 - f, 8, 10 + f); ctx.fillStyle = '#fff0b0'; ctx.fillRect(tx - 2, ty - 6, 4, 6);
    }
    ctx.textAlign = 'center'; ctx.font = `bold 48px ${FONT}`; ctx.fillStyle = '#2a1608'; ctx.fillText('황금 곳간', W / 2 + 3, H * 0.1 + 3); ctx.fillStyle = '#e8c060'; ctx.fillText('황금 곳간', W / 2, H * 0.1);
    ctx.font = `14px ${FONT}`; ctx.fillStyle = '#a89070'; ctx.fillText('가져가는 만큼, 내놓아라', W / 2, H * 0.1 + 30);
    const keys = Object.keys(CLASSES); const sc = H >= 760 ? 3 : 2; const cw = Math.min(230, (W - 80) / keys.length - 16); const x0 = W / 2 - (keys.length * (cw + 16) - 16) / 2;
    const floorY = H * 0.1 + 60 + 136 * sc;
    keys.forEach((k, i) => { const C = CLASSES[k]; const x = x0 + i * (cw + 16), cx = x + cw / 2; const sel = this.titleSel === k; const locked = this.isLocked(k);
      const hov = this.hit(x, floorY - 132 * sc, cw, 132 * sc + 120);
      if (sel) { const gr = ctx.createRadialGradient(cx, floorY - 60 * sc, 10, cx, floorY - 60 * sc, 90 * sc); gr.addColorStop(0, 'rgba(255,200,120,0.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(x - 40, floorY - 140 * sc, cw + 80, 150 * sc); }
      ctx.save(); if (locked) { ctx.globalAlpha = 0.18; ctx.filter = 'grayscale(1) brightness(0.4)'; }
      const lift = sel ? Math.min(1, ((this._selT?.[k] ?? 0))) : 0; if (sel) { this._selT = this._selT || {}; this._selT[k] = Math.min(1, (this._selT[k] || 0) + dt * 4); } else if (this._selT) this._selT[k] = 0;
      // 모션은 에디터(editor/motion.html)가 저장한 assets/anim/motions.json 에서 온다
      const md = motionData(); // 모션 파일이나 그림을 읽는 중이면 아무것도 그리지 않음 (도트로 잠깐 바뀌어 보이지 않게)
      if (!md) {} else if (md.chars?.[k]) drawMotion(ctx, k, sel ? 'select' : 'idle', t + i * 0.9, cx, floorY, 128 * sc); else if (!drawLdHero(ctx, k, t, sel, k === 'mage' ? 0 : lift, cx, floorY, sc)) drawArt(ctx, k, 'idle0', cx - 80, floorY - 170, 160, 160);
      ctx.restore();
      drawPanel(ctx, x, floorY + 10, cw, 118, sel ? 'gold' : hov ? 'hot' : 'panel'); ctx.fillStyle = 'rgba(14,10,8,0.82)'; ctx.fillRect(x + 8, floorY + 18, cw - 16, 102);
      if (locked) { ctx.font = `bold 18px ${FONT}`; ctx.fillStyle = '#8a7a68'; ctx.fillText(`잠김 · ${C.name}`, cx, floorY + 40); ctx.font = `12px ${FONT}`; wrap(ctx, C.unlock?.text || '', cw - 24).slice(0, 3).forEach((l, jj) => ctx.fillText(l, cx, floorY + 64 + jj * 16)); this.buttons.push({ x, y: floorY - 132 * sc, w: cw, h: 132 * sc + 120, fn: () => {} }); return; }
      ctx.font = `bold 18px ${FONT}`; ctx.fillStyle = sel ? '#ffe6a0' : '#e8d4b0'; ctx.fillText(`${C.hero} · ${C.name}`, cx, floorY + 36);
      ctx.font = `12px ${FONT}`; ctx.fillStyle = '#b8a488'; ctx.fillText(`체력 ${C.hp} · 손패 ${C.hand}장 · 덱 ${C.deck.length}장`, cx, floorY + 56);
      wrap(ctx, C.blurb, cw - 24).slice(0, 3).forEach((l, j) => ctx.fillText(l, cx, floorY + 76 + j * 16));
      this.buttons.push({ x, y: floorY - 132 * sc, w: cw, h: 132 * sc + 120, fn: () => { if (this.titleSel === k) this.start(k); else this.titleSel = k; } }); });
    if (this.isLocked(this.titleSel)) this.titleSel = 'warrior';
    if (keys.some(k => this.isLocked(k))) { ctx.font = `12px ${FONT}`; const tx = W - 190, ty = H - 16; ctx.fillStyle = this.hit(tx, ty - 14, 180, 20) ? '#c8a060' : '#5a4e44'; ctx.textAlign = 'left'; ctx.fillText('(테스트용) 모든 직업 열기', tx, ty); this.buttons.push({ x: tx, y: ty - 14, w: 180, h: 20, fn: () => { keys.forEach(k => this.unlocked.add(k)); saveUnlocks([...this.unlocked]); } }); ctx.textAlign = 'center'; }
    this.button(ctx, W / 2 - 130, Math.min(H - 52, floorY + 138), 260, 44, `${j(CLASSES[this.titleSel].hero, '으로')} 들어가기 (Enter)`, () => this.start(this.titleSel), { primary: true });
    ctx.textAlign = 'left';
  }
  drawTitle(ctx, dt) {
    if (DOT_ON) return this.drawTitleLd(ctx, dt);
    const W = this.W, H = this.H; this._tt = (this._tt || 0) + dt;
    const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#120c18'); gr.addColorStop(1, '#2a1a14'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { const x = (i * 197 + this._tt * 12 * (1 + (i % 3))) % W, y = H - ((i * 131 + this._tt * 30 * (1 + (i % 4))) % H); ctx.fillStyle = `rgba(255,${160 + (i % 5) * 15},80,${0.15 + (i % 4) * 0.08})`; ctx.fillRect(x, y, 3, 3); }
    ctx.textAlign = 'center'; ctx.font = `bold 64px ${FONT}`; ctx.fillStyle = '#ffd890'; ctx.strokeStyle = '#3a1a08'; ctx.lineWidth = 6; ctx.strokeText('황금 곳간', W / 2, H * 0.18); ctx.fillText('황금 곳간', W / 2, H * 0.18);
    ctx.font = `18px ${FONT}`; ctx.fillStyle = '#c8b090'; ctx.fillText('가져가는 만큼, 내놓아라 — 테스트 버전', W / 2, H * 0.18 + 40);
    const keys = Object.keys(CLASSES); const cw = 220, ch = 300; const x0 = W / 2 - (keys.length * (cw + 20) - 20) / 2; const y0 = H * 0.3;
    keys.forEach((k, i) => { const C = CLASSES[k]; const x = x0 + i * (cw + 20); const sel = this.titleSel === k; const hov = this.hit(x, y0, cw, ch);
      rr(ctx, x, y0 - (sel ? 10 : 0), cw, ch, 14); ctx.fillStyle = sel ? 'rgba(80,50,30,0.9)' : 'rgba(30,22,34,0.85)'; ctx.fill(); ctx.strokeStyle = sel ? '#ffd890' : hov ? '#c8a060' : 'rgba(255,255,255,0.15)'; ctx.lineWidth = sel ? 3 : 1.5; ctx.stroke();
      if (this.isLocked(k)) { ctx.save(); ctx.globalAlpha = 0.25; drawArt(ctx, k, 'idle0', x + cw / 2 - 80, y0 + 10, 160, 160); ctx.restore(); ctx.font = `bold 20px ${FONT}`; ctx.fillStyle = '#8a7a68'; ctx.fillText(`🔒 ${C.name}`, x + cw / 2, y0 + 196); ctx.font = `13px ${FONT}`; wrap(ctx, C.unlock?.text || '', cw - 24).forEach((l, jj) => ctx.fillText(l, x + cw / 2, y0 + 226 + jj * 18)); this.buttons.push({ x, y: y0, w: cw, h: ch, fn: () => {} }); return; }
      const art = heroArt(k); ctx.imageSmoothingEnabled = true; const fr = sel ? 'walk' + (Math.floor(this._tt / 0.09) % 8) : 'idle' + (Math.floor(this._tt / 0.24) % 4); drawArt(ctx, k, fr, x + cw / 2 - 80, y0 + 10 - (sel ? 10 : 0), 160, 160);
      ctx.font = `bold 20px ${FONT}`; ctx.fillStyle = '#ffe6c0'; ctx.fillText(`${C.hero} · ${C.name}`, x + cw / 2, y0 + 196 - (sel ? 10 : 0)); ctx.font = `13px ${FONT}`; ctx.fillStyle = '#c8b8a0'; ctx.fillText(`체력 ${C.hp} · 손패 ${C.hand}장 · 덱 ${C.deck.length}장`, x + cw / 2, y0 + 220 - (sel ? 10 : 0));
      wrap(ctx, C.blurb, cw - 24).forEach((l, j) => ctx.fillText(l, x + cw / 2, y0 + 246 + j * 18 - (sel ? 10 : 0)));
      this.buttons.push({ x, y: y0, w: cw, h: ch, fn: () => { if (this.titleSel === k) this.start(k); else this.titleSel = k; } }); });
    if (this.isLocked(this.titleSel)) this.titleSel = 'warrior';
    if ([...Object.keys(CLASSES)].some(k => this.isLocked(k))) { ctx.font = `12px ${FONT}`; const tx = W - 190, ty = H - 30; ctx.fillStyle = this.hit(tx, ty - 14, 180, 20) ? '#c8a060' : '#5a4e44'; ctx.textAlign = 'left'; ctx.fillText('(테스트용) 모든 직업 열기', tx, ty); this.buttons.push({ x: tx, y: ty - 14, w: 180, h: 20, fn: () => { Object.keys(CLASSES).forEach(k => this.unlocked.add(k)); saveUnlocks([...this.unlocked]); } }); ctx.textAlign = 'center'; }
    this.button(ctx, W / 2 - 130, y0 + ch + 40, 260, 52, `${j(CLASSES[this.titleSel].hero, '으로')} 들어가기 (Enter)`, () => this.start(this.titleSel), { primary: true });
    ctx.textAlign = 'center'; ctx.font = `13px ${FONT}`; ctx.fillStyle = '#8a7a68'; ctx.fillText(`시드 ${this.seedText} · ${CFG.TIER_COUNT}계층 × ${CFG.FLOORS_PER_TIER}층 · 자체 엔진 (유니티 없음)`, W / 2, y0 + ch + 120); ctx.textAlign = 'left';
  }
}

// 내 상태 칩: [상태 키, 이름, 색, 설명]. CHIP_FLAG는 숫자 없이 이름만 보인다
const PLAYER_CHIPS = [
  ['mom', '반동', '#ff9a5a', '움직인 칸마다 1씩 쌓인다. 반동 카드가 한꺼번에 쓴다.'],
  ['faith', '신앙', '#ffe68a', '전투 중 회복한 만큼 쌓인다. 심판이 피해로 바꾼다.'],
  ['venom', '독 바름', '#8ae06a', '다음 공격 이 횟수만큼 독 2를 건다.'],
  ['iceArmor', '얼음 갑옷', '#9ad8ff', '나를 때린 적을 속박 2. 남은 턴.'],
  ['inertia', '관성', '#ff9a5a', '반동 상한 +3, 반동을 써도 절반이 남는다.'],
  ['slamPow', '벽꿍', '#ff9a5a', '벽·적에 처박는 피해 2배.'],
  ['fortify', '버티기', '#9ec8ff', '제자리에서 기다릴 때마다 이만큼 방어막.'],
  ['barricade', '철갑', '#9ec8ff', '방어막이 턴마다 줄지 않는다.'],
  ['scar', '흉터', '#ff6a6a', '적에게 맞아 체력이 깎일 때마다 힘 +1 (전투당 최대 4).'],
  ['plague', '전염', '#8ae06a', '독 걸린 적이 죽으면 그 독이 주변 2칸 적에게 옮는다.'],
  ['trapPow', '올무 숙련', '#d8b070', '덫 피해 증가, 덫을 놓을 때 방어막 3.'],
  ['farPow', '거리 감각', '#c8a0ff', '4칸 이상 떨어진 적에게 카드 피해 증가.'],
  ['sanctPow', '성지', '#ffe68a', '성역 피해 증가, 성역 위에서 매 턴 체력 1 회복.'],
  ['overflow', '넘치는 빛', '#ffe68a', '넘친 회복은 방어막이 되고, 신앙이 2배로 쌓인다.'],
  ['retri', '보복', '#ffb0b0', '가시가 사라지지 않고 가시 피해가 늘어난다.'],
];
const CHIP_FLAG = new Set(['inertia', 'slamPow', 'barricade', 'plague', 'overflow']);
// 체력 옆 방어막: 숫자가 박힌 파란 방패
export function drawShield(ctx, x, y, s, n) {
  ctx.save(); ctx.beginPath(); ctx.moveTo(x + s / 2, y); ctx.lineTo(x + s, y + s * 0.18); ctx.lineTo(x + s * 0.92, y + s * 0.62); ctx.lineTo(x + s / 2, y + s); ctx.lineTo(x + s * 0.08, y + s * 0.62); ctx.lineTo(x, y + s * 0.18); ctx.closePath();
  const gr = ctx.createLinearGradient(x, y, x + s, y + s); gr.addColorStop(0, '#9ed2ff'); gr.addColorStop(1, '#2f6ec8'); ctx.fillStyle = gr; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#e8f4ff'; ctx.stroke();
  ctx.textAlign = 'center'; ctx.font = `bold ${Math.round(s * 0.46)}px ${FONT}`; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#0c2a5a'; ctx.lineWidth = 3; ctx.strokeText(n, x + s / 2, y + s * 0.62); ctx.fillText(n, x + s / 2, y + s * 0.62); ctx.restore();
}
function enemyTip(g, e) {
  const hint = { melee: '붙어서 때린다', ranged: '거리를 두고 던진다 — 모퉁이 뒤로 숨어라', erratic: '빠르고 제멋대로 날아다닌다', splitter: '맞으면 갈라진다 — 한 번에 크게 때려라', ambusher: '물속에 숨어 있다가 덮친다', thief: '금화를 훔쳐 달아난다 — 놓치면 사라진다',
    pack: '무리 지어 옆구리를 노린다. 붙어 있는 동료 수만큼 세진다 — 통로로 끌어들여라', charger: '일직선에 서면 돌진한다 — 붉은 줄에서 비켜서라', reviver: '쓰러지면 4턴 뒤 일어난다 — 뼈를 부숴라', phaser: '벽을 통과하고, 때리면 체력을 빨아들인다', webber: '거미줄로 발을 묶는다 (카드는 쓸 수 있다)',
    curser: '덱에 저주 카드를 섞는다. 붙으면 순간 이동', shield_front: '정면 피해 70% 감소 — 옆·뒤를 노려라', smasher: '느리지만 3×3을 내려찍는다 — 붉은 칸에서 벗어나라', mimic: '상자인 척한다' }[e.def.ai] || (e.boss ? '보스: 체력이 줄 때마다 패턴이 바뀐다' : '희귀 몹: 주변 몹을 강화한다 (+1 피해). 방심하면 죽는다');
  const st = { sleep: '자는 중 (기습하면 2배)', wander: '돌아다니는 중', hunt: '나를 쫓는 중', flee: '달아나는 중', bones: '뼈 무더기' }[e.ai.state] || '';
  let it = ''; if (e.intent?.dmg) it = `\n다음 행동: ${e.intent.danger ? '큰 공격! ' : ''}${e.intent.dmg[0]}~${e.intent.dmg[1]} 피해`;
  const blk = e.block > 0 ? `\n방어막 ${e.block} (이만큼 피해를 먼저 막는다)` : '';
  const s = Object.entries(e.status).filter(([k, v]) => v > 0 && typeof v === 'number').map(([k, v]) => `${{ poison: '독', burn: '화상', root: '속박', stun: '기절', rage: '격분', mark: '표식', frozen: '빙결', weak: '약화', vuln: '취약' }[k] || k} ${v}`).join(', ');
  const arm = e.def.armor ? `\n단단함 ${e.def.armor}: 한 번 맞을 때마다 피해 -${e.def.armor} (독·화상·덫·성역·벽 충돌은 그대로)` : '';
  const fly = e.def.flying ? '\n날아다닌다: 덫을 밟지 않는다' : '';
  return `${e.def.name}${e.rare ? ' [희귀]' : e.boss ? ' [보스]' : ''}  체력 ${e.hp}/${e.maxHp}${blk}\n${st}${s ? ' · ' + s : ''}\n${hint}${it}${arm}${fly}`;
}
void DIRS8; void Game;
