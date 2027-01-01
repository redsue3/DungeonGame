// 월드 그리기: 타일 → (줄마다) 벽·물체·캐릭터 → 조명(곱하기) → 빛 번짐(더하기) → 효과·숫자
// 규칙(game.js)은 즉시 끝나고, 여기서 이벤트를 받아 시간에 맞춰 보여 준다.
import { CFG } from './config.js';
import { T } from './levelgen.js';
import { TileArt } from './art/tiles.js';
import { PropArt, IconArt } from './art/props.js';
import { creatureFrames } from './art/creatures.js';
import { illustImg, drawIllust, ILLUST_ON } from './art/illust.js';
import { dotHero, drawDotHero, dotMon, drawDotMon, DOT_ON } from './art/dot.js';
import { sdFrame, clipInfo, SD_MONSTERS } from './art/sd.js';
import { sizeOf } from './art/creatures.js';
import { Ground } from './art/ground.js';
// SD 캐릭터는 칸보다 조금 크게 그린다 (픽셀이 더 많이 보이게)
const SD_SCALE = 1.25;
const GROUND_ON = !ILLUST_ON && !DOT_ON && (typeof location === 'undefined' || new URLSearchParams(location.search).get('ground') !== '0');
import { CARDS } from './data/cards.js';
import { palette } from './art/palettes.js';
import { hash2 } from '../engine/rng.js';

const S = CFG.TILE;
const ease = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
// 주인공 모션 우선순위: 더 중요한 동작이 재생 중이면 덜 중요한 동작은 끼어들지 않는다
const PRIO = { death: 10, hurt_heavy: 8, hurt_mid: 6, drink: 6, pray: 6, atk1: 5, atk2: 5, atk_heavy: 5, atk_aoe: 5, atk_throw: 5, atk_special: 5, defend: 5, power: 5, heal: 4, hurt_light: 4, block_hit: 4, dash: 4, blink_in: 4, open: 4, levelup: 4 };
// 카드에 맞는 주인공 동작
function cardClip(card, cls, alt) {
  const f = card.fx || {};
  if (card.type === 'curse') return 'sad';
  if (card.type === 'power') return 'power';
  if (f.heal && !f.dmg) return 'heal';
  if (f.dash || f.blink) return f.dmg != null ? 'atk_special' : 'dash';
  if (card.type === 'def' || (f.block && f.dmg == null && !f.aoe)) return 'defend';
  if (f.mark || f.freeze || f.sanctify || f.trap || f.lure || f.mom) return 'atk_special';
  if (card.target === 'self' && (f.aoe || f.dmg != null)) return 'atk_aoe';
  if (f.dmg != null && f.dmg >= 12) return 'atk_heavy';
  if ((card.range || 1) > 1) return cls === 'mage' ? (f.burn ? 'atk2' : 'atk1') : 'atk_throw';
  if (f.dmg != null || f.blockDmg) return alt ? 'atk2' : 'atk1';
  return 'power';
}

export class WorldView {
  constructor(game) {
    this.g = game; this.ground = new Ground(); this.vis = new Map(); this.fx = []; this.nums = []; this.shake = 0; this.time = 0;
    this.cam = { x: 0, y: 0, init: false }; this.zoom = 1;
    this.light = document.createElement('canvas'); this.lctx = this.light.getContext('2d');
    this.flash = new Map(); this.alerts = [];
  }
  resetFloor() { this.vis.clear(); this.fx = []; this.nums = []; this.cam.init = false; }
  V(ent) {
    let v = this.vis.get(ent.id);
    if (!v) { v = { x: ent.x * S, y: ent.y * S, q: [], lunge: null, hurt: 0, phase: hash2(ent.id, 7) * 6, dead: 0, alpha: 1, walkT: 0, facing: ent.facing || 1 }; this.vis.set(ent.id, v); }
    return v;
  }
  // 키를 누르고 있으면 걸음이 거의 끝날 때 다음 걸음을 받아, 멈췄다 가는 느낌 없이 이어 걷는다
  busy() { const v = this.vis.get(this.g.player.id); if (!v) return false; const s = v.q[0]; const walking = v.q.length > 1 || (s && (s.t || 0) < s.dur * 0.8); return walking || !!v.lunge || this.fx.some(f => f.block && f.t < f.dur); }
  pose(ent, name) {
    if (!ent || ent.kind !== 'player') return; const v = this.V(ent); const cur = v.clip && v.clip.t < v.clip.dur ? v.clip : null;
    if (cur && cur.name === 'death') return; if (cur && (PRIO[cur.name] || 3) > (PRIO[name] || 3) && cur.t < cur.dur * 0.7) return;
    v.clip = { name, t: 0, dur: clipInfo(name, this.g.run.cls).dur }; v.idle = 0;
  }

  // 규칙 쪽 이벤트를 애니메이션으로
  consume(events, sfx) {
    const byEnt = new Map();
    for (const ev of events) {
      const isPlayer = ev.ent && ev.ent.kind === 'player';
      const delay = isPlayer ? 0 : 0.06;
      switch (ev.type) {
        case 'move': { const v = this.V(ev.ent); if (isPlayer) { v.q.push({ x: ev.tx * S, y: ev.ty * S, dur: ev.dash ? 0.1 : ev.knock ? 0.1 : 0.19, delay: 0, hop: false, linear: !ev.dash && !ev.knock }); if (ev.dash) this.pose(ev.ent, 'dash'); if (ev.knock) this.pose(ev.ent, 'hurt_mid'); } else v.q.push({ x: ev.tx * S, y: ev.ty * S, dur: ev.dash ? 0.06 : ev.knock ? 0.08 : 0.11, delay, hop: !ev.knock && !ev.dash }); if (ev.tx !== ev.fx) v.facing = Math.sign(ev.tx - ev.fx); if (isPlayer) sfx?.('step'); break; }
        case 'blink': { const v = this.V(ev.ent); v.q = []; this.pose(ev.ent, 'blink_in'); this.puff(ev.fx, ev.fy, [180, 140, 255], 14); v.x = ev.tx * S; v.y = ev.ty * S; this.puff(ev.tx, ev.ty, [180, 140, 255], 14); sfx?.('blink'); break; }
        case 'attack': { const v = this.V(ev.ent); if (isPlayer && !byEnt.get('card')) this.pose(ev.ent, 'kick'); v.lunge = { dx: Math.sign(ev.tx - ev.ent.x), dy: Math.sign(ev.ty - ev.ent.y), t: -(v.q.length * 0.1) - delay, dur: 0.28 }; if (ev.tx !== ev.ent.x) v.facing = Math.sign(ev.tx - ev.ent.x); sfx?.(isPlayer ? 'swing' : 'enemyHit'); break; }
        case 'dmg': { if (ev.n > 0 || ev.blocked > 0) { this.num(ev.x, ev.y, ev.n > 0 ? `-${ev.n}` : `막음 ${ev.blocked}`, ev.kind === 'poison' ? '#7be05a' : ev.kind === 'burn' ? '#ff9a3c' : ev.ent?.kind === 'player' ? '#ff5a5a' : (ev.crit ? '#ffe066' : '#ffffff'), ev.crit ? 1.5 : 1); }
          if (ev.ent) { const v = this.V(ev.ent); v.hurt = 0.3; v.hurtN = ev.n; v.hurtBig = ev.n >= ev.ent.maxHp * 0.12 || ev.crit; v.hurtLight = ev.n <= ev.ent.maxHp * 0.06; if (v.hurtBig) v.hurt = 0.45; v.hurtDir = Math.sign(ev.ent.x - this.g.player.x) || -(ev.ent.facing || 1); }
          if (ev.ent?.kind === 'player') { const mh = ev.ent.maxHp; this.pose(ev.ent, ev.kind === 'poison' ? 'poisoned' : ev.kind === 'burn' ? 'burning' : ev.n <= 0 ? (ev.blocked > 0 ? 'block_hit' : 'hurt_light') : ev.n >= mh * 0.15 ? 'hurt_heavy' : (ev.blocked > 0 || ev.n >= mh * 0.06) ? 'hurt_mid' : 'hurt_light'); } if (ev.n > 0 && !ev.kind) this.sparks(ev.x, ev.y, ev.ent?.kind === 'player' ? [255, 60, 60] : [255, 230, 200], 8);
          if (ev.ent?.kind === 'player' && ev.n > 0) { this.shake = Math.max(this.shake, Math.min(10, 2 + ev.n * 0.5)); sfx?.('hurt'); } else if (ev.n > 0) sfx?.('hit'); break; }
        case 'heal': if (ev.x === this.g.player.x && ev.y === this.g.player.y) this.pose(this.g.player, 'heal'); this.num(ev.x, ev.y, `+${ev.n}`, '#7dff9a'); this.puff(ev.x, ev.y, [120, 255, 160], 10); sfx?.('heal'); break;
        case 'block': this.num(ev.x, ev.y, `방어 +${ev.n}`, '#8ec8ff', 0.9); sfx?.('block'); break;
        case 'status': { if (ev.x === this.g.player.x && ev.y === this.g.player.y && this.g.player.alive) { const c = { root: 'rooted', stun: 'stunned', weak: 'weak', vuln: 'weak' }[ev.k]; if (c) this.pose(this.g.player, c); } const nm = { poison: '독', burn: '화상', root: '속박', stun: '기절', mark: '표식', frozen: '빙결', str: '힘 +', weak: '약화', vuln: '취약' }[ev.k]; if (nm) this.num(ev.x, ev.y, `${nm}${ev.k === 'str' ? '' : ' '}${ev.n}`, ev.k === 'frozen' ? '#9ad8ff' : ev.k === 'mark' ? '#ff7a7a' : '#d0a0ff', 0.85); break; }
        case 'trap': this.num(ev.x, ev.y, '덫', '#e8c070', 0.8); break;
        case 'death': { const v = this.V(ev.ent); if (ev.ent.kind === 'player') { this.pose(ev.ent, 'death'); } v.dead = 0.001; this.sparks(ev.ent.x, ev.ent.y, [200, 60, 60], 18); if (ev.ent.rare || ev.ent.boss) { this.shake = 12; this.puff(ev.ent.x, ev.ent.y, [255, 220, 120], 40); } sfx?.('die'); break; }
        case 'vanish': { const v = this.V(ev.ent); v.dead = 0.001; this.puff(ev.ent.x, ev.ent.y, [120, 120, 140], 16); break; }
        case 'proj': this.fx.push({ kind: 'proj', fx: ev.fx, fy: ev.fy, tx: ev.tx, ty: ev.ty, sub: ev.kind, t: 0, dur: 0.18 + Math.hypot(ev.tx - ev.fx, ev.ty - ev.fy) * 0.03, block: ev.fx === this.g.player.x && ev.fy === this.g.player.y }); sfx?.(ev.kind === 'fire' ? 'fire' : 'throw'); break;
        case 'beam': this.fx.push({ kind: 'beam', fx: ev.fx, fy: ev.fy, cells: ev.cells, t: 0, dur: 0.35 }); this.shake = Math.max(this.shake, 5); sfx?.('zap'); break;
        case 'area': this.fx.push({ kind: 'area', x: ev.x, y: ev.y, r: ev.r, cells: ev.cells, sub: ev.kind, t: 0, dur: 0.4 }); if (ev.kind === 'smash' || ev.kind === 'fire') this.shake = Math.max(this.shake, 6); sfx?.(ev.kind === 'fire' ? 'fire' : 'boom'); break;
        case 'shake': this.shake = Math.max(this.shake, ev.big ? 10 : 5); break;
        case 'alert': this.alerts.push({ ent: ev.ent, t: 0 }); sfx?.('alert'); break;
        case 'summon': this.puff(ev.x, ev.y, [140, 255, 160], 16); break;
        case 'revive': case 'bones': this.puff(ev.ent.x, ev.ent.y, [220, 220, 200], 14); break;
        case 'roar': this.shake = 8; this.fx.push({ kind: 'ring', x: ev.ent.x, y: ev.ent.y, t: 0, dur: 0.6, color: [255, 80, 60] }); sfx?.('roar'); break;
        case 'windup': sfx?.('warn'); break;
        case 'pickup': this.pose(this.g.player, 'pickup'); this.puff(ev.x, ev.y, ev.kind === 'gold' ? [255, 220, 80] : [255, 90, 120], 10); sfx?.(ev.kind === 'gold' ? 'coin' : 'pickup'); break;
        case 'card': { const card = CARDS[ev.id]; const pl = this.g.player; if (card) { const v = this.V(pl); v.alt = !v.alt; if (ev.tx != null && ev.tx !== pl.x) v.facing = Math.sign(ev.tx - pl.x); this.pose(pl, cardClip(card, this.g.run.cls, v.alt)); byEnt.set('card', true); } sfx?.('card'); break; }
        case 'reshuffle': this.pose(this.g.player, 'shuffle'); sfx?.('shuffle'); break;
        case 'pose': this.pose(this.g.player, ev.clip); break;
        case 'combat': if (this.g.player.alive) this.pose(this.g.player, ev.on ? 'surprised' : 'victory'); sfx?.(ev.on ? 'combat' : 'calm'); break;
        case 'xp': this.num(ev.x, ev.y, `경험치 +${ev.n}`, '#b89aff', 0.8); break;
        case 'levelup': this.num(ev.x, ev.y, '레벨 업!', '#d0b8ff', 1.6); this.fx.push({ kind: 'ring', x: ev.x, y: ev.y, color: [190, 160, 255], t: 0, dur: 0.7 }); sfx?.('stairs'); break;
        case 'chest': this.pose(this.g.player, 'open'); this.puff(ev.x, ev.y, [255, 220, 120], 24); sfx?.('chest'); break;
        case 'floor': this.resetFloor(); this.pose(this.g.player, 'stairs_up'); break;
      }
      void byEnt;
    }
  }
  num(x, y, text, color, scale = 1) { if (!text) return; const n = this.nums.filter(k => k.tx === x && k.ty === y && k.t < 0.3).length; this.nums.push({ x: x * S + S / 2, y: y * S - 10 - n * 18, tx: x, ty: y, text, color, t: 0, scale }); }
  sparks(x, y, c, n) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 140; this.fx.push({ kind: 'p', x: x * S + S / 2, y: y * S + S / 2 - 16, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, g: 420, c, t: 0, dur: 0.35 + Math.random() * 0.3, size: Math.random() < 0.3 ? 4 : 2 }); } }
  puff(x, y, c, n) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = 20 + Math.random() * 60; this.fx.push({ kind: 'p', x: x * S + S / 2 + Math.cos(a) * 10, y: y * S + S / 2 - 10 + Math.sin(a) * 10, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, g: -30, c, t: 0, dur: 0.5 + Math.random() * 0.4, size: Math.random() < 0.4 ? 4 : 2 }); } }

  update(dt) {
    this.time += dt;
    for (const [id, v] of this.vis) {
      if (v.q.length) {
        // 밀린 이동이 많으면 따라잡기(키를 꾹 누르거나 자동 탐색 중에 그림이 늦게 따라오는 것 방지)
        if (v.q.length > 6) { const last = v.q.slice(-3); const f = v.q[v.q.length - 4]; v.x = f.x; v.y = f.y; v.q = last; for (const w of v.q) { w.delay = 0; } }
        const ql = v.q.length; const cdt = ql > 2 ? dt * Math.min(6, ql / 1.5) : dt;
        const s = v.q[0]; if (s.delay > 0) { s.delay -= cdt; } else {
          s.t = (s.t || 0) + cdt; if (s.sx == null) { s.sx = v.x; s.sy = v.y; }
          const k = Math.min(1, s.t / s.dur); const e2 = s.linear ? k : ease(k); v.x = s.sx + (s.x - s.sx) * e2; v.y = s.sy + (s.y - s.sy) * e2; v.hop = s.hop ? Math.sin(k * Math.PI) : 0; v.walkT += cdt;
          if (k >= 1) { v.q.shift(); v.hop = 0; }
        }
      }
      else { const en = id === this.g.player.id ? this.g.player : this.g.enemies.find(o => o.id === id); if (en && en.alive && Math.hypot(v.x - en.x * S, v.y - en.y * S) > S * 1.5) { v.x = en.x * S; v.y = en.y * S; } }
      if (v.lunge) { v.lunge.t += dt; if (v.lunge.t >= v.lunge.dur) v.lunge = null; }
      if (v.clip) v.clip.t += dt; v.idle = (v.idle || 0) + dt; if (v.q.length) { v.idle = 0; v.walkGrace = 0.12; } else if (v.walkGrace > 0) v.walkGrace -= dt;
      if (v.hurt > 0) v.hurt -= dt;
      if (v.dead > 0) { v.dead += dt; }
      void id;
    }
    for (const f of this.fx) { f.t += dt; if (f.kind === 'p') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += f.g * dt; f.vx *= 0.96; } }
    this.fx = this.fx.filter(f => f.t < f.dur);
    for (const n of this.nums) { n.t += dt; n.y -= dt * 40; }
    this.nums = this.nums.filter(n => n.t < 1.1);
    for (const a of this.alerts) a.t += dt; this.alerts = this.alerts.filter(a => a.t < 0.9);
    this.shake = Math.max(0, this.shake - dt * 30);
    // 카메라
    const pv = this.V(this.g.player); const tx = pv.x + S / 2, ty = pv.y + S / 2 + 70 / (this.zoom || 1); // 아래 손패에 가리지 않게 화면 위쪽에 둔다
    if (!this.cam.init) { this.cam.x = tx; this.cam.y = ty; this.cam.init = true; }
    if (!isFinite(this.cam.x) || !isFinite(this.cam.y)) { this.cam.x = tx; this.cam.y = ty; }
    const k = 1 - Math.pow(0.0008, dt); this.cam.x += (tx - this.cam.x) * k; this.cam.y += (ty - this.cam.y) * k;
  }

  // 화면 좌표 → 타일
  screenToTile(sx, sy, W, H) { const z = this.zoom; const wx = (sx - W / 2) / z + this.cam.x, wy = (sy - H / 2) / z + this.cam.y; return [Math.floor(wx / S), Math.floor(wy / S)]; }
  tileToScreen(x, y, W, H) { const z = this.zoom; return [(x * S - this.cam.x) * z + W / 2, (y * S - this.cam.y) * z + H / 2]; }

  draw(ctx, W, H, ui) {
    const g = this.g, L = g.level, pal = g.pal, P = palette(pal); const z = this.zoom;
    ctx.fillStyle = `rgb(${P.fog.join(',')})`; ctx.fillStyle = '#050407'; ctx.fillRect(0, 0, W, H);
    ctx.save();
    const shx = (Math.random() - 0.5) * this.shake, shy = (Math.random() - 0.5) * this.shake;
    ctx.translate(Math.round(W / 2 + shx), Math.round(H / 2 + shy)); ctx.scale(z, z); ctx.translate(-Math.round(this.cam.x), -Math.round(this.cam.y));
    ctx.imageSmoothingEnabled = false;
    const x0 = Math.max(0, Math.floor((this.cam.x - W / 2 / z) / S) - 1), x1 = Math.min(L.W - 1, Math.ceil((this.cam.x + W / 2 / z) / S) + 1);
    const y0 = Math.max(0, Math.floor((this.cam.y - H / 2 / z) / S) - 1), y1 = Math.min(L.H - 1, Math.ceil((this.cam.y + H / 2 / z) / S) + 2);
    const I = (x, y) => y * L.W + x; const seen = (x, y) => g.seen[I(x, y)];
    const isWall = (x, y) => { const t = g.tile(x, y); return t === T.WALL || t === T.VOID || t === T.DOOR || t === T.ARCH; };
    const wf = Math.floor(this.time * 3) % 4;
    // 1) 바닥
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (!seen(x, y)) continue; const t = L.tiles[I(x, y)]; const px = x * S, py = y * S;
      switch (t) {
        case T.FLOOR: case T.PILLAR: ctx.drawImage(TileArt.floor(pal, x, y), px, py, S + 0.75, S + 0.75); if (L.deco[I(x, y)]) ctx.drawImage(PropArt.deco(pal, L.deco[I(x, y)]), px, py); break;
        case T.WATER: { let m = 0; if (g.tile(x, y - 1) !== T.WATER) m |= 1; if (g.tile(x + 1, y) !== T.WATER) m |= 2; if (g.tile(x, y + 1) !== T.WATER) m |= 4; if (g.tile(x - 1, y) !== T.WATER) m |= 8; ctx.drawImage(TileArt.water(pal, wf, m), px, py); break; }
        case T.GRASS: ctx.drawImage((GROUND_ON || ILLUST_ON || DOT_ON) ? TileArt.floor(pal, x, y) : TileArt.grass(pal, x, y, !!g.trampled[I(x, y)]), px, py, S + 0.75, S + 0.75); break;
        case T.CARPET: ctx.drawImage(TileArt.carpet(pal, x, y), px, py); break;
        case T.ENTRANCE: ctx.drawImage(TileArt.stairs(pal, false), px, py, S, S); break;
        case T.EXIT: ctx.drawImage(TileArt.stairs(pal, true), px, py, S, S); break;
      }
      if (g.webs[I(x, y)]) ctx.drawImage(PropArt.web(), px, py);
      // 벽 바로 아래 바닥은 그늘
      if (!isWall(x, y) && isWall(x, y - 1)) { const gr = ctx.createLinearGradient(0, py, 0, py + 18); gr.addColorStop(0, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(px, py, S, 18); }
    }
    // 1-2) 맵 전체 좌표 노이즈로 이끼·얼룩·금·그늘·수풀 덧칠
    if (GROUND_ON) this.ground.draw(ctx, g, P, x0, y0, x1, y1, seen);
    // 2) 바닥 위 표시: 예고 공격, 사거리, 경로
    this.drawOverlays(ctx, ui);
    // 3) 줄마다 벽 → 물건 → 캐릭터
    const ents = [g.player, ...g.enemies].filter(e => { const v = this.vis.get(e.id); return (e.alive || (v && v.dead > 0 && v.dead < (SD_MONSTERS.has(e.type) ? 1.25 : 0.5))) && (e === g.player || g.isVisible(e.x, e.y) || (v && v.dead > 0)); });
    const byRow = new Map(); for (const e of ents) { const v = this.V(e); const row = Math.round(v.y / S); if (!byRow.has(row)) byRow.set(row, []); byRow.get(row).push(e); }
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (!seen(x, y)) continue; const t = L.tiles[I(x, y)]; const px = x * S, py = y * S;
        if (t === T.WALL) {
          const below = g.tile(x, y + 1);
          if (below !== T.WALL && below !== T.VOID && seen(x, y + 1)) ctx.drawImage(TileArt.wallFace(pal, x, y), px, py, S, S);
          else { let m = 0; const fl = (xx, yy) => { const tt = g.tile(xx, yy); return tt !== T.WALL && tt !== T.VOID; }; if (fl(x, y - 1)) m |= 1; if (fl(x + 1, y)) m |= 2; if (fl(x, y + 1)) m |= 4; if (fl(x - 1, y)) m |= 8; ctx.drawImage(TileArt.wallTop(pal, m, x, y), px, py, S, S); }
        } else if (t === T.DOOR || t === T.ARCH) {
          const open = t === T.ARCH || !!g.entAt(x, y); ctx.drawImage(TileArt.floor(pal, x, y), px, py, S, S); ctx.drawImage(TileArt.door(pal, open, t === T.ARCH), px, py, S, S);
        } else if (t === T.PILLAR) ctx.drawImage(TileArt.pillar(pal), px, py + S - 88);
      }
      // 횃불
      for (const [tx, ty] of g.torches) if (ty === y && tx >= x0 && tx <= x1 && seen(tx, ty)) ctx.drawImage(PropArt.torch(Math.floor(this.time * 8 + tx) % 4), tx * S, ty * S + 4, S, S);
      // 아이템
      for (const it of g.items) if (it.y === y && seen(it.x, it.y)) {
        const px = it.x * S, py = it.y * S; const bob = -6 + Math.sin(this.time * 3 + it.x) * 4;
        if (it.kind === 'gold' || it.kind === 'potion') { // 아이템: 바닥에서 떠 있고 그림자가 진다
          ctx.fillStyle = `rgba(0,0,0,${0.32 + bob * 0.01})`; ctx.beginPath(); ctx.ellipse(px + S / 2, py + S - 12, 14 + bob * 0.6, 5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.drawImage(it.kind === 'gold' ? PropArt.gold() : PropArt.potion(), px, py + bob); }
        else if (it.kind === 'chest') ctx.drawImage(PropArt.chest(!!it.opened), px, py);
        else if (it.kind === 'shrine') ctx.drawImage(PropArt.shrine(), px, py + S - 80);
        else if (it.kind === 'shop') ctx.drawImage(PropArt.shop(), px, py + S - 80);
      }
      for (const e of byRow.get(y) || []) this.drawEnt(ctx, e);
    }
    // 4) 조명
    this.drawLight(ctx, P, x0, y0, x1, y1);
    this.drawItemMarks(ctx, S);
    // 5) 효과
    this.drawFx(ctx);
    ctx.restore();
    // 머리 위 정보는 조명 위에 (화면 좌표)
    this.drawHeads(ctx, W, H, ui);
  }

  drawOverlays(ctx, ui) {
    const g = this.g; const pulse = 0.5 + Math.sin(this.time * 8) * 0.25; const W0 = g.level.W;
    // 성역: 금빛 바닥, 남은 턴이 적을수록 옅다
    if (g.holy) for (let i = 0; i < g.holy.length; i++) { const t = g.holy[i]; if (!t || !g.seen[i]) continue; const x = i % W0, y = (i / W0) | 0; const a = Math.min(1, t / 3);
      ctx.fillStyle = `rgba(255,224,120,${0.16 + 0.12 * a + pulse * 0.06})`; ctx.fillRect(x * S + 1, y * S + 1, S - 2, S - 2); ctx.strokeStyle = `rgba(255,240,180,${0.35 + 0.3 * a})`; ctx.lineWidth = 1.5; ctx.strokeRect(x * S + 4, y * S + 4, S - 8, S - 8);
      const sp = ((this.time * 1.7 + i * 0.37) % 1); ctx.fillStyle = `rgba(255,250,210,${(1 - sp) * 0.8})`; ctx.fillRect(x * S + 10 + (i * 13) % (S - 20), y * S + S - 10 - sp * (S - 16), 3, 3); }
    // 덫: 내가 놓은 것이라 늘 보인다
    if (g.traps) for (const [i, t] of g.traps) { const x = i % W0, y = (i / W0) | 0; const cx = x * S + S / 2, cy = y * S + S / 2;
      ctx.fillStyle = 'rgba(40,30,20,0.75)'; ctx.beginPath(); ctx.ellipse(cx, cy + 4, S * 0.3, S * 0.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = t.poison ? '#8ae06a' : '#d8c0a0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy + 4, S * 0.3, S * 0.2, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = t.poison ? '#a8f080' : '#e8e0d0'; for (let k = 0; k < 5; k++) { const ax = cx - S * 0.2 + k * S * 0.1; ctx.beginPath(); ctx.moveTo(ax - 3, cy + 6); ctx.lineTo(ax, cy - 4 - (k % 2) * 3); ctx.lineTo(ax + 3, cy + 6); ctx.fill(); }
      if (t.aoe) { ctx.strokeStyle = `rgba(140,230,100,${0.25 + pulse * 0.2})`; ctx.setLineDash([4, 4]); ctx.strokeRect((x - t.aoe) * S + 2, (y - t.aoe) * S + 2, S * (2 * t.aoe + 1) - 4, S * (2 * t.aoe + 1) - 4); ctx.setLineDash([]); } }
    // 얼어 있는 적: 푸른 얼음 칸
    for (const e of g.enemies) if (e.alive && e.status.frozen > 0 && g.isVisible(e.x, e.y)) { ctx.fillStyle = `rgba(150,210,255,${0.3 + pulse * 0.1})`; ctx.fillRect(e.x * S + 2, e.y * S + 2, S - 4, S - 4); ctx.strokeStyle = 'rgba(220,245,255,0.9)'; ctx.lineWidth = 2; ctx.strokeRect(e.x * S + 3, e.y * S + 3, S - 6, S - 6); }
    for (const e of g.enemies) if (e.alive && e.ai.windup && (g.isVisible(e.x, e.y) || e.boss)) for (const [x, y] of e.ai.windup.cells) {
      if (!g.seen[y * g.level.W + x]) continue; ctx.fillStyle = `rgba(255,40,40,${0.28 + pulse * 0.3})`; ctx.fillRect(x * S + 2, y * S + 2, S - 4, S - 4);
      ctx.strokeStyle = `rgba(255,120,100,${0.6 + pulse * 0.3})`; ctx.lineWidth = 2; ctx.strokeRect(x * S + 3, y * S + 3, S - 6, S - 6);
    }
    if (ui?.targeting) { const { cells, valid } = ui.targeting; for (const [x, y] of cells) { ctx.fillStyle = valid.has(`${x},${y}`) ? 'rgba(255,220,90,0.32)' : 'rgba(120,180,255,0.16)'; ctx.fillRect(x * S + 1, y * S + 1, S - 2, S - 2); } if (ui.targeting.hoverCells) for (const [x, y] of ui.targeting.hoverCells) { ctx.fillStyle = 'rgba(255,120,60,0.35)'; ctx.fillRect(x * S + 1, y * S + 1, S - 2, S - 2); } }
    if (ui?.pathPreview) { ctx.fillStyle = 'rgba(255,240,200,0.55)'; ui.pathPreview.forEach(([x, y], i) => { const r = i === ui.pathPreview.length - 1 ? 6 : 3; ctx.fillRect(x * S + S / 2 - r / 2, y * S + S / 2 - r / 2, r, r); }); }
    if (ui?.hoverTile) { const [x, y] = ui.hoverTile; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(x * S + 1, y * S + 1, S - 2, S - 2); }
  }

  drawEnt(ctx, e) {
    const v = this.V(e); const g = this.g;
    if (e.kind === 'enemy' && e.ai.state === 'disguised') { ctx.drawImage(PropArt.chest(false), v.x, v.y); return; }
    if (e.kind === 'enemy' && e.ai.hidden && e.ai.state !== 'hunt') return;
    if (e.kind === 'player') return this.drawHero(ctx, e, v);
    if (SD_MONSTERS.has(e.type) && e.ai?.state !== 'bones') return this.drawMon(ctx, e, v);
    const dm = dotMon(e.type);
    if (dm) { const size = creatureFrames(e.type).size; const fx = (v.facing || e.facing || 1) < 0 ? -1 : 1; const H0 = v.hurtBig ? 0.45 : 0.3;
      let name = 'idle', u = 0, t = this.time + v.phase;
      if (v.dead > 0) { name = 'death'; u = Math.min(1, v.dead * 2.2); }
      else if (v.hurt > 0) { name = v.hurtBig ? 'hurt_heavy' : v.hurtLight ? 'hurt_light' : 'hurt_mid'; u = (H0 - v.hurt) / H0; }
      else if (v.lunge && v.lunge.t > 0) { name = 'atk1'; u = v.lunge.t / v.lunge.dur; }
      else if (v.q.length || (v.hop && v.hop > 0)) { name = 'walk'; t = v.walkT * 1.35; }
      const fly = e.def?.flying ? (Math.floor(this.time * 3 + v.phase) % 2) * 2 - 8 : 0; const bx0 = v.x + S / 2, by0 = v.y + S - 2;
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(bx0, by0 - 3, size * 0.22, size * 0.06, 0, 0, Math.PI * 2); ctx.fill();
      drawDotMon(ctx, dm, bx0, by0 + fly, { name, u, t, dir: name.startsWith('hurt') ? -(v.hurtDir || fx) : fx, flip: fx < 0 }); return; }
    const ill = illustImg(e.type);
    if (ill) { const size = creatureFrames(e.type).size; const fx = (v.facing || e.facing || 1) < 0 ? -1 : 1; const H0 = v.hurtBig ? 0.45 : 0.3;
      let name = 'idle', u = 0, t = this.time + v.phase;
      if (v.dead > 0) { name = 'death'; u = Math.min(1, v.dead * 2.2); }
      else if (v.hurt > 0) { name = v.hurtBig ? 'hurt_heavy' : v.hurtLight ? 'hurt_light' : 'hurt_mid'; u = (H0 - v.hurt) / H0; }
      else if (v.lunge && v.lunge.t > 0) { name = 'atk1'; u = v.lunge.t / v.lunge.dur; }
      else if (v.q.length || (v.hop && v.hop > 0)) { name = 'walk'; t = v.walkT * 1.35; }
      const bx0 = v.x + S / 2, by0 = v.y + S - 2 + (e.def?.flying ? Math.sin(this.time * 4 + v.phase) * 4 - 8 : 0);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(bx0, v.y + S - 5, size * 0.24, size * 0.07, 0, 0, Math.PI * 2); ctx.fill();
      drawIllust(ctx, e.type, ill, bx0, by0 - 2, size, { name, u, t, dir: name.startsWith('hurt') ? -(v.hurtDir || fx) : fx, flip: fx < 0 }); return; }
    const art = creatureFrames(e.type); const size = art.size;
    let frame = 'idle' + (Math.floor((this.time + v.phase) / 0.4) % 4); // 적은 장수로 끊어지게
    if (v.q.length || (v.hop && v.hop > 0)) frame = 'walk' + (Math.floor(v.walkT / 0.085) % 4) * 2;
    if (v.lunge && v.lunge.t > 0) frame = 'atk' + Math.min(3, Math.floor(v.lunge.t / v.lunge.dur * 4));
    if (v.hurt > 0.04) frame = v.hurt > 0.14 ? 'hurt0' : 'hurt1';
    // 공격: 뒤로 움찔(예비 동작) → 늘어나며 덮침 → 돌아옴 / 피격: 약하면 움찔, 보통이면 밀림, 크게 맞으면 젖혀지며 번쩍
    let ox = 0, oy = 0, rot = 0, scx = 1, scy = 1, flash = 0;
    if (v.lunge && v.lunge.t > 0) { const u = Math.min(1, v.lunge.t / v.lunge.dur); let k;
      if (u < 0.35) { const w = u / 0.35; k = -0.3 * Math.sin(w * Math.PI / 2); scx = 1 + 0.12 * w; scy = 1 - 0.1 * w; }
      else if (u < 0.6) { const w = (u - 0.35) / 0.25; k = -0.3 + 1.3 * Math.sin(w * Math.PI / 2); scx = 1.12 - 0.24 * w; scy = 0.9 + 0.22 * w; }
      else { const w = (u - 0.6) / 0.4; k = 1 - w; scx = 0.88 + 0.12 * w; scy = 1.12 - 0.12 * w; }
      ox = v.lunge.dx * k * 16; oy = v.lunge.dy * k * 12; rot = v.lunge.dx * Math.max(0, k) * 0.12; }
    if (v.hurt > 0 && e.alive) { const H0 = v.hurtBig ? 0.45 : 0.3; const pr = Math.max(0, Math.min(1, 1 - v.hurt / H0)); const kd = v.hurtDir || 1; const bump = Math.sin(pr * Math.PI);
      if (v.hurtLight) { ox += Math.sin(v.hurt * 90) * 2; flash = (1 - pr) * 0.45; }
      else if (!v.hurtBig) { ox += kd * bump * 5 + Math.sin(v.hurt * 80) * 1.5; scx *= 1 + bump * 0.08; scy *= 1 - bump * 0.08; flash = (1 - pr) * 0.7; }
      else { ox += kd * bump * 10; oy -= bump * 4; rot += kd * bump * 0.3; scx *= 1 - bump * 0.1; scy *= 1 + bump * 0.1; flash = (1 - pr) * 1; } }
    if (e.kind === 'enemy' && e.ai?.windup) { ox += Math.sin(this.time * 60) * 1.2; }
    const hop = (v.hop || 0) * 9; const fly = e.def?.flying ? Math.sin(this.time * 4 + v.phase) * 4 - 8 : 0;
    const bx = v.x + S / 2 + ox, by = v.y + S - 2 + oy;
    // 그림자
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(bx, by - 3, size * 0.24, size * 0.07, 0, 0, Math.PI * 2); ctx.fill();
    // 희귀·보스 오라
    if (e.rare || e.boss) { const r = size * 0.42 + Math.sin(this.time * 5) * 3; const gr = ctx.createRadialGradient(bx, by - size * 0.4, r * 0.2, bx, by - size * 0.4, r); gr.addColorStop(0, e.boss ? 'rgba(255,60,60,0.25)' : 'rgba(255,210,80,0.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(bx - r, by - size * 0.4 - r, r * 2, r * 2); }
    ctx.save();
    if (v.dead > 0) ctx.globalAlpha = Math.max(0, 1 - v.dead * 2.2);
    if (e.ai?.state === 'bones') { ctx.drawImage(PropArt.bones(), v.x, v.y); ctx.restore(); return; }
    const sy = by - size - hop + fly + 6;
    // 2배 해상도 그림: 화면에서 1:1보다 작게 그려질 때만 부드럽게 줄인다
    const sc = ctx.getTransform().a; ctx.imageSmoothingEnabled = sc < (art.res || 1) * 0.99; ctx.imageSmoothingQuality = 'high';
    const flip = (v.facing || e.facing || 1) < 0 ? -1 : 1; const fy = by;
    ctx.translate(bx, fy); ctx.rotate(rot); ctx.scale(scx * flip, scy); ctx.translate(-bx, -fy);
    if (flash > 0.02) ctx.filter = `brightness(${1 + flash * 1.6}) saturate(${1 - flash * 0.5})`;
    ctx.drawImage(art.frames[frame], bx - size / 2, sy, size, size); ctx.filter = 'none';
    ctx.imageSmoothingEnabled = false;
    ctx.restore();
    if (e.block > 0 && e.alive) { const pul = 0.5 + Math.sin(this.time * 4) * 0.12; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createRadialGradient(bx, by - size * 0.4, size * 0.15, bx, by - size * 0.4, size * 0.44); gr.addColorStop(0, 'rgba(90,160,255,0)'); gr.addColorStop(0.8, `rgba(110,180,255,${0.18 * pul})`); gr.addColorStop(1, `rgba(170,220,255,${0.5 * pul})`); ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(bx, by - size * 0.4, size * 0.34, size * 0.46, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    void g;
  }

  // 사람 모양 적: 주인공과 같은 SD 모션(공격·피격 3단계·쓰러짐)을 쓴다
  drawMon(ctx, e, v) {
    const size = sizeOf(e.type); let name = 'idle', t = this.time + v.phase; let ox = 0, oy = 0;
    const ranged = (e.def?.range || 1) > 1;
    if (v.dead > 0) { name = 'death'; t = v.dead * 1.5; }
    else if (v.hurt > 0) { const H0 = v.hurtBig ? 0.45 : 0.3; name = v.hurtBig ? 'hurt_heavy' : v.hurtLight ? 'hurt_light' : 'hurt_mid'; t = (H0 - v.hurt) / H0 * clipInfo(name, e.type).dur; }
    else if (v.lunge && v.lunge.t > 0) { name = ranged ? 'atk_throw' : (v.atkAlt ? 'atk2' : 'atk1'); const u = Math.min(1, v.lunge.t / v.lunge.dur); t = u * clipInfo(name, e.type).dur; const k = Math.sin(u * Math.PI); if (!ranged) { ox = v.lunge.dx * k * 10; oy = v.lunge.dy * k * 7; } }
    else if (v.q.length || (v.hop && v.hop > 0)) { name = 'walk'; t = v.walkT * 1.35; }
    else if (e.ai?.windup || e.ai?.state === 'hunt') { name = 'ready'; }
    if (!(v.lunge && v.lunge.t > 0)) v.atkAltNext = true; else if (v.atkAltNext) { v.atkAlt = !v.atkAlt; v.atkAltNext = false; }
    if (e.ai?.windup) ox += Math.sin(this.time * 60) * 1.2;
    const dm = dotMon(e.type);
    if (dm) { const H0 = v.hurtBig ? 0.45 : 0.3; const u = name === 'death' ? Math.min(1, v.dead * 2.2) : name.startsWith('hurt') ? (H0 - v.hurt) / H0 : (v.lunge && v.lunge.t > 0) ? v.lunge.t / v.lunge.dur : 0;
      const fx = (v.facing || e.facing || 1) < 0 ? -1 : 1; const bx0 = v.x + S / 2, by0 = v.y + S - 2;
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(bx0, by0 - 3, size * 0.24, size * 0.065, 0, 0, Math.PI * 2); ctx.fill();
      if (e.rare || e.boss) { ctx.save(); ctx.globalAlpha = 0.5 + Math.sin(this.time * 5) * 0.2; ctx.fillStyle = e.boss ? '#ff4a4a' : '#ffd24a'; ctx.fillRect(Math.round(bx0) - 2, v.y - 6, 4, 4); ctx.restore(); }
      drawDotMon(ctx, dm, bx0, by0, { name, u, t: this.time + v.phase, dir: name.startsWith('hurt') ? (v.hurtDir || fx) * -1 : fx, flip: fx < 0 }); return; }
    const ill = illustImg(e.type);
    if (ill) { const H0 = v.hurtBig ? 0.45 : 0.3; const u = name === 'death' ? Math.min(1, v.dead * 2.2) : name.startsWith('hurt') ? (H0 - v.hurt) / H0 : (v.lunge && v.lunge.t > 0) ? v.lunge.t / v.lunge.dur : 0;
      const fx = (v.facing || e.facing || 1) < 0 ? -1 : 1; const bx0 = v.x + S / 2, by0 = v.y + S - 2;
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(bx0, by0 - 3, size * 0.26, size * 0.07, 0, 0, Math.PI * 2); ctx.fill();
      drawIllust(ctx, e.type, ill, bx0, by0 - 2, size, { name, u, t, dir: name.startsWith('hurt') ? (v.hurtDir || fx) * -1 : fx, flip: fx < 0 }); return; }
    const bx = v.x + S / 2 + ox, by = v.y + S - 2 + oy;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(bx, by - 3, size * 0.2, size * 0.06, 0, 0, Math.PI * 2); ctx.fill();
    if (e.rare || e.boss) { const r = size * 0.42 + Math.sin(this.time * 5) * 3; const gr = ctx.createRadialGradient(bx, by - size * 0.4, r * 0.2, bx, by - size * 0.4, r); gr.addColorStop(0, e.boss ? 'rgba(255,60,60,0.25)' : 'rgba(255,210,80,0.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(bx - r, by - size * 0.4 - r, r * 2, r * 2); }
    const img = sdFrame(e.type, name, t, size); const D = size * SD_SCALE; const sy = by - D + 4 * D / 80;
    ctx.save(); { const sc = ctx.getTransform().a; ctx.imageSmoothingEnabled = D * sc < img.width * 0.99; ctx.imageSmoothingQuality = 'high'; }
    if ((v.facing || e.facing || 1) < 0) { ctx.translate(bx, 0); ctx.scale(-1, 1); ctx.drawImage(img, -D / 2, sy, D, D); } else ctx.drawImage(img, bx - D / 2, sy, D, D);
    ctx.restore();
    if (e.block > 0 && e.alive) { const pul = 0.5 + Math.sin(this.time * 4) * 0.12; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createRadialGradient(bx, by - size * 0.4, size * 0.15, bx, by - size * 0.4, size * 0.44); gr.addColorStop(0, 'rgba(90,160,255,0)'); gr.addColorStop(0.8, `rgba(110,180,255,${0.18 * pul})`); gr.addColorStop(1, `rgba(170,220,255,${0.5 * pul})`); ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(bx, by - size * 0.4, size * 0.34, size * 0.46, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  }

  // 주인공: 지금 재생할 모션을 골라 SD 그림 한 장을 그린다
  drawHero(ctx, e, v) {
    const g = this.g; const cls = g.run.cls; const size = CFG.UNIT; let name, t;
    const tired = e.hp < e.maxHp * 0.3; const fight = g.combat.active;
    if (v.clip && (v.clip.t < v.clip.dur || v.clip.name === 'death')) { name = v.clip.name; t = v.clip.t; }
    else if (v.q.length || v.walkGrace > 0) { name = tired ? 'walk_tired' : fight ? 'walk_combat' : 'walk'; t = v.walkT * 1.35; }
    else {
      name = tired ? 'idle_tired' : fight ? 'ready' : 'idle'; t = this.time + v.phase;
      // 가만히 오래 있으면 두리번거리거나 기지개
      if (!fight && !tired && v.idle > 6) { this.pose(e, (Math.floor(v.idle) % 2) ? 'idle_look' : 'idle_stretch'); v.idle = -4; }
    }
    const dh = dotHero(cls);
    if (dh) { const bx0 = v.x + S / 2, by0 = v.y + S - 2; const fx = (v.facing || e.facing || 1) < 0 ? -1 : 1;
      const u = v.clip && v.clip.name === name ? v.clip.t / (v.clip.dur || 1) : 0;
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(bx0, by0 - 3, size * 0.2, size * 0.055, 0, 0, Math.PI * 2); ctx.fill();
      drawDotHero(ctx, dh, bx0, by0, { name, u, t, dir: name.startsWith('hurt') ? -fx : fx, flip: fx < 0 }); return; }
    const ill = illustImg(cls);
    if (ill) { const bx0 = v.x + S / 2, by0 = v.y + S - 2; const fx = (v.facing || e.facing || 1) < 0 ? -1 : 1;
      const u = v.clip && v.clip.name === name ? v.clip.t / (v.clip.dur || 1) : 0;
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(bx0, by0 - 3, size * 0.22, size * 0.06, 0, 0, Math.PI * 2); ctx.fill();
      drawIllust(ctx, cls, ill, bx0, by0 - 2, size, { name, u, t, dir: name.startsWith('hurt') ? -fx : fx, flip: fx < 0 }); return; }
    const img = sdFrame(cls, name, t);
    const bx = v.x + S / 2, by = v.y + S - 2;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(bx, by - 3, size * 0.2, size * 0.06, 0, 0, Math.PI * 2); ctx.fill();
    const D = size * SD_SCALE; const sy = by - D + 4 * D / 80;
    ctx.save(); { const sc = ctx.getTransform().a; ctx.imageSmoothingEnabled = D * sc < img.width * 0.99; ctx.imageSmoothingQuality = 'high'; }
    if ((v.facing || e.facing || 1) < 0) { ctx.translate(bx, 0); ctx.scale(-1, 1); ctx.drawImage(img, -D / 2, sy, D, D); } else ctx.drawImage(img, bx - D / 2, sy, D, D);
    ctx.imageSmoothingEnabled = false; ctx.restore();
    if (e.block > 0 && e.alive) { const pul = 0.5 + Math.sin(this.time * 4) * 0.12; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createRadialGradient(bx, by - size * 0.4, size * 0.15, bx, by - size * 0.4, size * 0.44); gr.addColorStop(0, 'rgba(90,160,255,0)'); gr.addColorStop(0.8, `rgba(110,180,255,${0.18 * pul})`); gr.addColorStop(1, `rgba(170,220,255,${0.5 * pul})`); ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(bx, by - size * 0.4, size * 0.34, size * 0.46, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  }

  // 조명 위에 그리는 표시: 아이템은 반짝임과 빛 테두리, 쓸 수 있는 구조물은 위에 뜨는 표식
  drawItemMarks(ctx, S) {
    const g = this.g; ctx.save();
    for (const it of g.items) {
      if (!g.isVisible(it.x, it.y)) continue; const cx = it.x * S + S / 2, cy = it.y * S + S / 2; const t = this.time + it.x * 0.7 + it.y * 0.3;
      if (it.kind === 'gold' || it.kind === 'potion') {
        const col = it.kind === 'gold' ? '255,214,90' : '255,120,160';
        ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createRadialGradient(cx, cy, 2, cx, cy, S * 0.55); gr.addColorStop(0, `rgba(${col},${0.32 + Math.sin(t * 4) * 0.08})`); gr.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = gr; ctx.fillRect(cx - S, cy - S, S * 2, S * 2);
        for (let k = 0; k < 3; k++) { const ph = (t * 0.9 + k / 3) % 1; const a = Math.sin(ph * Math.PI); const sx = cx + Math.cos(k * 2.1 + it.x) * S * 0.32, sy = cy - 6 - ph * 22 + Math.sin(k * 1.7) * 8; ctx.fillStyle = `rgba(255,255,230,${a * 0.95})`; ctx.fillRect(Math.round(sx) - 1, Math.round(sy) - 4, 2, 8); ctx.fillRect(Math.round(sx) - 4, Math.round(sy) - 1, 8, 2); }
        ctx.globalCompositeOperation = 'source-over';
      } else if ((it.kind === 'chest' && !it.opened) || (it.kind === 'shrine' && !it.used)) {
        const y = it.y * S - (it.kind === 'shrine' ? 46 : 8) + Math.sin(t * 3) * 4; ctx.fillStyle = 'rgba(10,8,14,0.75)'; ctx.beginPath(); ctx.arc(cx, y, 11, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = it.kind === 'chest' ? '#ffb84a' : '#c08aff'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('E', cx, y + 5); ctx.textAlign = 'left';
      }
    }
    ctx.restore();
  }
  drawLight(ctx, P, x0, y0, x1, y1) {
    const g = this.g, L = g.level; const lw = x1 - x0 + 1, lh = y1 - y0 + 1; if (lw <= 0 || lh <= 0) return;
    if (this.light.width !== lw || this.light.height !== lh) { this.light.width = lw; this.light.height = lh; }
    const img = this.lctx.createImageData(lw, lh); const d = img.data;
    const srcs = [];
    const pv = this.V(g.player); srcs.push(DOT_ON ? [pv.x / S, pv.y / S, 4.5, [255, 214, 160], 0.85] : [pv.x / S, pv.y / S, 5.5, [255, 236, 200], 0.9]);
    const fl = (k) => 0.85 + Math.sin(this.time * 9 + k * 3.1) * 0.07 + Math.sin(this.time * 23 + k) * 0.05;
    g.torches.forEach(([tx, ty], k) => srcs.push([tx, ty + 0.6, DOT_ON ? 6.5 : 5, P.light, (DOT_ON ? 1.25 : 1.0) * fl(k)]));
    for (const e of g.enemies) if (e.alive && g.isVisible(e.x, e.y) && (e.rare || e.boss || ['shadow_witch', 'wraith', 'ash_wraith', 'necromancer', 'witch_queen', 'demon_lord'].includes(e.type))) srcs.push([e.x, e.y, 3, e.boss ? [255, 90, 80] : [255, 200, 120], 0.6]);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * L.W + x, o = ((y - y0) * lw + (x - x0)) * 4;
      if (!g.seen[i]) { d[o + 3] = 255; continue; }
      let r, gg, b;
      if (g.visible[i]) {
        if (DOT_ON) { const a = P.ambient * 0.62; r = a * 0.78; gg = a * 0.86; b = a * 1.12; } else r = gg = b = P.ambient + 0.12;
        for (const [sx, sy, rad, col, inten] of srcs) { const dd = Math.hypot(x - sx, y - sy); if (dd > rad) continue; let k = (1 - dd / rad) * inten; if (DOT_ON) k = Math.round(k * 6) / 6; r += k * col[0] / 255; gg += k * col[1] / 255; b += k * col[2] / 255; }
        r = Math.min(1.25, r); gg = Math.min(1.2, gg); b = Math.min(1.2, b);
      } else { r = 0.22; gg = 0.23; b = 0.32; }
      d[o] = Math.min(255, r * 205); d[o + 1] = Math.min(255, gg * 205); d[o + 2] = Math.min(255, b * 205); d[o + 3] = 255;
    }
    this.lctx.putImageData(img, 0, 0);
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.light, x0 * S - S / 2, y0 * S - S / 2, lw * S, lh * S);
    ctx.restore();
    // 빛 번짐 (더하기)
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    g.torches.forEach(([tx, ty], k) => { if (!g.visible[ty * L.W + tx] && !g.visible[(ty + 1) * L.W + tx]) return; const cx = tx * S + S / 2, cy = ty * S + 20; const r = 60 * fl(k); const gr = ctx.createRadialGradient(cx, cy, 2, cx, cy, r); gr.addColorStop(0, `rgba(${P.light.join(',')},0.35)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(cx - r, cy - r, r * 2, r * 2); });
    ctx.restore();
  }

  drawFx(ctx) {
    for (const f of this.fx) {
      const k = f.t / f.dur;
      if (f.kind === 'p') { ctx.fillStyle = `rgba(${f.c.join(',')},${1 - k})`; ctx.fillRect(Math.round(f.x), Math.round(f.y), f.size, f.size); }
      else if (f.kind === 'proj') {
        const x = (f.fx + (f.tx - f.fx) * k) * S + S / 2, y = (f.fy + (f.ty - f.fy) * k) * S + S / 2 - 20 - Math.sin(k * Math.PI) * 14;
        const col = { fire: [255, 140, 40], frost: [140, 220, 255], holy: [255, 240, 160], web: [230, 230, 240], curse: [200, 90, 255], shadow: [170, 80, 255], necro: [120, 255, 140], blade: [220, 230, 240], stone: [170, 160, 150] }[f.sub] || [255, 255, 255];
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createRadialGradient(x, y, 1, x, y, 16); gr.addColorStop(0, `rgba(${col.join(',')},0.9)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(x - 16, y - 16, 32, 32); ctx.restore();
        ctx.fillStyle = `rgb(${col.join(',')})`; ctx.fillRect(Math.round(x) - 3, Math.round(y) - 3, 6, 6);
        if (Math.random() < 0.6) this.fx.push({ kind: 'p', x, y, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40, g: 0, c: col, t: 0, dur: 0.3, size: 2 });
      } else if (f.kind === 'beam') {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(170,210,255,${1 - k})`; ctx.lineWidth = 6 * (1 - k) + 2; ctx.beginPath(); ctx.moveTo(f.fx * S + S / 2, f.fy * S + S / 2 - 20);
        for (const [x, y] of f.cells) ctx.lineTo(x * S + S / 2 + (Math.random() - 0.5) * 14, y * S + S / 2 - 20 + (Math.random() - 0.5) * 14); ctx.stroke(); ctx.restore();
      } else if (f.kind === 'area') {
        const col = { fire: '255,120,40', holy: '255,240,170', poison: '120,230,90', slash: '230,230,255', smash: '255,90,60', shadow: '170,70,255' }[f.sub] || '255,255,255';
        const cells = f.cells || (() => { const out = []; for (let y = -f.r; y <= f.r; y++) for (let x = -f.r; x <= f.r; x++) out.push([f.x + x, f.y + y]); return out; })();
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(${col},${0.55 * (1 - k)})`; for (const [x, y] of cells) ctx.fillRect(x * S, y * S, S, S); ctx.restore();
      } else if (f.kind === 'ring') { ctx.strokeStyle = `rgba(${f.color.join(',')},${1 - k})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(f.x * S + S / 2, f.y * S + S / 2, 20 + k * 200, 0, Math.PI * 2); ctx.stroke(); }
    }
  }

  drawHeads(ctx, W, H, ui) {
    const g = this.g; const z = this.zoom;
    ctx.save(); ctx.textAlign = 'center';
    { const pl = g.player; if (pl.block > 0) { const v = this.V(pl); const size = CFG.UNIT; const sx = (v.x + S / 2 - this.cam.x) * z + W / 2, sy = (v.y + S - size - 4 - this.cam.y) * z + H / 2; shieldBadge(ctx, sx - 13, sy - 14, 26, pl.block); } }
    for (const e of g.enemies) {
      if (!e.alive || !g.isVisible(e.x, e.y) || e.ai.state === 'disguised' || (e.ai.hidden && e.ai.state !== 'hunt')) continue;
      const v = this.V(e); const size = creatureFrames(e.type).size;
      const [sx, sy] = [(v.x + S / 2 - this.cam.x) * z + W / 2, (v.y + S - size - 4 - this.cam.y) * z + H / 2];
      // 체력바
      if (e.hp < e.maxHp || e.ai.state === 'hunt' || e.rare) { const bw = Math.max(40, size * 0.6) * z; ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(sx - bw / 2 - 1, sy - 1, bw + 2, 7); ctx.fillStyle = e.rare ? '#ffcf4a' : '#e04848'; ctx.fillRect(sx - bw / 2, sy, bw * Math.max(0, e.hp / e.maxHp), 5); } if (e.block > 0 && e.alive) { const bw = Math.max(40, size * 0.6) * z; shieldBadge(ctx, sx - bw / 2 - 22, sy - 8, 20, e.block); }
      // 상태 칩 (독·화상·표식·빙결·속박·약화)
      { const chips = []; const st = e.status; if (st.mark > 0) chips.push(['표', '#ff6a6a']); if (st.frozen > 0) chips.push([`빙${st.frozen}`, '#9ad8ff']); if (st.poison > 0) chips.push([`독${st.poison}`, '#8ae06a']); if (st.burn > 0) chips.push([`화${st.burn}`, '#ff9a3c']); if (st.root > 0) chips.push([`묶${st.root}`, '#c8a0ff']); if (st.weak > 0) chips.push([`약${st.weak}`, '#a0a0c0']); if (st.vuln > 0) chips.push([`취${st.vuln}`, '#ffb0d0']);
        if (chips.length) { ctx.font = 'bold 11px "Malgun Gothic", sans-serif'; const ws = chips.map(([t]) => ctx.measureText(t).width + 8); let cx = sx - (ws.reduce((a, b) => a + b, 0) + (chips.length - 1) * 2) / 2; const cy = sy + 8;
          chips.forEach(([t, col], k) => { ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(cx, cy, ws[k], 15); ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.fillText(t, cx + 4, cy + 12); cx += ws[k] + 2; }); ctx.textAlign = 'center'; } }
      // 의도
      if (e.intent?.icon) { const ic = IconArt(e.intent.icon); const iy = sy - 30; ctx.imageSmoothingEnabled = false; ctx.drawImage(ic, sx - 16, iy, 32, 32); if (e.intent.dmg) { ctx.font = 'bold 15px "Malgun Gothic", sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = '#000'; const t = `${e.intent.dmg[0]}-${e.intent.dmg[1]}`; ctx.strokeText(t, sx + 30, iy + 22); ctx.fillStyle = e.intent.danger ? '#ff6a5a' : '#ffe6c0'; ctx.fillText(t, sx + 30, iy + 22); } }
      if (e.rare || e.boss) { ctx.font = 'bold 14px "Malgun Gothic", sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.strokeText(e.def.name, sx, sy + 38); ctx.fillStyle = e.boss ? '#ff8a7a' : '#ffd86a'; ctx.fillText(e.def.name, sx, sy + 38); }
    }
    for (const a of this.alerts) { const v = this.V(a.ent); const [sx, sy] = [(v.x + S / 2 - this.cam.x) * z + W / 2, (v.y - 30 - this.cam.y) * z + H / 2 - a.t * 20]; ctx.font = 'bold 30px "Malgun Gothic", sans-serif'; ctx.fillStyle = `rgba(255,220,60,${1 - a.t})`; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 4; ctx.strokeText('!', sx, sy); ctx.fillText('!', sx, sy); }
    for (const n of this.nums) { const [sx, sy] = [(n.x - this.cam.x) * z + W / 2, (n.y - this.cam.y) * z + H / 2]; const a = Math.min(1, 2.2 - n.t * 2); ctx.font = `bold ${Math.round(20 * n.scale)}px "Malgun Gothic", sans-serif`; ctx.lineWidth = 4; ctx.strokeStyle = `rgba(0,0,0,${a})`; ctx.strokeText(n.text, sx, sy); ctx.fillStyle = n.color; ctx.globalAlpha = a; ctx.fillText(n.text, sx, sy); ctx.globalAlpha = 1; }
    ctx.restore();
    // 화면 가장자리 어둡게
    const gr = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.55)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    void ui;
  }
}

function shieldBadge(ctx, x, y, s, n) {
  ctx.save(); ctx.beginPath(); ctx.moveTo(x + s / 2, y); ctx.lineTo(x + s, y + s * 0.18); ctx.lineTo(x + s * 0.9, y + s * 0.64); ctx.lineTo(x + s / 2, y + s); ctx.lineTo(x + s * 0.1, y + s * 0.64); ctx.lineTo(x, y + s * 0.18); ctx.closePath();
  ctx.fillStyle = '#3a7ad8'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#d8ecff'; ctx.stroke();
  ctx.textAlign = 'center'; ctx.font = `bold ${Math.round(s * 0.55)}px sans-serif`; ctx.fillStyle = '#fff'; ctx.fillText(n, x + s / 2, y + s * 0.66); ctx.restore();
}
