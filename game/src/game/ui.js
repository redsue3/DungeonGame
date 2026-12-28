// 화면 위 정보(HUD), 카드 손패, 입력, 시작·보상·제단·결과 화면
import { CFG } from './config.js';
import { Game, CARDS, CLASSES, RELICS, T } from './game.js';
import { cardText } from './data/cards.js';
import { WorldView } from './view.js';
import { IconArt } from './art/props.js';
import { creatureFrames } from './art/creatures.js';
import { cheb, DIRS8 } from '../engine/path.js';
import { Sfx } from '../engine/audio.js';
import { j } from './josa.js';

const FONT = '"Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
const TYPE_COL = { atk: ['#7a2a26', '#c8574a'], def: ['#23406e', '#4f86c8'], skill: ['#24553a', '#4aa56a'], curse: ['#3a1a4a', '#8a4ab8'] };
const KEYDIR = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
  Numpad8: [0, -1], Numpad2: [0, 1], Numpad4: [-1, 0], Numpad6: [1, 0], Numpad7: [-1, -1], Numpad9: [1, -1], Numpad1: [-1, 1], Numpad3: [1, 1], Home: [-1, -1], PageUp: [1, -1], End: [-1, 1], PageDown: [1, 1] };

function wrap(ctx, text, maxW) { const words = text.split(' '); const lines = []; let cur = ''; for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur); return lines; }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

export class App {
  constructor(canvas) {
    this.cv = canvas; this.ctx = canvas.getContext('2d'); this.sfx = new Sfx();
    this.mode = 'title'; this.titleSel = 'warrior'; this.mouse = [0, 0]; this.hover = null; this.sel = -1; this.auto = null; this.held = null; this.holdT = 0;
    this.buttons = []; this.msgScroll = 0; this.seedText = String(Math.floor(Math.random() * 1e6));
    addEventListener('resize', () => this.resize()); this.resize();
    addEventListener('keydown', (e) => this.onKey(e)); addEventListener('keyup', (e) => { if (this.held === e.key || this.held === e.code) this.held = null; });
    canvas.addEventListener('mousemove', (e) => { this.mouse = [e.offsetX, e.offsetY]; });
    canvas.addEventListener('mousedown', (e) => this.onClick(e));
    canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); this.cancel(); });
    canvas.addEventListener('wheel', (e) => { if (this.mode === 'play' && this.view) { this.view.zoom = Math.max(1, Math.min(3, this.view.zoom + (e.deltaY < 0 ? 1 : -1))); } }, { passive: true });
    const q = new URLSearchParams(location.search); if (q.get('seed')) this.seedText = q.get('seed'); if (q.get('cls') && CLASSES[q.get('cls')]) this.start(q.get('cls'));
    this.last = performance.now(); requestAnimationFrame((t) => this.frame(t));
  }
  // 테스트용: 화면이 숨어 있어도 프레임을 강제로 진행
  step(n = 60, ms = 33) { for (let i = 0; i < n; i++) this.frame(this.last + ms, true); }
  resize() { const dpr = window.devicePixelRatio || 1; this.dpr = dpr; this.W = innerWidth; this.H = innerHeight; this.cv.width = Math.round(this.W * dpr); this.cv.height = Math.round(this.H * dpr); this.cv.style.width = this.W + 'px'; this.cv.style.height = this.H + 'px'; }

  start(cls) {
    const seed = Number(this.seedText) || Math.floor(Math.random() * 1e6);
    const q = new URLSearchParams(location.search); this.game = new Game({ cls, seed, startTier: +q.get('tier') || 1, startFloor: +q.get('floor') || 1 }); this.view = new WorldView(this.game); this.view.zoom = this.H >= 1300 ? 2 : 1; this.mode = 'play'; this.sel = -1; this.auto = null;
    this.view.consume(this.game.events, (n) => this.sfx.play(n)); this.game.events.length = 0; this.sfx.play('stairs');
  }

  // ───────── 입력 ─────────
  onKey(e) {
    this.sfx.ensure();
    if (this.mode === 'title') { if (e.key === 'Enter') this.start(this.titleSel); const keys = Object.keys(CLASSES); const i = keys.indexOf(this.titleSel); if (e.key === 'ArrowRight') this.titleSel = keys[(i + 1) % 4]; if (e.key === 'ArrowLeft') this.titleSel = keys[(i + 3) % 4]; return; }
    if (this.mode === 'over') { if (e.key === 'Enter' || e.key === ' ') this.mode = 'title'; return; }
    if (this.mode === 'help') { this.mode = 'play'; return; }
    if (this.mode === 'deck' || this.mode === 'map') { if (['Escape', 'Tab', 'm', 'M', 'ㅡ'].includes(e.key) || e.key === 'Tab') { e.preventDefault(); this.mode = 'play'; } return; }
    if (this.mode !== 'play') return;
    const g = this.game; if (g.pendingReward) { if (e.key === 'Escape') { /* 보상은 골라야 함 */ } return; }
    if (e.key === 'Tab') { e.preventDefault(); this.mode = 'deck'; return; }
    if (e.key === 'm' || e.key === 'M' || e.key === 'ㅡ') { this.mode = 'map'; return; }
    if (e.key === 'h' || e.key === 'H' || e.key === '?' || e.key === 'F1' || e.key === 'ㅗ') { e.preventDefault(); this.mode = 'help'; return; }
    if (e.key === 'Escape') { this.cancel(); return; }
    if (e.key === '+' || e.key === '=') { this.view.zoom = Math.min(3, this.view.zoom + 1); return; }
    if (e.key === '-') { this.view.zoom = Math.max(1, this.view.zoom - 1); return; }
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
  cancel() { this.sel = -1; this.auto = null; }
  pickCard(i) {
    const g = this.game; const c = g.combat;
    if (!c.active) { const vis = g.enemies.some(e => e.alive && g.isVisible(e.x, e.y) && e.ai.state !== 'disguised'); if (vis) { g.startCombat(true); this.flush(); } else { g.say('보이는 적이 없다 — 카드는 전투에서 쓴다', 'warn'); this.sfx.play('deny'); return; } }
    if (i >= c.hand.length) return;
    const card = CARDS[c.hand[i]];
    if (this.sel === i && (card.target === 'self' || card.type === 'curse')) { this.tryPlay(null); return; }
    if (c.charge < card.cost) { g.say(`기세가 모자라다 (${c.charge}/${card.cost}) — 한 턴 움직이거나 기다리면 1씩 찬다`, 'warn'); this.sfx.play('deny'); return; }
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
    if (this.mode === 'title') this.drawTitle(ctx, dt);
    else {
      const g = this.game;
      if (this.mode === 'play' && !g.pendingReward) {
        if (this.held && !this.view.busy()) { this.holdT -= dt; if (this.holdT <= 0) { const d = KEYDIR[this.held]; if (d) this.doAct({ type: 'move', dx: d[0], dy: d[1] }); this.holdT = 0.02; } }
        this.autoStep();
      }
      this.view.update(dt);
      const ui = this.computeUi();
      this.view.draw(ctx, this.W, this.H, ui);
      this.drawHud(ctx, ui);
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
    const overHud = this.mouse[1] > this.H - 230 && g.combat.active;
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
    rr(ctx, 12, 12, 360, 104, 10); ctx.fillStyle = 'rgba(14,10,18,0.82)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,220,160,0.25)'; ctx.stroke();
    const art = creatureFrames(g.run.cls); ctx.imageSmoothingEnabled = false; ctx.drawImage(art.frames['idle' + (Math.floor(this.view.time / 0.55) % 2)], 10, 18, 88, 88);
    ctx.font = `bold 17px ${FONT}`; ctx.fillStyle = '#ffe6c0'; ctx.fillText(`${C.hero} · ${C.name}`, 100, 36);
    const bw = 250; ctx.fillStyle = '#2a0e10'; ctx.fillRect(100, 46, bw, 18); ctx.fillStyle = '#d94040'; ctx.fillRect(100, 46, bw * Math.max(0, p.hp / p.maxHp), 18);
    if (p.block > 0) { ctx.fillStyle = 'rgba(120,180,255,0.85)'; ctx.fillRect(100, 62, Math.min(bw, bw * p.block / p.maxHp), 4); }
    ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = '#fff'; ctx.fillText(`체력 ${p.hp} / ${p.maxHp}${p.block ? `   방어막 ${p.block}` : ''}`, 106, 60);
    ctx.font = `14px ${FONT}`; ctx.fillStyle = '#ffd86a'; ctx.fillText(`금화 ${g.run.gold}`, 100, 86); ctx.fillStyle = '#ff8aa0'; ctx.fillText(`물약 ${g.run.potions} (Q)`, 180, 86); ctx.fillStyle = '#c8d0ff'; ctx.fillText(`덱 ${g.run.deck.length}장 (Tab)`, 268, 86);
    // 상태
    let sx = 100; for (const [k, ic] of [['poison', 'poison'], ['burn', 'burn'], ['root', 'root'], ['stun', 'stun'], ['str', 'str']]) { const v = p.status[k]; if (v > 0) { ctx.drawImage(IconArt(ic), sx, 92, 20, 20); ctx.fillStyle = '#fff'; ctx.font = `bold 12px ${FONT}`; ctx.fillText(v, sx + 21, 108); sx += 44; } }
    if (p.status.thorns?.t > 0) { ctx.drawImage(IconArt('thorns'), sx, 92, 20, 20); ctx.fillText(p.status.thorns.v, sx + 21, 108); sx += 44; }
    if (p.status.empower > 0) { ctx.fillStyle = '#ffcc66'; ctx.fillText(`다음 공격 +${p.status.empower}`, sx, 108); }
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
    if (c.active) this.drawHand(ctx); else this.drawExploreBar(ctx);
    // 마우스 아래 적 설명
    if (ui.hoverTile && !this.sel >= 0) { const e = g.enemyAt(...ui.hoverTile); if (e && g.isVisible(e.x, e.y) && e.ai.state !== 'disguised') this.tooltip(ctx, enemyTip(g, e)); else { const it = g.itemAt(...ui.hoverTile); if (it && g.seen[it.y * g.level.W + it.x]) this.tooltip(ctx, { gold: `금화 ${it.amount}`, potion: '치유 물약: 최대 체력 40% 회복', chest: it.opened ? '빈 상자' : '보물 상자: 부딪치면 카드 3장 중 1장', shrine: it.used ? '빛이 꺼진 제단' : '곳간의 제단: 카드 빼기(덱 압축)·치유·유물 거래' }[it.kind]); else if (g.tile(...ui.hoverTile) === T.EXIT) this.tooltip(ctx, '내려가는 계단 (올라선 뒤 E)'); } }
    ctx.restore();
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
    const g = this.game; const lines = g.log.slice(-6); const y0 = this.H - (g.combat.active ? 250 : 92) - lines.length * 20;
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
    const g = this.game, c = g.combat; const W = this.W, H = this.H; const n = c.hand.length; const gap = 10; const avail = W - 200 - 170;
    const cw = Math.max(96, Math.min(140, Math.floor((avail - (n - 1) * gap) / Math.max(1, n)))), ch = Math.round(cw * 1.4);
    const total = n * cw + (n - 1) * gap; const x0 = 186 + Math.max(0, (avail - total) / 2); const yBase = H - ch - 14;
    // 기세
    const cap = g.chargeCap; const ox = 32, oy = H - 120;
    rr(ctx, ox - 16, oy - 64, 140, 150, 12); ctx.fillStyle = 'rgba(14,10,18,0.85)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,200,120,0.3)'; ctx.stroke();
    ctx.textAlign = 'center'; ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#ffd890'; ctx.fillText('기세', ox + 54, oy - 40);
    for (let i = 0; i < Math.max(cap, c.charge); i++) { const cx = ox + 14 + (i % 3) * 40, cy = oy - 6 + Math.floor(i / 3) * 40; ctx.beginPath(); ctx.arc(cx + 8, cy, 15, 0, Math.PI * 2); ctx.fillStyle = i < c.charge ? '#ffb340' : '#3a2a20'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = i < c.charge ? '#fff0b0' : '#6a5040'; ctx.stroke(); if (i < c.charge) { ctx.beginPath(); ctx.arc(cx + 3, cy - 5, 5, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,220,0.7)'; ctx.fill(); } }
    ctx.font = `12px ${FONT}`; ctx.fillStyle = '#c8b8a0'; ctx.fillText(`턴마다 +1 · 카드는 보통 ${CFG.CARD_COST}`, ox + 54, oy + 74);
    // 더미
    ctx.font = `13px ${FONT}`; ctx.fillStyle = '#c8d0ff'; ctx.textAlign = 'left';
    const pileX = Math.min(W - 160, x0 + total + 18); rr(ctx, pileX - 8, H - 140, 150, 96, 10); ctx.fillStyle = 'rgba(14,10,18,0.8)'; ctx.fill(); ctx.fillStyle = '#c8d0ff'; ctx.fillText(`뽑을 더미 ${c.draw.length}`, pileX, H - 116); ctx.fillText(`버린 더미 ${c.discard.length}`, pileX, H - 94); ctx.fillText(`소멸 ${c.exhaust.length}`, pileX, H - 72);
    ctx.fillStyle = '#9a8a78'; ctx.font = `12px ${FONT}`; ctx.fillText(c.draw.length === 0 ? '다음 뽑기 때 다시 섞음' : '', pileX, H - 52);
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
    const [c1, c2] = TYPE_COL[card.type] || TYPE_COL.skill; const g = this.game;
    ctx.save(); if (!playable || dim) ctx.globalAlpha = 0.6;
    rr(ctx, x, y, w, h, 10); const gr = ctx.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, c2); gr.addColorStop(1, c1); ctx.fillStyle = gr; ctx.fill();
    ctx.lineWidth = selected ? 4 : 2; ctx.strokeStyle = selected ? '#ffe680' : card.rarity === 'rare' ? '#ffcf4a' : card.rarity === 'uncommon' ? '#9ad0ff' : 'rgba(255,240,220,0.6)'; ctx.stroke();
    rr(ctx, x + 8, y + 30, w - 16, 54, 6); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
    const icon = card.type === 'curse' ? 'curse' : card.fx.burn ? 'burn' : card.fx.poison ? 'poison' : card.fx.holy ? 'crown' : card.fx.root ? 'root' : card.type === 'def' ? 'shield' : card.fx.dash || card.fx.blink || card.fx.retreat ? 'charge' : (card.range || 1) > 1 || card.target === 'dir' ? 'bow' : card.type === 'atk' ? 'sword' : card.fx.str ? 'str' : 'alert';
    ctx.imageSmoothingEnabled = false; ctx.drawImage(IconArt(icon), x + w / 2 - 24, y + 33, 48, 48);
    // 비용
    ctx.beginPath(); ctx.arc(x + 16, y + 16, 15, 0, Math.PI * 2); ctx.fillStyle = '#2a1a0a'; ctx.fill(); ctx.strokeStyle = '#ffb340'; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = 'center'; ctx.font = `bold 17px ${FONT}`; ctx.fillStyle = '#ffd890'; ctx.fillText(card.cost, x + 16, y + 22);
    ctx.font = `bold ${card.name.length > 4 || w < 120 ? 13 : 15}px ${FONT}`; ctx.fillStyle = '#fff6e6'; ctx.fillText(card.name, x + w / 2 + 12, y + 22, w - 40);
    ctx.font = `12.5px ${FONT}`; ctx.fillStyle = '#f4ece0'; const lines = wrap(ctx, cardText(card, g?.player ? { status: g.player.status } : null), w - 16); const maxL = Math.max(1, Math.floor((h - 104 - 18) / 16) + 1); const narrow = w < 120; lines.slice(0, maxL).forEach((l, i) => ctx.fillText(l, x + w / 2, y + 104 + i * 16));
    if (lines.length < maxL) { ctx.font = `11px ${FONT}`; ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillText({ atk: '공격', def: '방어', skill: '기술', curse: '저주' }[card.type] + (narrow ? '' : card.rarity === 'rare' ? ' · 희귀' : card.cls ? ` · ${CLASSES[card.cls].name}` : ''), x + w / 2 - (narrow ? 12 : 0), y + h - 10); }
    if (key) { ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillText(`[${key}]`, x + w - 16, y + h - 10); }
    ctx.restore(); ctx.textAlign = 'left';
  }

  // ───────── 큰 화면들 ─────────
  modal(ctx, title, w = 760, h = 420) { const x = this.W / 2 - w / 2, y = this.H / 2 - h / 2; ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, this.W, this.H); rr(ctx, x, y, w, h, 14); ctx.fillStyle = 'rgba(20,14,24,0.97)'; ctx.fill(); ctx.strokeStyle = '#c8a060'; ctx.lineWidth = 2; ctx.stroke(); ctx.textAlign = 'center'; ctx.font = `bold 22px ${FONT}`; ctx.fillStyle = '#ffe6c0'; ctx.fillText(title, this.W / 2, y + 40); ctx.textAlign = 'left'; return { x, y, w, h }; }
  button(ctx, x, y, w, h, label, fn, { primary = false } = {}) { const hov = this.hit(x, y, w, h); rr(ctx, x, y, w, h, 8); ctx.fillStyle = hov ? (primary ? '#c8862a' : '#4a3a5a') : (primary ? '#8a5a1a' : '#2e2438'); ctx.fill(); ctx.strokeStyle = '#d8b070'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.textAlign = 'center'; ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#fff0d8'; ctx.fillText(label, x + w / 2, y + h / 2 + 5); ctx.textAlign = 'left'; this.buttons.push({ x, y, w, h, fn }); }

  drawReward(ctx) {
    const g = this.game, R = g.pendingReward;
    if (R.kind === 'shrine') {
      const m = this.modal(ctx, R.title, 820, 520); ctx.textAlign = 'center'; ctx.font = `14px ${FONT}`; ctx.fillStyle = '#c8b8a0';
      ctx.fillText('"가져가는 만큼, 내놓아라." 한 가지만 고를 수 있다.', this.W / 2, m.y + 68);
      this.button(ctx, m.x + 40, m.y + 86, 230, 40, `치유 (체력 35%)`, () => g.resolveReward({ pray: true }));
      this.button(ctx, m.x + 295, m.y + 86, 230, 40, `유물 사기 (금화 60)`, () => g.resolveReward({ buy: true }), { primary: g.run.gold >= 60 });
      this.button(ctx, m.x + 550, m.y + 86, 230, 40, '그냥 떠나기', () => g.resolveReward(null));
      ctx.fillStyle = '#ffe6c0'; ctx.font = `bold 15px ${FONT}`; ctx.fillText('또는 덱에서 카드 한 장 빼기 (덱 압축: 좋은 카드가 더 자주 나온다)', this.W / 2, m.y + 158); ctx.textAlign = 'left';
      const uniq = [...new Set(g.run.deck)]; const cw = 92, chh = 128; const cols = Math.min(8, uniq.length);
      uniq.forEach((id, i) => { const x = m.x + m.w / 2 - (cols * (cw + 8)) / 2 + (i % cols) * (cw + 8), y = m.y + 172 + Math.floor(i / cols) * (chh + 8); this.miniCard(ctx, CARDS[id], x, y, cw, chh, g.run.deck.filter(d => d === id).length); this.buttons.push({ x, y, w: cw, h: chh, fn: () => g.resolveReward({ remove: id }) }); });
      return;
    }
    const m = this.modal(ctx, R.title, 820, R.relics ? 520 : 470);
    ctx.textAlign = 'center'; ctx.font = `14px ${FONT}`; ctx.fillStyle = '#c8b8a0'; ctx.fillText('카드 한 장을 덱에 넣는다 — 건너뛰어 덱을 가볍게 유지하는 것도 전략이다', this.W / 2, m.y + 66);
    const cw = 160, ch = 220; const xs = m.x + m.w / 2 - (R.cards.length * (cw + 20) - 20) / 2;
    this._relicPick = this._relicPick ?? (R.relics ? R.relics[0] : null);
    R.cards.forEach((id, i) => { const x = xs + i * (cw + 20), y = m.y + 86; const hov = this.hit(x, y, cw, ch); this.drawCard(ctx, CARDS[id], x, y - (hov ? 8 : 0), cw, ch, { selected: hov }); this.buttons.push({ x, y, w: cw, h: ch, fn: () => { g.resolveReward({ card: id, relic: this._relicPick }); this._relicPick = null; } }); });
    if (R.relic) { ctx.textAlign = 'center'; ctx.fillStyle = '#ffd86a'; ctx.font = `bold 15px ${FONT}`; ctx.fillText(`함께 얻는 유물: ${RELICS[R.relic].name} — ${RELICS[R.relic].text}  (+금화 40)`, this.W / 2, m.y + 336); }
    if (R.relics) { ctx.textAlign = 'center'; ctx.fillStyle = '#ffd86a'; ctx.font = `bold 15px ${FONT}`; ctx.fillText('유물 하나를 고른다 (먼저 유물을 누르고 카드를 고르세요)', this.W / 2, m.y + 336); R.relics.forEach((r, i) => { const x = m.x + 60 + i * 240, y = m.y + 350; this.button(ctx, x, y, 220, 44, `${this._relicPick === r ? '✔ ' : ''}${RELICS[r].name}`, () => { this._relicPick = r; }, { primary: this._relicPick === r }); ctx.textAlign = 'center'; ctx.font = `12px ${FONT}`; ctx.fillStyle = '#d8ccb8'; ctx.fillText(RELICS[r].text, x + 110, y + 62, 228); }); }
    this.button(ctx, this.W / 2 - 120, m.y + m.h - 60, 240, 40, R.skipGold ? `건너뛰기 (+금화 ${R.skipGold})` : '카드 건너뛰기', () => { g.resolveReward({ relic: this._relicPick }); this._relicPick = null; });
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
    const m = this.modal(ctx, '조작과 규칙 (아무 키나 누르면 닫힘)', 900, 600); ctx.font = `15px ${FONT}`; ctx.fillStyle = '#efe4d4';
    const lines = [
      '이동: 방향키/WASD (누르고 있으면 계속), 대각선은 숫자패드 7·9·1·3 또는 마우스 클릭',
      '마우스 클릭: 그 칸까지 길을 찾아 걷는다 (적이 보이면 멈춤) · 옆 칸 적 클릭 = 맨손 공격',
      'X: 자동 탐험 · R: 쉬며 회복 · Space/Z: 한 턴 기다리기 · E/F: 계단·상자 · Q: 물약',
      '1~8: 카드 고르기 → 노란 칸 클릭 (Enter = 가장 가까운 대상) · 우클릭/Esc 취소',
      'Tab: 덱 보기 · M: 지도 · 마우스 휠 또는 +/-: 확대',
      '',
      '■ 카드는 2턴에 1장: 모든 행동(이동·기다림·맨손·카드)이 한 턴이고, 턴마다 기세가 1 찬다.',
      '   보통 카드는 기세 2 → "한 턴 움직이고, 다음 턴에 카드". 가벼운 카드 1, 무거운 카드 3.',
      '■ 덱은 전투가 시작될 때 섞어서 손패를 뽑는다. 쓴 카드는 버린 더미로, 뽑을 더미가 비면 다시 섞는다.',
      '   적이 안 보이고 몇 턴 지나면 전투가 끝나고 카드를 모두 거둬들인다.',
      '■ 적이 먼저 발견하면 기세 1로 시작. 내가 먼저 덮치면(숫자키) 기세 가득 + 자는 적에게 2배 피해.',
      '■ 붉게 깜빡이는 칸 = 다음 턴에 큰 공격이 떨어지는 곳. 움직여서 피하라.',
      '■ 머리 위 아이콘 = 적의 다음 행동과 피해량. 금색 이름 = 희귀 몹(주변 몹 강화, 큰 보상).',
      '■ 해골은 쓰러지면 뼈 무더기가 되어 4턴 뒤 일어난다 — 부딪쳐 부수거나 신성 피해로 끝내라.',
      '■ 기사형 적은 정면 피해를 70% 막는다 — 옆이나 뒤로 돌아가 쳐라.',
    ];
    lines.forEach((l, i) => ctx.fillText(l, m.x + 30, m.y + 80 + i * 32));
  }
  drawOver(ctx) {
    const g = this.game; const win = g.over.win; const m = this.modal(ctx, win ? '곳간의 셈법을 깨뜨렸다!' : '곳간이 당신을 거두어 갔다', 640, 330);
    ctx.textAlign = 'center'; ctx.font = `16px ${FONT}`; ctx.fillStyle = '#efe4d4';
    ctx.fillText(win ? '마왕을 쓰러뜨리고 살아 나왔다.' : `${g.run.tier}계층 ${g.run.floor}층에서 ${g.over.by}에게 쓰러졌다.`, this.W / 2, m.y + 90);
    ctx.fillText(`처치 ${g.run.kills} · 희귀 몹 ${g.run.rareKills} · 금화 ${g.run.gold} · ${g.run.turns}턴 · 덱 ${g.run.deck.length}장`, this.W / 2, m.y + 124);
    ctx.fillStyle = '#a89a88'; ctx.fillText(`시드 ${g.seed} (같은 시드로 같은 던전을 다시 할 수 있다)`, this.W / 2, m.y + 156); ctx.textAlign = 'left';
    this.button(ctx, this.W / 2 - 110, m.y + 220, 220, 46, '처음으로 (Enter)', () => { this.mode = 'title'; }, { primary: true });
  }

  drawTitle(ctx, dt) {
    const W = this.W, H = this.H; this._tt = (this._tt || 0) + dt;
    const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#120c18'); gr.addColorStop(1, '#2a1a14'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { const x = (i * 197 + this._tt * 12 * (1 + (i % 3))) % W, y = H - ((i * 131 + this._tt * 30 * (1 + (i % 4))) % H); ctx.fillStyle = `rgba(255,${160 + (i % 5) * 15},80,${0.15 + (i % 4) * 0.08})`; ctx.fillRect(x, y, 3, 3); }
    ctx.textAlign = 'center'; ctx.font = `bold 64px ${FONT}`; ctx.fillStyle = '#ffd890'; ctx.strokeStyle = '#3a1a08'; ctx.lineWidth = 6; ctx.strokeText('황금 곳간', W / 2, H * 0.18); ctx.fillText('황금 곳간', W / 2, H * 0.18);
    ctx.font = `18px ${FONT}`; ctx.fillStyle = '#c8b090'; ctx.fillText('가져가는 만큼, 내놓아라 — 테스트 버전', W / 2, H * 0.18 + 40);
    const keys = Object.keys(CLASSES); const cw = 220, ch = 300; const x0 = W / 2 - (keys.length * (cw + 20) - 20) / 2; const y0 = H * 0.3;
    keys.forEach((k, i) => { const C = CLASSES[k]; const x = x0 + i * (cw + 20); const sel = this.titleSel === k; const hov = this.hit(x, y0, cw, ch);
      rr(ctx, x, y0 - (sel ? 10 : 0), cw, ch, 14); ctx.fillStyle = sel ? 'rgba(80,50,30,0.9)' : 'rgba(30,22,34,0.85)'; ctx.fill(); ctx.strokeStyle = sel ? '#ffd890' : hov ? '#c8a060' : 'rgba(255,255,255,0.15)'; ctx.lineWidth = sel ? 3 : 1.5; ctx.stroke();
      const art = creatureFrames(k); ctx.imageSmoothingEnabled = false; const fr = sel ? 'walk' + (Math.floor(this._tt / 0.12) % 4) : 'idle' + (Math.floor(this._tt / 0.55) % 2); ctx.drawImage(art.frames[fr], x + cw / 2 - 80, y0 + 10 - (sel ? 10 : 0), 160, 160);
      ctx.font = `bold 20px ${FONT}`; ctx.fillStyle = '#ffe6c0'; ctx.fillText(`${C.hero} · ${C.name}`, x + cw / 2, y0 + 196 - (sel ? 10 : 0)); ctx.font = `13px ${FONT}`; ctx.fillStyle = '#c8b8a0'; ctx.fillText(`체력 ${C.hp} · 손패 ${C.hand}장 · 덱 ${C.deck.length}장`, x + cw / 2, y0 + 220 - (sel ? 10 : 0));
      wrap(ctx, C.blurb, cw - 24).forEach((l, j) => ctx.fillText(l, x + cw / 2, y0 + 246 + j * 18 - (sel ? 10 : 0)));
      this.buttons.push({ x, y: y0, w: cw, h: ch, fn: () => { if (this.titleSel === k) this.start(k); else this.titleSel = k; } }); });
    this.button(ctx, W / 2 - 130, y0 + ch + 40, 260, 52, `${j(CLASSES[this.titleSel].hero, '으로')} 들어가기 (Enter)`, () => this.start(this.titleSel), { primary: true });
    ctx.textAlign = 'center'; ctx.font = `13px ${FONT}`; ctx.fillStyle = '#8a7a68'; ctx.fillText(`시드 ${this.seedText} · ${CFG.TIER_COUNT}계층 × ${CFG.FLOORS_PER_TIER}층 · 자체 엔진 (유니티 없음)`, W / 2, y0 + ch + 120); ctx.textAlign = 'left';
  }
}

function enemyTip(g, e) {
  const hint = { melee: '붙어서 때린다', ranged: '거리를 두고 던진다 — 모퉁이 뒤로 숨어라', erratic: '빠르고 제멋대로 날아다닌다', splitter: '맞으면 갈라진다 — 한 번에 크게 때려라', ambusher: '풀숲·물속에 숨어 있다가 덮친다', thief: '금화를 훔쳐 달아난다 — 놓치면 사라진다',
    pack: '무리 지어 옆구리를 노린다. 붙어 있는 동료 수만큼 세진다 — 통로로 끌어들여라', charger: '일직선에 서면 돌진한다 — 붉은 줄에서 비켜서라', reviver: '쓰러지면 4턴 뒤 일어난다 — 뼈를 부숴라', phaser: '벽을 통과하고, 때리면 체력을 빨아들인다', webber: '거미줄로 발을 묶는다 (카드는 쓸 수 있다)',
    curser: '덱에 저주 카드를 섞는다. 붙으면 순간 이동', shield_front: '정면 피해 70% 감소 — 옆·뒤를 노려라', smasher: '느리지만 3×3을 내려찍는다 — 붉은 칸에서 벗어나라', mimic: '상자인 척한다' }[e.def.ai] || (e.boss ? '보스: 체력이 줄 때마다 패턴이 바뀐다' : '희귀 몹: 주변 몹을 강화한다 (+1 피해). 방심하면 죽는다');
  const st = { sleep: '자는 중 (기습하면 2배)', wander: '돌아다니는 중', hunt: '나를 쫓는 중', flee: '달아나는 중', bones: '뼈 무더기' }[e.ai.state] || '';
  let it = ''; if (e.intent?.dmg) it = `\n다음 행동: ${e.intent.danger ? '큰 공격! ' : ''}${e.intent.dmg[0]}~${e.intent.dmg[1]} 피해`;
  const s = Object.entries(e.status).filter(([k, v]) => v > 0 && typeof v === 'number').map(([k, v]) => `${{ poison: '독', burn: '화상', root: '속박', stun: '기절', rage: '격분' }[k] || k} ${v}`).join(', ');
  return `${e.def.name}${e.rare ? ' [희귀]' : e.boss ? ' [보스]' : ''}  체력 ${e.hp}/${e.maxHp}\n${st}${s ? ' · ' + s : ''}\n${hint}${it}`;
}
void DIRS8; void Game;
