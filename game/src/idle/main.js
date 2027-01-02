// 곳간 원정 화면. 규칙은 core.js, 여기서는 저장·시간·그리기만 한다.
import { CLASSES, RELICS } from '../game/data/classes.js';
import { CARDS } from '../game/data/cards.js';
import { ENEMIES } from '../game/data/enemies.js';
import {
  newSave, migrate, step, deposit, offlineCatchUp, stageInfo, enemyStats, partyStats, heroStats, heroRow, cardRow,
  heroCost, buyHeroLevel, cardCost, buyCard, BUILDINGS, buildingCost, buyBuilding, bld, sealGain, prestige, unlockHero,
  HERO_ORDER, HERO_UNLOCK_STAGE, IDLE,
} from './core.js';

const SAVE_KEY = 'gv.idle.save.v1';
const DUNGEON_UNLOCK_KEY = 'dg.unlocked.v1'; // 던전 모드에서 연 주인공은 곳간 원정에도 합류한다
const $ = (id) => document.getElementById(id);
const fmt = (n) => n >= 1e12 ? (n / 1e12).toFixed(2) + '조' : n >= 1e8 ? (n / 1e8).toFixed(2) + '억' : n >= 1e4 ? (n / 1e4).toFixed(1) + '만' : String(Math.floor(n));
const rng = Math.random;

function load() {
  let s = null; try { s = migrate(JSON.parse(localStorage.getItem(SAVE_KEY))); } catch { /* 깨진 저장은 새로 */ }
  return s || newSave();
}
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch { /* 저장소 없음 */ } }

const S = load();
const logLines = [];
const say = (items) => { for (const it of items) { logLines.unshift(it); } logLines.length = Math.min(logLines.length, 80); };
try { for (const cls of JSON.parse(localStorage.getItem(DUNGEON_UNLOCK_KEY) || '[]')) if (CLASSES[cls]) unlockHero(S, cls, null); } catch { /* 무시 */ }

// ── 떠나 있던 시간 ──
const off = offlineCatchUp(S, Date.now(), rng);
say(off.log.slice(-20));
save();
if (off.secs >= 60) {
  const h = Math.floor(off.secs / 3600), m = Math.floor(off.secs % 3600 / 60);
  const box = document.createElement('div'); box.className = 'modal';
  box.innerHTML = `<div class="box"><h3>원정대가 돌아왔다</h3>
    떠나 있던 ${h ? h + '시간 ' : ''}${m}분 동안${off.away > off.secs ? ` (창고 한도 ${off.capH}시간까지만)` : ''}<br>
    금화 <b style="color:var(--gold2)">+${fmt(Math.max(0, off.gold))}</b><br>
    층 ${off.stage >= 0 ? '+' : ''}${off.stage} · 지금 ${stageInfo(S.expedition.stage_id).name}<br>
    ${off.wipes ? `전멸 ${off.wipes}번, 잃은 금화 ${fmt(off.lost)}<br>` : ''}
    ${off.relics ? `새 유물 ${off.relics}개<br>` : ''}${off.heroes ? `새 주인공 ${off.heroes}명 합류<br>` : ''}
    <div style="text-align:right;margin-top:10px"><button class="primary">받기</button></div></div>`;
  box.querySelector('button').onclick = () => box.remove(); document.body.append(box);
}

// ── 1초마다 한 걸음 ──
let lastReal = Date.now();
setInterval(() => {
  const now = Date.now(); let n = Math.min(3600, Math.floor((now - lastReal) / 1000)); // 탭이 잠들어 있었으면 그만큼 몰아서
  if (n <= 0) return; lastReal += n * 1000;
  const log = [];
  for (; n > 0; n--) step(S, rng, log);
  S.expedition.last_tick_at = now; S.account.last_seen_at = now;
  say(log); save(); renderTop(); renderList();
}, 250);

// ── 그림 ──
const imgs = {};
const img = (path) => { let im = imgs[path]; if (!im) { im = imgs[path] = new Image(); im.src = `assets/dot/${path}.png`; } return im.complete && im.naturalWidth ? im : null; };
const FR = ['idle0', 'idle1', 'walk0', 'walk1', 'walk2', 'walk3', 'atk0', 'atk1', 'atk2', 'hurt', 'blink', 'dead'];
const cv = $('cv'), ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
function draw(t) {
  const W = cv.width, H = cv.height; ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0c0a0e'; ctx.fillRect(0, 0, W, H);
  const bw = 32, bh = 16; for (let y = 0, r = 0; y < H * 0.72; y += bh, r++) for (let x = -(r % 2) * bw / 2; x < W; x += bw) { const k = ((x * 7 + y * 13) >> 3) % 5; ctx.fillStyle = ['#1c1a22', '#201e26', '#1a1820', '#22202a', '#1e1c24'][k]; ctx.fillRect(x + 1, y + 1, bw - 2, bh - 2); }
  ctx.fillStyle = '#16141a'; ctx.fillRect(0, H * 0.72, W, H);
  const fl = 0.9 + Math.sin(Math.floor(t * 10) / 10 * 9) * 0.06, gr = ctx.createRadialGradient(W / 2, 40, 4, W / 2, 40, 240 * fl);
  gr.addColorStop(0, 'rgba(255,170,90,0.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#4a3020'; ctx.fillRect(W / 2 - 2, 40, 4, 14); const f = Math.floor(t * 8) % 3; ctx.fillStyle = '#e06a2a'; ctx.fillRect(W / 2 - 3, 32 - f, 6, 8 + f); ctx.fillStyle = '#ffc860'; ctx.fillRect(W / 2 - 2, 35 - f, 4, 5 + f);
  const floorY = H * 0.72 + 14, party = S.expedition.party;
  party.forEach((cls, i) => {
    const im = img('heroes/' + cls); if (!im) return;
    const x = 150 - i * 38, phase = (t * 1.2 + i * 0.37) % IDLE.ATK_INTERVAL / IDLE.ATK_INTERVAL;
    const frame = phase < 0.12 ? 'atk0' : phase < 0.22 ? 'atk1' : phase < 0.3 ? 'atk2' : (Math.floor(t * 2.5 + i) % 2 ? 'idle1' : 'idle0');
    ctx.drawImage(im, FR.indexOf(frame) * 40, 0, 40, 40, x - 40, floorY - 78, 80, 80);
  });
  const e = S.expedition, id = e.enemy_id; const im = id && img('mon/' + id);
  if (im) {
    const cw = im.naturalWidth / 7, ch = im.naturalHeight, sc = 2, hurt = (t * 1.2) % IDLE.ATK_INTERVAL < 0.25;
    const k = hurt ? 5 : Math.floor(t * 2.2) % 2;
    ctx.save(); ctx.translate(340, floorY); ctx.scale(-1, 1); if (hurt) ctx.filter = 'brightness(1.8)';
    ctx.drawImage(im, k * cw, 0, cw, ch, -cw / 2 * sc, -ch * sc, cw * sc, ch * sc); ctx.restore();
  }
  requestAnimationFrame((ms) => draw(ms / 1000));
}
requestAnimationFrame((ms) => draw(ms / 1000));

// ── 위쪽 숫자 ──
function renderTop() {
  const e = S.expedition, info = stageInfo(e.stage_id), P = partyStats(S);
  const kind = info.boss ? 'boss' : e.rare ? 'rare' : 'normal', E = enemyStats(e.stage_id, kind);
  $('gold').textContent = fmt(S.wallet.gold); $('shards').textContent = S.wallet.shards; $('seals').textContent = S.wallet.seals;
  $('stageName').textContent = info.name + (e.wall != null ? ' (다음 층에서 밀려남, 다시 도전 준비 중)' : '');
  $('kills').textContent = info.boss ? '보스' : `처치 ${e.kills} / ${IDLE.STAGE_KILLS} · 최고 ${S.progress.best_stage_id + 1}층째`;
  const en = ENEMIES[e.enemy_id]; $('enemyName').textContent = en ? (kind === 'rare' ? '★ ' : '') + en.name : '적';
  $('enemyHp').style.width = `${Math.max(0, (e.enemy_hp ?? E.hp) / E.hp * 100)}%`;
  $('partyHp').style.width = `${Math.max(0, (e.party_hp ?? P.hp) / P.hp * 100)}%`;
  $('greed').style.width = `${e.greed}%`; $('greedText').textContent = `${Math.floor(e.greed)} / ${e.greed_limit} · 금화 ×${(1 + e.greed / 100).toFixed(2)}`;
  $('carried').textContent = fmt(e.carried_gold);
  $('log').innerHTML = logLines.slice(0, 40).map(l => `<div class="${l.t}">${l.text}</div>`).join('');
}
$('deposit').onclick = () => { const log = []; deposit(S, log); say(log); save(); renderTop(); renderList(); };
$('limit').value = String(S.expedition.greed_limit);
$('limit').onchange = () => { S.expedition.greed_limit = +$('limit').value; save(); renderTop(); };
$('toDungeon').onclick = () => { save(); location.href = 'index.html'; };

// ── 오른쪽 탭 ──
const TABS = [['heroes', '주인공'], ['cards', '카드'], ['buildings', '곳간'], ['relics', '유물'], ['seal', '봉인']];
let tab = 'heroes';
$('tabs').innerHTML = TABS.map(([k, n]) => `<button data-tab="${k}">${n}</button>`).join('');
$('tabs').onclick = (ev) => { const k = ev.target.dataset?.tab; if (k) { tab = k; renderList(); } };
const btn = (act, label, ok, primary = true) => `<button ${primary ? 'class="primary"' : ''} data-act="${act}" ${ok ? '' : 'disabled'}>${label}</button>`;
function renderList() {
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  const w = S.wallet; let h = '';
  if (tab === 'heroes') {
    const P = partyStats(S); h += `<div class="sub" style="padding:4px 8px">원정대 초당 피해 ${fmt(P.dps)} · 체력 ${fmt(P.hp)}</div>`;
    for (const cls of HERO_ORDER) {
      const C = CLASSES[cls], r = heroRow(S, cls);
      if (!r) { h += `<div class="item"><div class="grow"><div class="name" style="color:var(--quiet)">잠김 · ${C.hero}</div><div class="sub">${HERO_UNLOCK_STAGE[cls] / 10}계층 보스를 쓰러뜨리면 합류 (던전 모드에서 열어도 합류)</div></div></div>`; continue; }
      const st = heroStats(S, cls), c = heroCost(S, cls);
      h += `<div class="item"><div class="grow"><div class="name">${C.hero} · ${C.name} <span style="color:var(--gold)">Lv ${r.level}</span></div><div class="sub">공격 ${fmt(st.atk)} · 체력 ${fmt(st.hp)}</div></div>${btn('hero:' + cls, `레벨 올리기 ${fmt(c)}`, w.gold >= c)}</div>`;
    }
  } else if (tab === 'cards') {
    h += `<div class="sub" style="padding:4px 8px">조각은 원정 중 그 카드를 든 주인공이 주워 온다. 모자란 조각은 만능 조각(희귀 몹)으로 채운다. 공격 카드는 공격력, 방어 카드는 체력을 올린다.</div>`;
    for (const hr of S.hero) {
      const ids = [...new Set(S.hero_deck.filter(d => d.hero_id === hr.hero_id).map(d => d.card_id))];
      h += `<div class="sub" style="padding:8px 8px 0;color:var(--gold)">${CLASSES[hr.hero_id].hero}의 덱</div>`;
      for (const id of ids) {
        const c = cardRow(S, id), k = cardCost(S, id), n = S.hero_deck.filter(d => d.hero_id === hr.hero_id && d.card_id === id).length, ok = w.gold >= k.gold && c.shards + w.shards >= k.shards;
        h += `<div class="item"><div class="grow"><div class="name">${CARDS[id].name} ×${n} <span style="color:var(--gold)">+${c.level}</span></div><div class="sub">${CARDS[id].type === 'atk' ? '공격' : '방어'} 카드 · 조각 ${c.shards} / ${k.shards}</div></div>${btn('card:' + id, `강화 ${fmt(k.gold)}`, ok)}</div>`;
      }
    }
  } else if (tab === 'buildings') {
    for (const [id, B] of Object.entries(BUILDINGS)) {
      const lv = bld(S, id), c = buildingCost(id, lv), max = B.max && lv >= B.max;
      h += `<div class="item"><div class="grow"><div class="name">${B.name} <span style="color:var(--gold)">${lv}단계</span></div><div class="sub">${B.text}${id === 'storehouse' ? ` · 지금 ${IDLE.OFFLINE_HOURS + 2 * lv}시간` : ''}</div></div>${max ? '<span class="sub">최대</span>' : btn('bld:' + id, `짓기 ${fmt(c)}`, w.gold >= c)}</div>`;
    }
  } else if (tab === 'relics') {
    h += `<div class="sub" style="padding:4px 8px">계층 보스를 처음 쓰러뜨릴 때마다 유물 하나. 유물 1단계마다 원정대 전체 공격·체력 +${Math.round(IDLE.RELIC_BONUS * 100)}%. 던전 모드의 효과는 곳간 원정에서는 수치로만 적용한다.</div>`;
    if (!S.relic.length) h += `<div class="item"><div class="grow sub">아직 없음</div></div>`;
    for (const r of S.relic) h += `<div class="item"><div class="grow"><div class="name">${RELICS[r.relic_id].name} <span style="color:var(--gold)">${r.level}단계</span></div><div class="sub">${RELICS[r.relic_id].text}</div></div></div>`;
  } else if (tab === 'seal') {
    const g = sealGain(S);
    h += `<div class="item"><div class="grow"><div class="name">곳간 봉인</div><div class="sub">주인공 레벨, 곳간 금화, 곳간 건물, 층을 처음으로 돌리고 황금 인장을 받는다. 카드 강화와 유물은 남는다.<br>인장 1개마다 공격·체력·금화 +${Math.round(IDLE.SEAL_BONUS * 100)}% (영구).<br>최고 ${IDLE.SEAL_MIN_STAGE + 1}층째부터 봉인할 수 있다. 봉인 ${S.progress.prestige_count}회, 지금 인장 ${w.seals}개.</div></div></div>`;
    h += `<div class="item"><div class="grow">지금 봉인하면 인장 <b style="color:var(--gold2)">+${g}</b></div>${btn('seal', '봉인하기', g > 0)}</div>`;
  }
  $('list').innerHTML = h;
}
// 목록은 1초마다 다시 그려지므로 버튼은 눌리는 순간(pointerdown)에 처리한다
$('list').addEventListener('pointerdown', (ev) => {
  const b = ev.target.closest('button[data-act]'); if (!b || b.disabled) return;
  const [a, id] = b.dataset.act.split(':'); let ok = false;
  if (a === 'hero') ok = buyHeroLevel(S, id);
  else if (a === 'card') ok = buyCard(S, id);
  else if (a === 'bld') ok = buyBuilding(S, id);
  else if (a === 'seal' && confirm('정말 곳간을 봉인할까? 레벨과 금화, 건물이 처음으로 돌아간다.')) { const g = prestige(S); ok = g > 0; say([{ t: 'relic', text: `곳간을 봉인하고 황금 인장 ${g}개를 받았다` }]); }
  if (ok) { save(); renderTop(); renderList(); }
});
renderTop(); renderList();
window.idleSave = S; // 시험용: 콘솔에서 살펴보기
