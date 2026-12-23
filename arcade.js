(function () {
'use strict';

const W = 360, H = 460;
const ZA = {};

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

function makeCanvas(api) {
    const c = document.createElement('canvas');
    c.className = 'za-canvas';
    c.width = W * 2; c.height = H * 2;
    api.stage.appendChild(c);
    const g = c.getContext('2d');
    g.scale(2, 2);
    return { c, g };
}
function canvasPoint(c, e) {
    const r = c.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

let root = null;
let active = null;
let view = 'lobby';
let currentGameId = null;
let lobbySearch = '';
let lobbyFilter = 'all';
let boardGameId = null;
let boardToken = 0;

const ZYNK_LOGO = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="zgA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22d3ee"/><stop offset=".5" stop-color="#6366f1"/><stop offset="1" stop-color="#a855f7"/></linearGradient><radialGradient id="zgB" cx=".3" cy=".2" r=".9"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset=".55" stop-color="#ffffff" stop-opacity="0"/></radialGradient></defs><path d="M32 3 55 16.5v31L32 61 9 47.5v-31z" fill="url(#zgA)" stroke="rgba(255,255,255,.65)" stroke-width="2"/><path d="M32 3 55 16.5v31L32 61 9 47.5v-31z" fill="url(#zgB)"/><path d="M21 21h24l-17 22h18" fill="none" stroke="#ffffff" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="49" cy="16" r="4.5" fill="#ffffff"/></svg>`;

const GAMES = [
    {
        id: 'zynk-core-protocol', name: 'Zynk: Core Protocol', icon: 'fi-rr-hexagon', tint: '#6366f1', cat: 'action', levels: 15, official: true, logo: ZYNK_LOGO,
        desc: 'The official ZynkOS game. Pilot the Zynk core, purge corruption packets and break the Kernel Warden across 10 sectors.',
        how: 'Drag, swipe or use arrows or WASD to move the core. It fires on its own and locks on to the nearest threat. Collect glowing data shards. Do not let corruption touch the core. Every 5th sector ends with a Kernel Warden boss.',
        goal: 'purge the corruption',
        mount(api) {
            const { c, g } = makeCanvas(api);
            const LV = api.level || 1;
            const NAMES = ['Boot Sector', 'Kernel Ring', 'Memory Lane', 'Packet Storm', 'Warden I: Firewall', 'Cache Run', 'Thread Maze', 'Signal Drift', 'Root Access', 'Warden II: The Core', 'Cold Boot', 'Zero Page', 'Watchdog', 'Overclock', 'Warden III: Kernel Zero'];
            const SECTOR = NAMES[LV - 1] || 'Boot Sector';
            const BOSS = LV === 5 || LV === 10 || LV === 15;
            const NEED = BOSS ? (LV === 5 ? 30 : LV === 10 ? 52 : 72) : 10 + (LV - 1) * 3;
            const S = { x: W / 2, y: H - 96, tx: W / 2, ty: H - 96, keys: {}, t: 0, started: false, over: false, purged: 0, score: 0, hp: 3, inv: 0, fire: 0, spawn: 0.5, enemies: [], bullets: [], shards: [], parts: [], boss: null, flash: 0, drag: false };
            const start = () => {
                if (S.started || S.over) return;
                S.started = true;
                api.setStatus('Sector ' + LV + ': ' + SECTOR + '. ' + (BOSS ? 'Break the Kernel Warden.' : 'Purge ' + NEED + ' corruption packets.'));
            };
            const point = (e) => {
                const p = canvasPoint(c, e);
                S.tx = Math.max(24, Math.min(W - 24, p.x));
                S.ty = Math.max(170, Math.min(H - 44, p.y));
            };
            api.listen(c, 'pointerdown', (e) => { e.preventDefault(); start(); point(e); S.drag = true; });
            api.listen(c, 'pointermove', (e) => { if (S.drag || e.buttons || e.pointerType === 'touch') point(e); });
            api.listen(window, 'pointerup', () => { S.drag = false; });
            api.keys((k, down) => {
                if (down && !S.started && (k === ' ' || k === 'Enter')) start();
                if (k === 'ArrowLeft' || k === 'a') S.keys.left = down;
                if (k === 'ArrowRight' || k === 'd') S.keys.right = down;
                if (k === 'ArrowUp' || k === 'w') S.keys.up = down;
                if (k === 'ArrowDown' || k === 's') S.keys.down = down;
            });
            api.dpad((d) => { if (!S.started) start(); S.keys[d] = true; }, (d) => { S.keys[d] = false; });
            const burst = (x, y, col, n) => { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, sp = 30 + Math.random() * 110; S.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.35 + Math.random() * 0.35, col }); } };
            const hurt = () => {
                if (S.inv > 0 || S.over) return;
                S.hp--; S.inv = 1.4; S.flash = 0.3;
                burst(S.x, S.y, '#f87171', 18);
                api.setStatus(S.hp > 0 ? 'Core hit! ' + S.hp + ' integrity left.' : 'Core breach.');
                if (S.hp <= 0) { S.over = true; draw(); api.lose(S.score); }
            };
            const win = () => {
                if (S.over) return;
                S.over = true; draw();
                api.setStatus('Sector ' + LV + ' purged.');
                api.win(S.score + 90 + LV * 25);
            };
            const spawnEnemy = () => {
                const roll = Math.random();
                let kind = 'bug', r = 10, hpE = 1, pts = 10;
                if (LV >= 5 && roll < 0.2) { kind = 'corruptor'; r = 17; hpE = 3; pts = 30; }
                else if (LV >= 3 && roll < 0.48) { kind = 'glitch'; r = 13; hpE = 2; pts = 20; }
                S.enemies.push({ kind, x: 26 + Math.random() * (W - 52), y: -22, r, hp: hpE, max: hpE, pts, vy: (kind === 'bug' ? 78 : kind === 'glitch' ? 60 : 46) + LV * 6 + Math.random() * 24, ph: Math.random() * 6, hit: 0 });
            };
            api.setStatus('Tap or press Space to launch the core.');
            api.raf((dt) => {
                S.t += dt;
                if (!S.started) { draw(); return; }
                if (S.over) { draw(); return; }
                S.inv = Math.max(0, S.inv - dt); S.flash = Math.max(0, S.flash - dt);
                const sp = 320;
                if (S.keys.left) S.tx -= sp * dt;
                if (S.keys.right) S.tx += sp * dt;
                if (S.keys.up) S.ty -= sp * dt;
                if (S.keys.down) S.ty += sp * dt;
                S.tx = Math.max(24, Math.min(W - 24, S.tx)); S.ty = Math.max(170, Math.min(H - 44, S.ty));
                S.x += (S.tx - S.x) * Math.min(1, dt * 15);
                S.y += (S.ty - S.y) * Math.min(1, dt * 15);
                S.fire -= dt;
                if (S.fire <= 0) {
                    S.fire = 0.17;
                    S.bullets.push({ x: S.x, y: S.y - 18, dmg: 1 });
                    if (LV >= 4) { S.bullets.push({ x: S.x - 10, y: S.y - 12, dmg: 1 }); S.bullets.push({ x: S.x + 10, y: S.y - 12, dmg: 1 }); }
                }
                if (BOSS && !S.boss) {
                    S.boss = { x: W / 2, y: 92, r: 38, hp: NEED, max: NEED, dir: Math.random() < 0.5 ? -1 : 1, shot: 1.4, hit: 0, ph: 0 };
                    S.spawn = 1.8;
                }
                if (!BOSS || (S.boss && S.boss.hp > 0)) {
                    S.spawn -= dt;
                    if (S.spawn <= 0) {
                        if (BOSS) { if (Math.random() < 0.55) spawnEnemy(); S.spawn = Math.max(1, 2.1 - LV * 0.08); }
                        else { spawnEnemy(); S.spawn = Math.max(0.34, 0.95 - (LV - 1) * 0.06); }
                    }
                }
                if (S.boss && S.boss.hp > 0) {
                    const b = S.boss;
                    b.ph += dt; b.x += b.dir * (58 + LV * 5) * dt;
                    if (b.x < 58) { b.x = 58; b.dir = 1; }
                    if (b.x > W - 58) { b.x = W - 58; b.dir = -1; }
                    b.y = 92 + Math.sin(b.ph * 1.4) * 10;
                    b.hit = Math.max(0, b.hit - dt);
                    b.shot -= dt;
                    if (b.shot <= 0) {
                        b.shot = Math.max(0.75, 1.5 - LV * 0.05);
                        const base = Math.atan2(S.y - b.y, S.x - b.x);
                        for (const off of [-0.35, 0, 0.35]) S.enemies.push({ kind: 'orb', orb: true, x: b.x, y: b.y + 26, r: 8, hp: 1, max: 1, pts: 0, vy: 120 + LV * 5, vx: Math.cos(base + off) * (90 + LV * 4), ph: 0, hit: 0 });
                    }
                }
                for (const e of S.enemies) {
                    e.hit = Math.max(0, e.hit - dt);
                    e.y += e.vy * dt;
                    e.x += (e.orb ? (e.vx || 0) : Math.sin(S.t * 2 + e.ph) * 26) * dt;
                    if (e.x < e.r + 4) { e.x = e.r + 4; if (e.orb) e.vx = Math.abs(e.vx || 0); }
                    if (e.x > W - e.r - 4) { e.x = W - e.r - 4; if (e.orb) e.vx = -Math.abs(e.vx || 0); }
                    if (e.y > H + 26) e.dead = true;
                }
                for (const b of S.bullets) {
                    let target = S.boss && S.boss.hp > 0 ? S.boss : null;
                    let td = target ? Math.hypot(target.x - b.x, target.y - b.y) : Infinity;
                    for (const e of S.enemies) { if (e.dead || e.orb) continue; const d = Math.hypot(e.x - b.x, e.y - b.y); if (d < td && e.y < b.y + 30) { td = d; target = e; } }
                    if (target) b.x += (target.x - b.x) * Math.min(1, dt * 4.2);
                    b.y -= 560 * dt;
                    if (b.y < 54) b.dead = true;
                    for (const e of S.enemies) {
                        if (e.dead || b.dead) continue;
                        if (Math.hypot(e.x - b.x, e.y - b.y) >= e.r + 5) continue;
                        b.dead = true; e.hit = 0.12;
                        if (e.orb) { burst(e.x, e.y, '#c084fc', 6); e.dead = true; continue; }
                        e.hp -= b.dmg; burst(b.x, b.y, '#67e8f9', 3);
                        if (e.hp <= 0) {
                            e.dead = true; S.purged++; S.score += e.pts; api.setScore(S.score);
                            burst(e.x, e.y, e.kind === 'corruptor' ? '#fb923c' : e.kind === 'glitch' ? '#f472b6' : '#f87171', 12);
                            if (Math.random() < 0.34) S.shards.push({ x: e.x, y: e.y, vy: 64 + Math.random() * 26, ph: Math.random() * 6 });
                        }
                    }
                    if (!b.dead && S.boss && S.boss.hp > 0 && Math.hypot(S.boss.x - b.x, S.boss.y - b.y) < S.boss.r + 5) {
                        b.dead = true; S.boss.hp = Math.max(0, S.boss.hp - b.dmg); S.boss.hit = 0.12;
                        S.score += 2; api.setScore(S.score);
                        burst(b.x, b.y, '#a78bfa', 4);
                        if (S.boss.hp <= 0) { S.purged = NEED; S.score += 200; api.setScore(S.score); burst(S.boss.x, S.boss.y, '#facc15', 40); win(); return; }
                    }
                }
                S.bullets = S.bullets.filter(b => !b.dead);
                S.enemies = S.enemies.filter(e => !e.dead);
                for (const e of S.enemies) {
                    if (S.inv <= 0 && Math.hypot(e.x - S.x, e.y - S.y) < e.r + 15) { e.dead = true; hurt(); if (S.over) return; }
                }
                if (!BOSS && S.purged >= NEED) { win(); return; }
                for (const sh of S.shards) {
                    sh.y += sh.vy * dt;
                    if (Math.hypot(sh.x - S.x, sh.y - S.y) < 26) { sh.dead = true; S.score += 15; api.setScore(S.score); burst(sh.x, sh.y, '#fde047', 6); }
                    if (sh.y > H + 20) sh.dead = true;
                }
                S.shards = S.shards.filter(sh => !sh.dead);
                for (const p of S.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
                S.parts = S.parts.filter(p => p.life > 0);
                draw();
            });
            const drawLogo = (cx, cy, s) => {
                g.save(); g.translate(cx, cy);
                const lg = g.createLinearGradient(-s, -s, s, s);
                lg.addColorStop(0, '#22d3ee'); lg.addColorStop(0.5, '#6366f1'); lg.addColorStop(1, '#a855f7');
                g.shadowColor = 'rgba(99,102,241,.85)'; g.shadowBlur = s * 0.55;
                g.beginPath();
                for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3, x = Math.cos(a) * s, y = Math.sin(a) * s; if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); }
                g.closePath(); g.fillStyle = lg; g.fill();
                g.shadowBlur = 0;
                g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = Math.max(1.4, s * 0.05); g.stroke();
                g.strokeStyle = '#ffffff'; g.lineWidth = s * 0.24; g.lineCap = 'round'; g.lineJoin = 'round';
                g.beginPath(); g.moveTo(-s * 0.4, -s * 0.42); g.lineTo(s * 0.4, -s * 0.42); g.lineTo(-s * 0.4, s * 0.42); g.lineTo(s * 0.4, s * 0.42); g.stroke();
                g.fillStyle = '#ffffff'; g.beginPath(); g.arc(s * 0.5, -s * 0.62, s * 0.12, 0, Math.PI * 2); g.fill();
                g.restore();
            };
            function draw() {
                const bg = g.createLinearGradient(0, 0, 0, H);
                bg.addColorStop(0, '#050818'); bg.addColorStop(0.55, '#0a1030'); bg.addColorStop(1, '#120a2e');
                g.fillStyle = bg; g.fillRect(0, 0, W, H);
                g.strokeStyle = 'rgba(99,102,241,.12)'; g.lineWidth = 1;
                for (let y = 140; y < H; y += 36) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
                for (let x = 0; x <= W; x += 36) { g.beginPath(); g.moveTo(x, 140); g.lineTo(x, H); g.stroke(); }
                for (let i = 0; i < 26; i++) {
                    const sx = (i * 97 + 13) % W, sy = (i * 53 + 29 + S.t * (5 + (i % 4) * 3)) % H;
                    g.fillStyle = 'rgba(186,230,253,' + (0.12 + (i % 5) * 0.06) + ')'; g.fillRect(sx, sy, 1.6, 1.6);
                }
                if (!S.started) {
                    g.fillStyle = 'rgba(4,6,18,.72)'; g.fillRect(0, 0, W, H);
                    drawLogo(W / 2, 134, 44);
                    g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.font = '900 34px -apple-system, sans-serif';
                    g.fillText('ZYNK', W / 2, 218);
                    g.fillStyle = '#a5b4fc'; g.font = '800 14px -apple-system, sans-serif';
                    g.fillText('C O R E   P R O T O C O L', W / 2, 242);
                    g.fillStyle = 'rgba(255,255,255,.62)'; g.font = '700 10px -apple-system, sans-serif';
                    g.fillText('OFFICIAL ZYNKOS GAME', W / 2, 264);
                    g.fillStyle = 'rgba(255,255,255,.82)'; g.font = '600 12px -apple-system, sans-serif';
                    g.fillText('Sector ' + LV + ' / ' + (api.levelMax || 15) + ' • ' + SECTOR, W / 2, 306);
                    g.fillStyle = '#c7d2fe'; g.font = '700 13px -apple-system, sans-serif';
                    g.fillText('Tap or press Space to launch the core', W / 2, 336);
                    g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '600 11px -apple-system, sans-serif';
                    g.fillText('Drag, swipe or use arrows to move', W / 2, 358);
                    g.fillText('The core fires on its own', W / 2, 374);
                    return;
                }
                for (const e of S.enemies) {
                    g.save(); g.translate(e.x, e.y);
                    if (e.orb) {
                        g.shadowColor = '#c084fc'; g.shadowBlur = 12;
                        g.fillStyle = '#a855f7'; g.beginPath(); g.arc(0, 0, e.r, 0, Math.PI * 2); g.fill();
                        g.fillStyle = '#f5d0fe'; g.beginPath(); g.arc(-2, -2, e.r * 0.35, 0, Math.PI * 2); g.fill();
                    } else if (e.kind === 'corruptor') {
                        g.rotate(S.t * 1.2); g.shadowColor = '#fb923c'; g.shadowBlur = 14;
                        g.fillStyle = e.hit > 0 ? '#ffffff' : '#f97316'; g.beginPath();
                        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rad = i % 2 ? e.r * 0.72 : e.r, x = Math.cos(a) * rad, y = Math.sin(a) * rad; if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); }
                        g.closePath(); g.fill();
                        g.fillStyle = '#7c2d12'; g.beginPath(); g.arc(0, 0, e.r * 0.36, 0, Math.PI * 2); g.fill();
                    } else if (e.kind === 'glitch') {
                        g.rotate(S.t * 2 + e.ph); g.shadowColor = '#f472b6'; g.shadowBlur = 12;
                        g.fillStyle = e.hit > 0 ? '#ffffff' : '#ec4899'; rr(g, -e.r * 0.8, -e.r * 0.8, e.r * 1.6, e.r * 1.6, 5); g.fill();
                        g.fillStyle = '#fdf2f8'; g.fillRect(-e.r * 0.4, -e.r * 0.16, e.r * 0.8, e.r * 0.32);
                    } else {
                        g.shadowColor = '#f87171'; g.shadowBlur = 10;
                        g.fillStyle = e.hit > 0 ? '#ffffff' : '#ef4444'; g.beginPath(); g.arc(0, 0, e.r, 0, Math.PI * 2); g.fill();
                        g.fillStyle = '#0f172a'; g.beginPath(); g.arc(-3.4, -2, 1.9, 0, Math.PI * 2); g.arc(3.4, -2, 1.9, 0, Math.PI * 2); g.fill();
                    }
                    g.restore();
                }
                if (S.boss && S.boss.hp > 0) {
                    const b = S.boss;
                    g.save(); g.translate(b.x, b.y);
                    g.shadowColor = '#a855f7'; g.shadowBlur = 24;
                    g.strokeStyle = 'rgba(196,181,253,.8)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, b.r + 8 + Math.sin(S.t * 3) * 2, 0, Math.PI * 2); g.stroke();
                    g.rotate(-S.t * 0.8);
                    const bg2 = g.createLinearGradient(-b.r, -b.r, b.r, b.r); bg2.addColorStop(0, '#7c3aed'); bg2.addColorStop(1, '#db2777');
                    g.fillStyle = b.hit > 0 ? '#ffffff' : bg2; g.beginPath();
                    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rad = i % 2 ? b.r * 0.78 : b.r, x = Math.cos(a) * rad, y = Math.sin(a) * rad; if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); }
                    g.closePath(); g.fill();
                    g.rotate(S.t * 0.8); g.shadowBlur = 0;
                    g.fillStyle = '#1e1b4b'; g.beginPath(); g.arc(0, 0, b.r * 0.5, 0, Math.PI * 2); g.fill();
                    g.fillStyle = '#f0abfc'; g.beginPath(); g.arc(-6, -4, 3, 0, Math.PI * 2); g.arc(6, -4, 3, 0, Math.PI * 2); g.fill();
                    g.restore();
                    g.fillStyle = 'rgba(0,0,0,.45)'; rr(g, 60, 60, W - 120, 7, 4); g.fill();
                    g.fillStyle = '#e879f9'; rr(g, 60, 60, Math.max(0, (W - 120) * (b.hp / b.max)), 7, 4); g.fill();
                }
                g.shadowColor = '#67e8f9'; g.shadowBlur = 8; g.fillStyle = '#a5f3fc';
                for (const b of S.bullets) { rr(g, b.x - 2, b.y - 9, 4, 12, 2); g.fill(); }
                g.shadowBlur = 0;
                for (const sh of S.shards) {
                    g.save(); g.translate(sh.x, sh.y); g.rotate(S.t * 2 + sh.ph);
                    g.shadowColor = '#fde047'; g.shadowBlur = 12; g.fillStyle = '#fde047';
                    g.beginPath(); g.moveTo(0, -7); g.lineTo(6, 0); g.lineTo(0, 7); g.lineTo(-6, 0); g.closePath(); g.fill();
                    g.restore();
                }
                g.shadowBlur = 0;
                const blink = S.inv > 0 && Math.floor(S.t * 16) % 2 === 0;
                g.save(); g.translate(S.x, S.y);
                if (!blink) {
                    g.strokeStyle = 'rgba(103,232,249,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 22 + Math.sin(S.t * 4) * 1.6, 0, Math.PI * 2); g.stroke();
                    g.rotate(S.t * 1.6); g.strokeStyle = 'rgba(165,180,252,.65)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 27, 0, Math.PI * 0.9); g.stroke();
                    g.rotate(-S.t * 1.6);
                    g.shadowColor = '#38bdf8'; g.shadowBlur = 18;
                    const pg = g.createLinearGradient(-15, -15, 15, 15); pg.addColorStop(0, '#22d3ee'); pg.addColorStop(1, '#6366f1');
                    g.fillStyle = pg; g.beginPath();
                    for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3, x = Math.cos(a) * 15, y = Math.sin(a) * 15; if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); }
                    g.closePath(); g.fill();
                    g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.4; g.stroke();
                    g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round';
                    g.beginPath(); g.moveTo(-5, -5); g.lineTo(5, -5); g.lineTo(-5, 5); g.lineTo(5, 5); g.stroke();
                }
                g.restore();
                for (const p of S.parts) { g.globalAlpha = Math.max(0, p.life / 0.7); g.fillStyle = p.col; g.fillRect(p.x - 1.6, p.y - 1.6, 3.2, 3.2); }
                g.globalAlpha = 1;
                if (S.flash > 0) { g.fillStyle = 'rgba(248,113,113,' + (S.flash * 0.8) + ')'; g.fillRect(0, 0, W, H); }
                g.fillStyle = 'rgba(4,7,20,.55)'; g.fillRect(0, 0, W, 46);
                g.textAlign = 'left'; g.fillStyle = '#e0f2fe'; g.font = '800 12px -apple-system, sans-serif';
                g.fillText('SECTOR ' + LV + ' / 10 • ' + SECTOR.toUpperCase(), 12, 18);
                g.fillStyle = 'rgba(255,255,255,.16)'; rr(g, 12, 27, W - 24, 8, 4); g.fill();
                const pct = Math.max(0, Math.min(1, BOSS ? (S.boss ? 1 - S.boss.hp / S.boss.max : 0) : S.purged / NEED));
                g.fillStyle = BOSS ? '#e879f9' : '#22d3ee'; rr(g, 12, 27, Math.max(4, (W - 24) * pct), 8, 4); g.fill();
                g.textAlign = 'right'; g.fillStyle = '#fde047'; g.font = '800 12px -apple-system, sans-serif';
                g.fillText('SCORE ' + S.score, W - 12, 18);
                g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '700 11px -apple-system, sans-serif';
                g.fillText(BOSS ? (S.boss ? 'WARDEN ' + Math.ceil(S.boss.hp) + ' / ' + S.boss.max : 'WARDEN INCOMING') : 'PURGED ' + Math.min(S.purged, NEED) + ' / ' + NEED, 12, 54);
                g.textAlign = 'right'; g.fillStyle = '#67e8f9';
                g.fillText('INTEGRITY ' + Math.max(0, S.hp) + ' / 3', W - 12, 54);
            }
        }
    },
    {
        id: 'volt-dove', name: 'Volt Dove', icon: 'fi-rr-dove', tint: '#38bdf8', cat: 'action', levels: 15,
        desc: 'Fly a glowing dove through energy gates. 10 levels. Each level adds gates, narrows the gaps and raises the speed.',
        how: 'Tap the screen or press Space to start. Hold to rise and release to fall. The first 5 gates are slow. After gate 5 the current speeds up. Higher levels add more gates, narrower gaps and more speed.',
        goal: 'pass the gates',
        mount(api) {
            const { c, g } = makeCanvas(api);
            const LV = api.level || 1;
            const TARGET = 5 + Math.floor((LV - 1) * 1.5);
            const BASE = 98 + (LV - 1) * 10;
            const S = { y: H / 2, vy: 0, pipes: [], gates: 0, t: 0, spawn: 0.7, hold: false, started: false, over: false };
            const start = () => {
                if (S.started || S.over) return;
                S.started = true;
                api.setStatus('Hold to rise. Release to fall. Speed rises after gate 5.');
            };
            api.listen(c, 'pointerdown', (e) => { e.preventDefault(); start(); S.hold = true; });
            api.listen(window, 'pointerup', () => { S.hold = false; });
            api.listen(window, 'pointercancel', () => { S.hold = false; });
            api.keys((k, down) => { if (k === ' ' || k === 'ArrowUp' || k === 'w') { if (down) start(); S.hold = down; } });
            api.dpad((d) => { if (d === 'up') { start(); S.hold = true; } }, () => { S.hold = false; });
            api.setStatus('Tap the screen or press Space to start.');
            api.raf((dt) => {
                if (!S.started) { draw(); return; }
                S.t += dt;
                S.vy += (S.hold ? -1600 : 980) * dt;
                S.vy = Math.max(-330, Math.min(440, S.vy));
                S.y += S.vy * dt;
                if (S.y < 14) { S.y = 14; S.vy = 0; }
                if (S.y > H - 14) { S.over = true; draw(); api.lose(S.gates * 10); return; }
                S.spawn -= dt;
                if (S.spawn <= 0) {
                    const gap = Math.max(70, 128 - (LV - 1) * 5) - Math.min(24, S.gates * 4);
                    const gy = 46 + Math.random() * (H - 92 - gap);
                    S.pipes.push({ x: W + 10, gy, gap, passed: false });
                    S.spawn = S.gates < 5 ? 1.5 : 1.2;
                }
                const speed = S.gates < 5 ? BASE : Math.min(360, BASE + 62 + (S.gates - 5) * 12 + (LV - 1) * 10);
                for (const p of S.pipes) {
                    p.x -= speed * dt;
                    if (!p.passed && p.x + 28 < 70) {
                        p.passed = true; S.gates++; api.setScore(S.gates * 10);
                        if (S.gates === 5) api.setStatus('Speed up! Gate 5 passed.');
                        if (S.gates >= TARGET) { S.over = true; draw(); api.win(50 + S.gates * 10 + (LV - 1) * 40); return; }
                    }
                    if (p.x < 90 && p.x + 30 > 56 && (S.y < p.gy + 8 || S.y > p.gy + p.gap - 8)) { S.over = true; draw(); api.lose(S.gates * 10); return; }
                }
                S.pipes = S.pipes.filter(p => p.x > -40);
                draw();
            });
            function draw() {
                const sky = g.createLinearGradient(0, 0, 0, H);
                sky.addColorStop(0, '#071a33'); sky.addColorStop(1, '#0b2c4a');
                g.fillStyle = sky; g.fillRect(0, 0, W, H);
                for (const p of S.pipes) {
                    const grd = g.createLinearGradient(p.x, 0, p.x + 30, 0);
                    grd.addColorStop(0, '#22d3ee'); grd.addColorStop(1, '#6366f1');
                    g.fillStyle = grd;
                    rr(g, p.x, -10, 30, p.gy + 8 + 10, 8); g.fill();
                    rr(g, p.x, p.gy + p.gap - 8, 30, H - (p.gy + p.gap - 8) + 10, 8); g.fill();
                }
                g.save(); g.translate(70, S.y); g.rotate(Math.max(-0.5, Math.min(0.6, S.vy / 520)));
                g.fillStyle = '#e0f2fe'; g.beginPath(); g.ellipse(0, 0, 15, 10, 0, 0, Math.PI * 2); g.fill();
                g.fillStyle = '#38bdf8'; g.beginPath(); g.moveTo(-10, -2); g.lineTo(-24, -10); g.lineTo(-22, 4); g.closePath(); g.fill();
                g.fillStyle = '#0f172a'; g.beginPath(); g.arc(7, -2, 2, 0, Math.PI * 2); g.fill();
                g.restore();
                g.fillStyle = '#fde047'; g.beginPath(); g.arc(70, S.y, 17, 0, Math.PI * 2); g.strokeStyle = 'rgba(253,224,71,.5)'; g.lineWidth = 3; g.stroke();
                g.fillStyle = '#e0f2fe'; g.beginPath(); g.arc(70, S.y, 11, 0, Math.PI * 2); g.fill();
                g.fillStyle = 'rgba(255,255,255,.8)'; g.font = '700 13px -apple-system, sans-serif'; g.textAlign = 'left';
                g.fillText('Level ' + LV + ' • Gates ' + S.gates + ' / ' + TARGET, 14, 26);
                if (!S.started) {
                    g.fillStyle = 'rgba(4,10,22,.72)'; rr(g, 40, H / 2 - 58, W - 80, 116, 18); g.fill();
                    g.textAlign = 'center'; g.fillStyle = '#e0f2fe'; g.font = '800 17px -apple-system, sans-serif';
                    g.fillText('Volt Dove', W / 2, H / 2 - 26);
                    g.font = '700 13px -apple-system, sans-serif'; g.fillStyle = '#93c5fd';
                    g.fillText('Tap the screen', W / 2, H / 2 + 2);
                    g.fillText('or press Space to start', W / 2, H / 2 + 22);
                    g.fillStyle = 'rgba(255,255,255,.65)'; g.font = '600 11px -apple-system, sans-serif';
                    g.fillText('Hold to rise. Release to fall.', W / 2, H / 2 + 44);
                }
            }
        }
    },
    {
        id: 'nova-siege', name: 'Nova Siege', icon: 'fi-rr-space-shuttle', tint: '#a78bfa', cat: 'action', levels: 15,
        desc: 'Slide your ship and blast drones. 10 levels. Each level raises the target score and sends faster drones.',
        how: 'Drag the screen or use the arrow keys to move. The ship fires by itself. Do not let a drone touch the hull. Each level adds points to score and faster drones.',
        goal: 'reach the target score',
        mount(api) {
            const { c, g } = makeCanvas(api);
            const LV = api.level || 1;
            const TARGET = 100 + (LV - 1) * 55;
            const S = { x: W / 2, bullets: [], enemies: [], lives: 3, score: 0, t: 0, spawn: 0.4, shoot: 0, left: false, right: false, dragX: null };
            const move = (e) => { S.dragX = canvasPoint(c, e).x; };
            api.listen(c, 'pointerdown', move); api.listen(c, 'pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') move(e); });
            api.listen(c, 'pointerup', () => { S.dragX = null; });
            api.keys((k, down) => {
                if (k === 'ArrowLeft' || k === 'a') S.left = down;
                if (k === 'ArrowRight' || k === 'd') S.right = down;
            });
            api.dpad((d) => {
                if (d === 'left') S.left = true; if (d === 'right') S.right = true;
                if (d === 'down') { S.left = false; S.right = false; }
            }, () => { S.left = false; S.right = false; });
            api.setStatus('Level ' + LV + ': reach ' + TARGET + ' points. Drag or use arrows.');
            api.raf((dt) => {
                S.t += dt;
                if (S.dragX != null) S.x += (S.dragX - S.x) * Math.min(1, dt * 14);
                if (S.left) S.x -= 330 * dt;
                if (S.right) S.x += 330 * dt;
                S.x = Math.max(22, Math.min(W - 22, S.x));
                S.shoot -= dt;
                if (S.shoot <= 0) { S.bullets.push({ x: S.x, y: H - 46 }); S.shoot = 0.2; }
                S.spawn -= dt;
                if (S.spawn <= 0) { S.enemies.push({ x: 22 + Math.random() * (W - 44), y: -20, r: 15, hp: 1 }); S.spawn = Math.max(0.24, 0.85 - S.t * 0.015 - (LV - 1) * 0.1); }
                S.bullets.forEach(b => { b.y -= 560 * dt; });
                S.bullets = S.bullets.filter(b => b.y > -10);
                for (const e of S.enemies) {
                    e.y += (78 + S.t * 2.5 + (LV - 1) * 22) * dt;
                    e.x += Math.sin(S.t * 2 + e.y * 0.03) * 26 * dt;
                    for (const b of S.bullets) {
                        if (!b.dead && !e.dead && Math.hypot(e.x - b.x, e.y - b.y) < e.r + 4) { e.dead = true; b.dead = true; S.score += 10; api.setScore(S.score); }
                    }
                    if (!e.dead && e.y > H - 38 && Math.abs(e.x - S.x) < 26) { e.dead = true; S.lives--; api.setStatus(`Hull hit! ${S.lives} lives left.`); if (S.lives <= 0) { draw(); api.lose(S.score); return; } }
                    if (!e.dead && e.y > H + 20) e.dead = true;
                }
                S.enemies = S.enemies.filter(e => !e.dead);
                S.bullets = S.bullets.filter(b => !b.dead);
                draw();
                if (S.score >= TARGET) { api.win(S.score + (LV - 1) * 50); return; }
            });
            function draw() {
                const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#12072b'); bg.addColorStop(1, '#05030f');
                g.fillStyle = bg; g.fillRect(0, 0, W, H);
                for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.15 + ((i * 7 + Math.floor(S.t * 20)) % 5) * 0.08) + ')'; g.fillRect((i * 97) % W, (i * 53 + S.t * 30 * (1 + (i % 3))) % H, 2, 2); }
                g.fillStyle = '#67e8f9'; S.bullets.forEach(b => g.fillRect(b.x - 2, b.y, 4, 11));
                S.enemies.forEach(e => { g.fillStyle = '#f472b6'; g.beginPath(); g.arc(e.x, e.y, e.r, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(e.x - 5, e.y - 3, 2.4, 0, Math.PI * 2); g.fill(); });
                g.fillStyle = '#a78bfa'; g.beginPath(); g.moveTo(S.x, H - 62); g.lineTo(S.x - 20, H - 34); g.lineTo(S.x + 20, H - 34); g.closePath(); g.fill();
                g.fillStyle = '#fde047'; g.beginPath(); g.arc(S.x, H - 42, 6, 0, Math.PI * 2); g.fill();
                g.fillStyle = 'rgba(255,255,255,.7)'; g.font = '700 13px -apple-system, sans-serif'; g.textAlign = 'left'; g.fillText('LEVEL ' + LV + ' • HULL ' + Math.max(0, S.lives) + ' / 3', 14, 24);
            }
        }
    },
    {
        id: 'prism-tower', name: 'Prism Tower', icon: 'fi-rr-cube', cat: 'action', tint: '#f472b6', levels: 15,
        desc: 'Drop the sliding prism on the tower. 10 levels. Each level adds more blocks and raises the slide speed.',
        how: 'Tap the screen, press Space or use the pad to drop the moving block. Any part that hangs outside the block below is cut off. The block gets faster as the tower grows.',
        goal: 'build the tower',
        mount(api) {
            const { c, g } = makeCanvas(api);
            const LV = api.level || 1;
            const TARGET = 8 + (LV - 1);
            const baseW = 130;
            const S = { blocks: [{ x: (W - baseW) / 2, w: baseW }], cur: { x: 0, w: baseW, dir: 1, y: 0 }, t: 0 };
            const drop = () => {
                if (S.locked) return;
                const below = S.blocks[S.blocks.length - 1];
                const left = Math.max(S.cur.x, below.x), right = Math.min(S.cur.x + S.cur.w, below.x + below.w);
                if (right - left < 8) { draw(); S.locked = true; api.lose((S.blocks.length - 1) * 10); return; }
                S.blocks.push({ x: left, w: right - left });
                api.setScore((S.blocks.length - 1) * 10);
                if (S.blocks.length > TARGET) { draw(); S.locked = true; api.win(100 + (LV - 1) * 40); return; }
                S.cur = { x: Math.random() < 0.5 ? 0 : W - (right - left), w: right - left, dir: S.cur.dir, y: 0 };
            };
            api.listen(c, 'pointerdown', (e) => { e.preventDefault(); drop(); });
            api.keys((k, down) => { if (down && (k === ' ' || k === 'ArrowDown' || k === 'Enter')) drop(); });
            api.dpad((d) => { if (d === 'up' || d === 'down') drop(); });
            api.setStatus('Tap or press Space to drop the block.');
            api.raf((dt) => {
                S.t += dt;
                const speed = 140 + (LV - 1) * 28 + S.blocks.length * 18;
                S.cur.x += S.cur.dir * speed * dt;
                if (S.cur.x <= 0) { S.cur.x = 0; S.cur.dir = 1; }
                if (S.cur.x + S.cur.w >= W) { S.cur.x = W - S.cur.w; S.cur.dir = -1; }
                draw();
            });
            function draw() {
                const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1b0a2e'); bg.addColorStop(1, '#08040f');
                g.fillStyle = bg; g.fillRect(0, 0, W, H);
                const total = TARGET, bh = Math.max(15, Math.min(42, (H - 100) / (TARGET + 2))), gap = 4, y0 = H - 26;
                S.blocks.forEach((b, i) => {
                    const y = y0 - (i + 1) * (bh + gap);
                    const grd = g.createLinearGradient(b.x, 0, b.x + b.w, 0);
                    grd.addColorStop(0, '#f472b6'); grd.addColorStop(1, '#a855f7');
                    g.fillStyle = grd; rr(g, b.x, y, b.w, bh, 8); g.fill();
                    g.fillStyle = 'rgba(255,255,255,.25)'; rr(g, b.x + 4, y + 4, b.w - 8, 6, 3); g.fill();
                });
                const cy = y0 - (S.blocks.length + 1) * (bh + gap);
                g.fillStyle = '#38bdf8'; rr(g, S.cur.x, cy, S.cur.w, bh, 8); g.fill();
                g.strokeStyle = 'rgba(255,255,255,.35)'; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(0, cy); g.lineTo(W, cy); g.stroke(); g.setLineDash([]);
                g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '700 12px -apple-system, sans-serif'; g.textAlign = 'center';                 g.fillText('Level ' + LV + ' • Blocks ' + Math.min(total, S.blocks.length) + ' / ' + total, W / 2, H - 8);
            }
        }
    },
    {
        id: 'glow-serpent', name: 'Glow Serpent', icon: 'fi-rr-snake', cat: 'action', tint: '#34d399', levels: 15,
        desc: 'Eat the glowing orbs. 10 levels. Each level needs more orbs and makes the snake move faster.',
        how: 'Swipe, use the arrow keys or use the pad to turn. Eat each orb to grow. Do not hit the walls or your own tail. Higher levels make the snake move faster.',
        goal: 'eat the orbs',
        mount(api) {
            const { c, g } = makeCanvas(api);
            const LV = api.level || 1;
            const TARGET = 5 + (LV - 1);
            const N = 15, cell = W / N, top = 40;
            const S = { snake: [{ x: 7, y: 7 }], dir: { x: 1, y: 0 }, next: { x: 1, y: 0 }, food: null, orbs: 0, step: 0, clock: 0 };
            const place = () => { let p; do { p = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) }; } while (S.snake.some(s => s.x === p.x && s.y === p.y)); S.food = p; };
            place();
            const turn = (d) => {
                const map = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
                const nd = map[d]; if (!nd) return;
                if (nd.x === -S.dir.x && nd.y === -S.dir.y) return;
                S.next = nd;
            };
            api.keys((k) => { if (k === 'ArrowUp' || k === 'w') turn('up'); if (k === 'ArrowDown' || k === 's') turn('down'); if (k === 'ArrowLeft' || k === 'a') turn('left'); if (k === 'ArrowRight' || k === 'd') turn('right'); });
            api.swipe(c, turn);
            api.dpad(turn);
            api.setStatus('Swipe, use arrows or the pad.');
            api.raf((dt) => {
                S.clock += dt;
                const every = Math.max(0.07, 0.19 - (LV - 1) * 0.022 - S.orbs * 0.012);
                if (S.clock < every) { draw(); return; }
                S.clock = 0;
                S.dir = S.next;
                const head = { x: S.snake[0].x + S.dir.x, y: S.snake[0].y + S.dir.y };
                if (head.x < 0 || head.y < 0 || head.x >= N || head.y >= N || S.snake.some(s => s.x === head.x && s.y === head.y)) { draw(); api.lose(S.orbs * 20); return; }
                S.snake.unshift(head);
                if (head.x === S.food.x && head.y === S.food.y) {
                    S.orbs++; api.setScore(S.orbs * 20); place();
                    if (S.orbs >= TARGET) { draw(); api.win(100 + (LV - 1) * 40); return; }
                } else S.snake.pop();
                draw();
            });
            function draw() {
                g.fillStyle = '#04140f'; g.fillRect(0, 0, W, H);
                g.fillStyle = 'rgba(52,211,153,.07)';
                for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if ((x + y) % 2 === 0) g.fillRect(x * cell, top + y * cell, cell, cell);
                g.fillStyle = '#fde047'; g.beginPath(); g.arc(S.food.x * cell + cell / 2, top + S.food.y * cell + cell / 2, cell * 0.34, 0, Math.PI * 2); g.fill();
                S.snake.forEach((s, i) => {
                    g.fillStyle = i === 0 ? '#6ee7b7' : 'rgba(52,211,153,' + Math.max(0.35, 1 - i * 0.06) + ')';
                    rr(g, s.x * cell + 2, top + s.y * cell + 2, cell - 4, cell - 4, 5); g.fill();
                });
                g.fillStyle = 'rgba(255,255,255,.65)'; g.font = '700 13px -apple-system, sans-serif'; g.textAlign = 'left'; g.fillText('Level ' + LV + ' • Orbs ' + S.orbs + ' / ' + TARGET, 14, 24);
            }
        }
    },
    {
        id: 'merge-reactor', name: 'Merge Reactor', icon: 'fi-rr-flask', cat: 'puzzle', tint: '#fbbf24', levels: 8,
        desc: 'Slide and merge equal cells. 8 levels. Build a 512 core in level 1 and climb to 65536 by level 8.',
        how: 'Swipe, use the arrow keys or use the pad to slide every tile. Two equal tiles merge into one. The game ends when the board is full and no move is left.',
        goal: 'build the target tile',
        mount(api) {
            const { c, g } = makeCanvas(api);
            const N = 4, pad = 16, top = 56, size = W - pad * 2, cell = (size - 10 * (N - 1)) / N;
            const LV = api.level || 1;
            const TARGET = 512 * Math.pow(2, LV - 1);
            const S = { b: [], score: 0, over: false };
            const COLORS = { 2: '#1e3a5f', 4: '#1d4ed8', 8: '#0e7490', 16: '#0f766e', 32: '#15803d', 64: '#a16207', 128: '#b45309', 256: '#c2410c', 512: '#be123c', 1024: '#7c3aed', 2048: '#facc15', 4096: '#f97316', 8192: '#ec4899', 16384: '#06b6d4', 32768: '#22c55e', 65536: '#ffffff' };
            for (let i = 0; i < 16; i++) S.b.push(0);
            const addTile = () => { const free = []; S.b.forEach((v, i) => { if (!v) free.push(i); }); if (!free.length) return false; const i = free[Math.floor(Math.random() * free.length)]; S.b[i] = Math.random() < 0.9 ? 2 : 4; return true; };
            addTile(); addTile();
            const move = (dir) => {
                if (S.over) return;
                const before = S.b.join(',');
                for (let line = 0; line < 4; line++) {
                    const idx = [];
                    for (let k = 0; k < 4; k++) {
                        let r, cc;
                        if (dir === 'left') { r = line; cc = k; } else if (dir === 'right') { r = line; cc = 3 - k; } else if (dir === 'up') { r = k; cc = line; } else { r = 3 - k; cc = line; }
                        idx.push(r * 4 + cc);
                    }
                    let vals = idx.map(i => S.b[i]).filter(v => v);
                    for (let k = 0; k < vals.length - 1; k++) {
                        if (vals[k] === vals[k + 1]) { vals[k] *= 2; S.score += vals[k]; vals.splice(k + 1, 1); }
                    }
                    while (vals.length < 4) vals.push(0);
                    idx.forEach((i, k) => { S.b[i] = vals[k]; });
                }
                if (S.b.join(',') !== before) { addTile(); api.setScore(S.score); }
                draw();
                if (S.b.includes(TARGET)) { S.over = true; api.win(100 + (LV - 1) * 50 + S.score); return; }
                if (!canMove()) { S.over = true; api.lose(S.score); }
            };
            const canMove = () => {
                if (S.b.includes(0)) return true;
                for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const v = S.b[r * 4 + k]; if (k < 3 && S.b[r * 4 + k + 1] === v) return true; if (r < 3 && S.b[(r + 1) * 4 + k] === v) return true; }
                return false;
            };
            api.keys((k) => { if (k === 'ArrowLeft' || k === 'a') move('left'); if (k === 'ArrowRight' || k === 'd') move('right'); if (k === 'ArrowUp' || k === 'w') move('up'); if (k === 'ArrowDown' || k === 's') move('down'); });
            api.swipe(c, move);
            api.dpad(move);
            api.setStatus('Swipe, use arrows or the pad to slide tiles.');
            draw();
            function draw() {
                g.fillStyle = '#0f1020'; g.fillRect(0, 0, W, H);
                g.fillStyle = 'rgba(255,255,255,.06)'; rr(g, pad - 6, top - 6, size + 12, size + 12, 20); g.fill();
                for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
                    const x = pad + k * (cell + 10), y = top + r * (cell + 10), v = S.b[r * 4 + k];
                    g.fillStyle = v ? (COLORS[v] || '#facc15') : 'rgba(255,255,255,.08)';
                    rr(g, x, y, cell, cell, 12); g.fill();
                    if (v) {
                        g.fillStyle = v <= 4 ? '#e2e8f0' : '#ffffff';
                        g.font = '800 ' + (v >= 32768 ? 15 : v >= 4096 ? 20 : v >= 1024 ? 26 : v >= 128 ? 30 : 36) + 'px -apple-system, sans-serif';
                        g.textAlign = 'center'; g.textBaseline = 'middle';
                        g.fillText(String(v), x + cell / 2, y + cell / 2 + 2);
                        g.textBaseline = 'alphabetic';
                    }
                }
                g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '700 13px -apple-system, sans-serif'; g.textAlign = 'left'; g.fillText('Level ' + LV + ' • Goal: build ' + TARGET, pad, 30);
            }
        }
    },
    {
        id: 'meteor-dodge', name: 'Meteor Dodge', icon: 'fi-rr-meteor', cat: 'action', tint: '#fb7185', levels: 15,
        desc: 'Catch falling stars and dodge meteors. 10 levels. Each level needs more stars and sends faster meteors.',
        how: 'Drag the screen or use the arrow keys to move. Touch a star to collect it. One meteor hit ends the run. Higher levels spawn stars and meteors faster.',
        goal: 'catch the stars',
        mount(api) {
            const { c, g } = makeCanvas(api);
            const LV = api.level || 1;
            const TARGET = 8 + (LV - 1) * 2;
            const S = { x: W / 2, stars: 0, objects: [], t: 0, spawn: 0.3, left: false, right: false, dragX: null };
            const move = (e) => { S.dragX = canvasPoint(c, e).x; };
            api.listen(c, 'pointerdown', move); api.listen(c, 'pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') move(e); });
            api.listen(c, 'pointerup', () => { S.dragX = null; });
            api.keys((k, down) => { if (k === 'ArrowLeft' || k === 'a') S.left = down; if (k === 'ArrowRight' || k === 'd') S.right = down; });
            api.dpad((d) => { if (d === 'left') S.left = true; if (d === 'right') S.right = true; }, () => { S.left = false; S.right = false; });
            api.setStatus('Drag or use arrows to dodge and collect.');
            api.raf((dt) => {
                S.t += dt;
                if (S.dragX != null) S.x += (S.dragX - S.x) * Math.min(1, dt * 16);
                if (S.left) S.x -= 340 * dt; if (S.right) S.x += 340 * dt;
                S.x = Math.max(18, Math.min(W - 18, S.x));
                S.spawn -= dt;
                if (S.spawn <= 0) {
                    const star = Math.random() < 0.35;
                    S.objects.push({ x: 24 + Math.random() * (W - 48), y: -20, star, r: star ? 11 : 16, vy: (star ? 120 : 150) + Math.random() * 80 + S.t * 3 + (LV - 1) * 25 });
                    S.spawn = Math.max(0.16, 0.55 - S.t * 0.012 - (LV - 1) * 0.08);
                }
                for (const o of S.objects) {
                    o.y += o.vy * dt;
                    if (o.dead) continue;
                    if (Math.hypot(o.x - S.x, o.y - 40) < o.r + 16) {
                        o.dead = true;
                        if (o.star) { S.stars++; api.setScore(S.stars * 10); if (S.stars >= TARGET) { draw(); api.win(80 + (LV - 1) * 30); return; } }
                        else { draw(); api.lose(S.stars * 10); return; }
                    }
                    if (o.y > H + 30) o.dead = true;
                }
                S.objects = S.objects.filter(o => !o.dead);
                draw();
            });
            function draw() {
                const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#160b2b'); bg.addColorStop(1, '#07040f');
                g.fillStyle = bg; g.fillRect(0, 0, W, H);
                S.objects.forEach(o => {
                    if (o.star) { g.fillStyle = '#fde047'; g.beginPath(); g.arc(o.x, o.y, o.r, 0, Math.PI * 2); g.fill(); }
                    else { g.fillStyle = '#fb7185'; g.beginPath(); g.arc(o.x, o.y, o.r, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(o.x - 5, o.y - 5, o.r * 0.35, 0, Math.PI * 2); g.fill(); }
                });
                g.fillStyle = '#38bdf8'; g.beginPath(); g.arc(S.x, 40, 16, 0, Math.PI * 2); g.fill();
                g.fillStyle = '#0f172a'; g.beginPath(); g.arc(S.x - 5, 37, 2.4, 0, Math.PI * 2); g.arc(S.x + 5, 37, 2.4, 0, Math.PI * 2); g.fill();
                g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '700 13px -apple-system, sans-serif'; g.textAlign = 'left'; g.fillText('Level ' + LV + ' • Stars ' + S.stars + ' / ' + TARGET, 14, 22);
            }
        }
    },
    {
        id: 'paddle-pulse', name: 'Paddle Pulse', icon: 'fi-rr-block-brick', cat: 'action', tint: '#22d3ee', levels: 15,
        desc: 'Bounce the orb and clear every brick. 10 levels. Each level adds a brick row and speeds up the orb.',
        how: 'Drag the screen or use the arrow keys to move the paddle. Tap or press Space to launch the orb. One missed orb ends the run. Higher levels add brick rows and orb speed.',
        goal: 'clear every brick',
        mount(api) {
            const { c, g } = makeCanvas(api);
            const LV = api.level || 1;
            const ROWS = 4 + (LV - 1);
            const TOTAL = ROWS * 6;
            const S = { px: W / 2, ball: null, bricks: [], left: false, right: false, dragX: null, t: 0, launched: false };
            for (let r = 0; r < ROWS; r++) for (let k = 0; k < 6; k++) S.bricks.push({ x: 14 + k * 56, y: 60 + r * 26, w: 50, h: 18, alive: true, r: r % 4 });
            const BC = ['#f472b6', '#fb923c', '#fde047', '#4ade80'];
            const launch = () => { if (S.launched) return; S.launched = true; const a = (-70 + Math.random() * 40 - 20) * Math.PI / 180; const sp = 300 + Math.min(150, (LV - 1) * 20); S.ball = { x: S.px, y: H - 52, vx: Math.sin(a) * sp, vy: -Math.cos(a) * sp }; };
            const move = (e) => { S.dragX = canvasPoint(c, e).x; launch(); };
            api.listen(c, 'pointerdown', move); api.listen(c, 'pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') move(e); });
            api.listen(c, 'pointerup', () => { S.dragX = null; });
            api.keys((k, down) => { if (k === 'ArrowLeft' || k === 'a') S.left = down; if (k === 'ArrowRight' || k === 'd') S.right = down; if (down && k === ' ') launch(); });
            api.dpad((d) => { if (d === 'left') S.left = true; if (d === 'right') S.right = true; });
            api.setStatus('Level ' + LV + ': clear ' + TOTAL + ' bricks. Drag, use arrows or tap Space to launch.');
            api.raf((dt) => {
                S.t += dt;
                const pw = 76;
                if (S.dragX != null) S.px += (S.dragX - S.px) * Math.min(1, dt * 18);
                if (S.left) S.px -= 340 * dt; if (S.right) S.px += 340 * dt;
                S.px = Math.max(pw / 2, Math.min(W - pw / 2, S.px));
                if (S.ball) {
                    const b = S.ball;
                    b.x += b.vx * dt; b.y += b.vy * dt;
                    if (b.x < 10 || b.x > W - 10) { b.vx *= -1; b.x = Math.max(10, Math.min(W - 10, b.x)); }
                    if (b.y < 12) { b.vy *= -1; b.y = 12; }
                    if (b.vy > 0 && b.y > H - 32 && b.y < H - 8 && Math.abs(b.x - S.px) < pw / 2 + 8) { b.vy = -Math.abs(b.vy) * 1.02; b.vx += (b.x - S.px) * 3; b.y = H - 30; }
                    if (b.y > H + 10) { draw(); api.lose(score()); return; }
                    for (const br of S.bricks) {
                        if (!br.alive) continue;
                        if (b.x > br.x - 6 && b.x < br.x + br.w + 6 && b.y > br.y - 6 && b.y < br.y + br.h + 6) {
                            br.alive = false; b.vy *= -1;
                            const alive = S.bricks.filter(x => x.alive).length;
                            api.setScore(score());
                            if (alive === 0) { draw(); api.win(120 + (LV - 1) * 40); return; }
                            break;
                        }
                    }
                }
                draw();
            });
            const score = () => (S.bricks.filter(b => !b.alive).length) * 5;
            function draw() {
                g.fillStyle = '#06131f'; g.fillRect(0, 0, W, H);
                for (const br of S.bricks) if (br.alive) { g.fillStyle = BC[br.r]; rr(g, br.x, br.y, br.w, br.h, 5); g.fill(); }
                g.fillStyle = '#e2e8f0'; rr(g, S.px - 38, H - 22, 76, 10, 5); g.fill();
                if (S.ball) { g.fillStyle = '#fde047'; g.beginPath(); g.arc(S.ball.x, S.ball.y, 7, 0, Math.PI * 2); g.fill(); }
                else { g.fillStyle = '#fde047'; g.beginPath(); g.arc(S.px, H - 40, 7, 0, Math.PI * 2); g.fill(); }
                g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '700 13px -apple-system, sans-serif'; g.textAlign = 'left'; g.fillText('Level ' + LV + ' • Bricks ' + S.bricks.filter(b => !b.alive).length + ' / ' + TOTAL, 14, 30);
            }
        }
    },
    {
        id: 'sky-hopper', name: 'Sky Hopper', icon: 'fi-rr-rabbit', cat: 'action', tint: '#facc15', levels: 15,
        desc: 'Jump over crystal spikes. 10 levels. Each level needs more jumps and raises the speed.',
        how: 'Tap the screen or press Space to jump. Do not touch a spike. Higher levels add more spikes and raise the speed.',
        goal: 'clear the spikes',
        mount(api) {
            const { c, g } = makeCanvas(api);
            const LV = api.level || 1;
            const TARGET = 10 + (LV - 1) * 2;
            const ground = H - 64;
            const S = { y: 0, vy: 0, obs: [], passed: 0, t: 0, spawn: 0.7, x: 68 };
            const jump = () => { if (S.y >= -0.5) { S.vy = -560; S.y = -1; } };
            api.listen(c, 'pointerdown', (e) => { e.preventDefault(); jump(); });
            api.keys((k, down) => { if (down && (k === ' ' || k === 'ArrowUp' || k === 'w')) jump(); });
            api.dpad((d) => { if (d === 'up') jump(); });
            api.setStatus('Tap or press Space to jump.');
            api.raf((dt) => {
                S.t += dt;
                if (S.y < 0) { S.vy += 1700 * dt; S.y += S.vy * dt; if (S.y >= 0) { S.y = 0; S.vy = 0; } }
                S.spawn -= dt;
                if (S.spawn <= 0) { const n = Math.random() < 0.3 && S.passed >= 3 ? 2 : 1; for (let i = 0; i < n; i++) S.obs.push({ x: W + 20 + i * 58, w: 22, h: 30 + Math.random() * 22, passed: false }); S.spawn = Math.max(0.72, 1.5 - S.passed * 0.05 - (LV - 1) * 0.09); }
                const speed = Math.min(430, 190 + (LV - 1) * 18 + S.passed * 6);
                for (const o of S.obs) {
                    o.x -= speed * dt;
                    if (!o.passed && o.x + o.w < S.x) { o.passed = true; S.passed++; api.setScore(S.passed * 10); if (S.passed >= TARGET) { draw(); api.win(100 + (LV - 1) * 30); return; } }
                    const py = ground + S.y - 34;
                    if (S.x + 18 > o.x && S.x - 18 < o.x + o.w && py + 34 > ground - o.h) { draw(); api.lose(S.passed * 10); return; }
                }
                S.obs = S.obs.filter(o => o.x > -60);
                draw();
            });
            function draw() {
                const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0c1445'); bg.addColorStop(1, '#3b1d5e');
                g.fillStyle = bg; g.fillRect(0, 0, W, H);
                g.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(40 + i * 62, 60 + (i % 3) * 34, 2, 0, Math.PI * 2); g.fill(); }
                g.fillStyle = '#1e1b4b'; g.fillRect(0, ground, W, H - ground);
                g.fillStyle = '#a855f7'; g.fillRect(0, ground, W, 4);
                for (const o of S.obs) { g.fillStyle = '#67e8f9'; g.beginPath(); g.moveTo(o.x, ground); g.lineTo(o.x + o.w / 2, ground - o.h); g.lineTo(o.x + o.w, ground); g.closePath(); g.fill(); }
                const y = ground + S.y;
                g.fillStyle = '#fef3c7'; g.beginPath(); g.ellipse(S.x, y - 20, 17, 15, 0, 0, Math.PI * 2); g.fill();
                g.beginPath(); g.ellipse(S.x - 10, y - 40, 5, 14, -0.2, 0, Math.PI * 2); g.fill();
                g.beginPath(); g.ellipse(S.x + 10, y - 40, 5, 14, 0.2, 0, Math.PI * 2); g.fill();
                g.fillStyle = '#0f172a'; g.beginPath(); g.arc(S.x + 8, y - 23, 2.4, 0, Math.PI * 2); g.fill();
                g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '700 13px -apple-system, sans-serif'; g.textAlign = 'left'; g.fillText('Level ' + LV + ' • Spikes ' + S.passed + ' / ' + TARGET, 14, 24);
            }
        }
    },
    {
        id: 'color-rush', name: 'Color Rush', icon: 'fi-rr-palette', cat: 'puzzle', tint: '#f472b6', levels: 15,
        desc: 'Pick the INK color of the word, not the word itself. 10 levels. Each level needs more correct picks with more colors.',
        how: 'Read the word and tap the button with the color of the ink, not the color the word names. Three wrong picks end the round. Higher levels add more colors and less time.',
        goal: 'match the ink colors',
        mount(api) {
            const LV = api.level || 1;
            const TARGET = 10 + (LV - 1) * 2;
            const TIME = 35 + (LV - 1) * 3;
            const COLORS = [{ n: 'Red', c: '#ef4444' }, { n: 'Green', c: '#22c55e' }, { n: 'Blue', c: '#3b82f6' }, { n: 'Yellow', c: '#eab308' }];
            if (LV >= 2) COLORS.push({ n: 'Purple', c: '#a855f7' }, { n: 'Orange', c: '#f97316' });
            if (LV >= 3) COLORS.push({ n: 'Pink', c: '#ec4899' }, { n: 'Teal', c: '#06b6d4' });
            const S = { right: 0, wrong: 0, ink: null, word: null, lock: false, left: TIME };
            const panel = el('div', 'za-panel');
            panel.innerHTML = '<div class="za-sub" id="cr-timer">' + TIME + 's</div><div class="za-rush-word" id="cr-word">Ready</div><div class="za-opts" id="cr-opts"></div><div class="za-sub" id="cr-msg">Tap the color of the ink. 0 / ' + TARGET + '</div>';
            api.stage.appendChild(panel);
            const opts = panel.querySelector('#cr-opts');
            const pick = (col) => {
                if (S.lock) return;
                if (col.n === S.ink.n) { S.right++; api.setScore(S.right * 10); panel.querySelector('#cr-msg').textContent = 'Correct! ' + S.right + ' / ' + TARGET; if (S.right >= TARGET) { S.lock = true; api.win(100 + (LV - 1) * 40); return; } next(); }
                else { S.wrong++; panel.querySelector('#cr-msg').textContent = 'Wrong ink. You have ' + Math.max(0, 3 - S.wrong) + ' tries left.'; if (S.wrong >= 3) { S.lock = true; api.lose(S.right * 10); return; } }
            };
            COLORS.forEach(col => { const b = el('button', 'za-btn za-color-btn', col.n); b.style.background = col.c; b.onclick = () => pick(col); opts.appendChild(b); });
            const next = () => {
                S.ink = COLORS[Math.floor(Math.random() * COLORS.length)];
                let w; do { w = COLORS[Math.floor(Math.random() * COLORS.length)]; } while (w.n === S.ink.n);
                S.word = w;
                const wEl = panel.querySelector('#cr-word'); wEl.textContent = w.n; wEl.style.color = S.ink.c;
            };
            next();
            api.interval(() => { S.left--; const t = panel.querySelector('#cr-timer'); if (t) t.textContent = S.left + 's'; if (S.left <= 0) { S.lock = true; api.lose(S.right * 10); } }, 1000);
            api.setStatus('Level ' + LV + ': match ' + TARGET + ' ink colors.');
        }
    },
    {
        id: 'reflex-grid', name: 'Reflex Grid', icon: 'fi-rr-bolt', cat: 'puzzle', tint: '#fde047', levels: 15,
        desc: 'Tap each lit tile fast. 10 levels. Each level needs more hits in less time.',
        how: 'Tap the tile that lights up. A new tile lights up after each hit. The run ends when the timer reaches zero. Higher levels need more hits in less time.',
        goal: 'hit the lit tiles',
        mount(api) {
            const LV = api.level || 1;
            const TARGET = 12 + (LV - 1) * 3;
            const TIME = 25 + (LV - 1) * 2;
            const S = { hits: 0, left: TIME, lit: -1, lock: false };
            const panel = el('div', 'za-panel');
            panel.innerHTML = '<div class="za-sub" id="rf-timer">' + TIME + 's left</div><div class="za-grid4x4" id="rf-grid"></div><div class="za-sub" id="rf-msg">Tap the glowing tile. 0 / ' + TARGET + '</div>';
            api.stage.appendChild(panel);
            const grid = panel.querySelector('#rf-grid');
            const tiles = [];
            const light = () => { S.lit = Math.floor(Math.random() * 16); tiles[S.lit].classList.add('lit'); };
            for (let i = 0; i < 16; i++) {
                const b = el('button', 'za-tile');
                b.onclick = () => {
                    if (S.lock || i !== S.lit) return;
                    S.lit = -1; b.classList.remove('lit'); S.hits++; api.setScore(S.hits * 10);
                    panel.querySelector('#rf-msg').textContent = 'Tap the glowing tile. ' + S.hits + ' / ' + TARGET;
                    if (S.hits >= TARGET) { S.lock = true; api.win(120 + (LV - 1) * 40); return; }
                    light();
                };
                tiles.push(b); grid.appendChild(b);
            }
            api.timeout(light, 350);
            api.interval(() => { S.left--; const t = panel.querySelector('#rf-timer'); if (t) t.textContent = S.left + 's left'; if (S.left <= 0) { S.lock = true; api.lose(S.hits * 10); } }, 1000);
            api.setStatus('Level ' + LV + ': tap ' + TARGET + ' lit tiles.');
        }
    },
    {
        id: 'digit-dash', name: 'Digit Dash', icon: 'fi-rr-calculator', cat: 'puzzle', tint: '#60a5fa', levels: 15,
        desc: 'Solve quick math questions. 10 levels. Each level needs more right answers and adds bigger numbers.',
        how: 'Pick the correct answer to each sum. Three wrong answers end the run. Higher levels add multiplication and bigger numbers.',
        goal: 'solve the sums',
        mount(api) {
            const LV = api.level || 1;
            const TARGET = 8 + (LV - 1) * 2;
            const S = { right: 0, wrong: 0, answer: 0, lock: false };
            const panel = el('div', 'za-panel');
            panel.innerHTML = '<div class="za-sub" id="dd-streak">0 / ' + TARGET + ' correct</div><div class="za-big" id="dd-q">—</div><div class="za-opts" id="dd-opts"></div><div class="za-sub" id="dd-msg">Pick the answer.</div>';
            api.stage.appendChild(panel);
            const opts = panel.querySelector('#dd-opts');
            const next = () => {
                const ops = LV === 1 ? ['+', '−'] : ['+', '−', '×']; const op = ops[Math.floor(Math.random() * ops.length)];
                const spread = Math.min(30, 9 + (LV - 1) * 2);
                const a = 2 + Math.floor(Math.random() * (op === '×' ? spread : 24 + spread)), b = 2 + Math.floor(Math.random() * (op === '×' ? spread : 18 + spread));
                S.answer = op === '+' ? a + b : op === '−' ? a - b : a * b;
                panel.querySelector('#dd-q').textContent = a + ' ' + op + ' ' + b + ' = ?';
                const wrongs = new Set();
                while (wrongs.size < 3) { let w = S.answer + (Math.floor(Math.random() * 13) - 6); if (w === S.answer || w < 0) w = S.answer + 2 + Math.floor(Math.random() * 9); if (w !== S.answer) wrongs.add(w); }
                const list = shuffle([S.answer, ...Array.from(wrongs)]);
                opts.innerHTML = '';
                list.forEach(v => { const b = el('button', 'za-btn', String(v)); b.onclick = () => pick(v, b); opts.appendChild(b); });
            };
            const pick = (v, btn) => {
                if (S.lock) return;
                if (v === S.answer) {
                    S.right++; api.setScore(S.right * 10); btn.classList.add('good');
                    panel.querySelector('#dd-streak').textContent = S.right + ' / ' + TARGET + ' correct';
                    if (S.right >= TARGET) { S.lock = true; api.win(100 + (LV - 1) * 40); return; }
                    S.lock = true; api.timeout(() => { S.lock = false; next(); }, 260);
                } else {
                    S.wrong++; btn.classList.add('bad'); btn.disabled = true;
                    panel.querySelector('#dd-msg').textContent = 'Not quite. ' + Math.max(0, 3 - S.wrong) + ' tries left.';
                    if (S.wrong >= 3) { S.lock = true; api.lose(S.right * 10); }
                }
            };
            next();
            api.setStatus('Think fast.');
        }
    },
    {
        id: 'aim-arc', name: 'Aim Arc', icon: 'fi-rr-bullseye', cat: 'puzzle', tint: '#fb923c', levels: 15,
        desc: 'Tap the glowing targets. 10 levels. Each level needs more hits and gives targets less time.',
        how: 'Tap each target before it moves away. A target that vanishes counts as a miss. Three misses end the round. Higher levels give targets less time on screen.',
        goal: 'hit the targets',
        mount(api) {
            const LV = api.level || 1;
            const TARGET = 8 + (LV - 1) * 2;
            const LIFE = Math.max(520, 1500 - (LV - 1) * 115);
            const S = { hits: 0, miss: 0, target: null, lock: false };
            const panel = el('div', 'za-panel');
            panel.innerHTML = '<div class="za-sub" id="aa-msg">Tap the glowing target.</div><div class="za-aim-area" id="aa-area"></div>';
            api.stage.appendChild(panel);
            const area = panel.querySelector('#aa-area');
            const spawn = () => {
                if (S.lock) return;
                if (S.target) { S.target.remove(); S.miss++; panel.querySelector('#aa-msg').textContent = 'Missed! ' + Math.max(0, 3 - S.miss) + ' misses left.'; if (S.miss >= 3) { api.lose(S.hits * 10); return; } }
                const t = el('button', 'za-target', '<i class="fi fi-rr-target"></i>');
                t.style.left = (8 + Math.random() * 76) + '%'; t.style.top = (8 + Math.random() * 72) + '%';
                const born = performance.now();
                t.onclick = () => {
                    if (S.lock || S.target !== t) return;
                    S.hits++; api.setScore(S.hits * 10); api.setStatus(S.hits + ' / ' + TARGET + ' targets hit');
                    S.target.remove(); S.target = null;
                    if (S.hits >= TARGET) { api.win(100 + (LV - 1) * 40); return; }
                    api.timeout(spawn, 280);
                };
                t._born = born; S.target = t; area.appendChild(t);
                api.timeout(() => { if (S.target === t) spawn(); }, LIFE);
            };
            api.timeout(spawn, 300);
            api.setStatus('Quick hands.');
        }
    },
    {
        id: 'echo-pairs', name: 'Echo Pairs', icon: 'fi-rr-game-board-alt', cat: 'puzzle', tint: '#c084fc', levels: 15,
        desc: 'Flip cards and match every pair. 10 levels. Higher levels add more pairs and less time.',
        how: 'Tap two cards to turn them over. If the icons match, the pair stays open. If not, both cards turn back. Find every pair before the timer reaches zero.',
        goal: 'match every pair',
        mount(api) {
            const LV = api.level || 1;
            const PAIRS = Math.min(12, 8 + Math.floor((LV - 1) * 0.5));
            const TIME = Math.max(45, 95 - (LV - 1) * 5);
            const ICONS = ['fi-rr-diamond', 'fi-rr-star', 'fi-rr-heart', 'fi-rr-bell', 'fi-rr-crown', 'fi-rr-gem', 'fi-rr-bulb', 'fi-rr-moon', 'fi-rr-flask', 'fi-rr-rocket-lunch', 'fi-rr-ghost', 'fi-rr-snake'];
            const deck = shuffle(ICONS.slice(0, PAIRS).flatMap(ic => [ic, ic]));
            const S = { open: [], matched: 0, left: TIME, lock: false, moves: 0 };
            const panel = el('div', 'za-panel');
            panel.innerHTML = '<div class="za-sub" id="ep-timer">' + TIME + 's left</div><div class="za-cards" id="ep-grid"></div><div class="za-sub" id="ep-msg">Find the ' + PAIRS + ' matching pairs.</div>';
            api.stage.appendChild(panel);
            const grid = panel.querySelector('#ep-grid');
            const cards = deck.map((icon, i) => {
                const b = el('button', 'za-card', '<span>?</span>');
                b.onclick = () => flip(i);
                grid.appendChild(b);
                return { el: b, icon, done: false };
            });
            function flip(i) {
                if (S.lock) return;
                const card = cards[i];
                if (card.done || S.open.includes(i) || S.open.length >= 2) return;
                card.el.classList.add('open'); card.el.innerHTML = '<i class="fi ' + card.icon + '"></i>';
                S.open.push(i);
                if (S.open.length === 2) {
                    S.moves++;
                    const [a, b] = S.open;
                    if (cards[a].icon === cards[b].icon) {
                        cards[a].done = cards[b].done = true; cards[a].el.classList.add('done'); cards[b].el.classList.add('done');
                        S.open = []; S.matched++; api.setScore(S.matched * 10);
                        panel.querySelector('#ep-msg').textContent = 'Pairs ' + S.matched + ' / ' + PAIRS + '. Moves ' + S.moves + '.';
                        if (S.matched >= PAIRS) { S.lock = true; api.win(60 + S.left + (LV - 1) * 20); }
                    } else {
                        S.lock = true;
                        api.timeout(() => {
                            cards[a].el.classList.remove('open'); cards[a].el.innerHTML = '<span>?</span>';
                            cards[b].el.classList.remove('open'); cards[b].el.innerHTML = '<span>?</span>';
                            S.open = []; S.lock = false;
                        }, 650);
                    }
                }
            }
            api.interval(() => { S.left--; const t = panel.querySelector('#ep-timer'); if (t) t.textContent = S.left + 's left'; if (S.left <= 0) { S.lock = true; api.lose(S.matched * 10); } }, 1000);
            api.setStatus('Level ' + LV + ': find ' + PAIRS + ' pairs in ' + TIME + ' seconds.');
        }
    },
    {
        id: 'glyph-trap', name: 'Glyph Trap', icon: 'fi-rr-text', cat: 'puzzle', tint: '#f97316', levels: 15,
        desc: 'Guess the hidden word from its hint. 10 levels. Higher levels add more words and fewer misses.',
        how: 'Read the hint and tap letters to reveal the word. Each wrong letter uses one miss. The round ends when the misses run out. Higher levels add more words and fewer misses.',
        goal: 'guess the words',
        mount(api) {
            const WORDS = [
                { w: 'ORBIT', h: 'The path of a moon or satellite' }, { w: 'PRISM', h: 'Glass that splits light into colors' },
                { w: 'QUARTZ', h: 'A common crystal in watches' }, { w: 'NEBULA', h: 'A cloud of gas and dust in space' },
                { w: 'PIXEL', h: 'A tiny dot on a screen' }, { w: 'CIPHER', h: 'A secret code' },
                { w: 'VOLCANO', h: 'A mountain that can erupt' }, { w: 'GLACIER', h: 'A slow river of ice' },
                { w: 'COMPASS', h: 'A tool that points north' }, { w: 'LANTERN', h: 'A portable light in a case' }
            ];
            const LV = api.level || 1;
            const ROUNDS = LV;
            const MISSES = Math.max(3, 6 - Math.floor((LV - 1) / 2));
            let pickW = WORDS[Math.floor(Math.random() * WORDS.length)];
            const S = { wrong: 0, guessed: new Set(), over: false, round: 1 };
            const panel = el('div', 'za-panel');
            panel.innerHTML = '<div class="za-sub" id="gt-hint"></div><div class="za-word" id="gt-word"></div><div class="za-sub" id="gt-lives"></div><div class="za-letters" id="gt-letters"></div>';
            api.stage.appendChild(panel);
            const wordEl = panel.querySelector('#gt-word');
            const hintEl = panel.querySelector('#gt-hint');
            const lives = panel.querySelector('#gt-lives');
            const letters = panel.querySelector('#gt-letters');
            const drawWord = () => { wordEl.textContent = pickW.w.split('').map(ch => S.guessed.has(ch) ? ch : '_').join(' '); };
            const drawLabels = () => { hintEl.textContent = 'Word ' + S.round + ' / ' + ROUNDS + ' • Hint: ' + pickW.h; lives.textContent = (MISSES - S.wrong) + ' misses left'; };
            const buttons = [];
            const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
            const load = () => {
                S.guessed = new Set(); S.wrong = 0;
                buttons.forEach(b => { b.disabled = false; b.classList.remove('good', 'bad'); });
                drawWord(); drawLabels();
                api.setStatus('Word ' + S.round + ' / ' + ROUNDS + '. Pick letters to reveal the word.');
            };
            alpha.forEach(ch => {
                const b = el('button', 'za-btn za-letter', ch);
                b.onclick = () => {
                    if (S.over || S.guessed.has(ch) || b.disabled) return;
                    S.guessed.add(ch); b.disabled = true;
                    if (pickW.w.includes(ch)) {
                        b.classList.add('good'); drawWord();
                        if (pickW.w.split('').every(c => S.guessed.has(c))) {
                            api.setScore(S.round * 60);
                            if (S.round >= ROUNDS) { S.over = true; api.win(60 * ROUNDS + (LV - 1) * 20); return; }
                            S.round++;
                            pickW = WORDS[Math.floor(Math.random() * WORDS.length)];
                            load();
                        }
                    } else {
                        b.classList.add('bad'); S.wrong++; drawLabels();
                        if (S.wrong >= MISSES) { S.over = true; drawWord(); api.lose((S.round - 1) * 60); }
                    }
                };
                buttons.push(b); letters.appendChild(b);
            });
            load();
        }
    },
    {
        id: 'minefield-zero', name: 'Minefield Zero', icon: 'fi-rr-bomb', cat: 'puzzle', tint: '#94a3b8', levels: 15,
        desc: 'Open every safe cell on the 8x8 field. 10 levels. Each level hides more mines, from 10 up to 28.',
        how: 'Tap a cell to open it. The first tap is always safe. Numbers show how many mines touch that cell. Use Flag mode to mark a mine. One mine ends the game.',
        goal: 'clear the field',
        mount(api) {
            const N = 8, LV = api.level || 1, MINES = 10 + (LV - 1) * 2;
            const S = { cells: [], started: false, openCount: 0, flagMode: false, over: false };
            for (let i = 0; i < N * N; i++) S.cells.push({ mine: false, open: false, flag: false, n: 0 });
            const panel = el('div', 'za-panel');
            panel.innerHTML = '<div class="za-row"><button class="za-btn" id="mf-flag">Flag mode: Off</button><span class="za-sub" id="mf-count">Mines: ' + MINES + '</span></div><div class="za-mines" id="mf-grid"></div>';
            api.stage.appendChild(panel);
            const grid = panel.querySelector('#mf-grid');
            const flagBtn = panel.querySelector('#mf-flag');
            flagBtn.onclick = () => { S.flagMode = !S.flagMode; flagBtn.textContent = 'Flag mode: ' + (S.flagMode ? 'On' : 'Off'); flagBtn.classList.toggle('sel', S.flagMode); };
            const nb = (i) => { const r = Math.floor(i / N), c = i % N; const out = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; const rr2 = r + dr, cc = c + dc; if (rr2 >= 0 && rr2 < N && cc >= 0 && cc < N) out.push(rr2 * N + cc); } return out; };
            const plant = (safe) => {
                const banned = new Set([safe, ...nb(safe)]); let placed = 0;
                while (placed < MINES) { const i = Math.floor(Math.random() * N * N); if (banned.has(i) || S.cells[i].mine) continue; S.cells[i].mine = true; placed++; }
                S.cells.forEach((c, i) => { c.n = nb(i).filter(j => S.cells[j].mine).length; });
                S.started = true;
            };
            const reveal = (i) => {
                const c = S.cells[i]; if (c.open || c.flag) return;
                c.open = true; S.openCount++;
                if (c.mine) { S.over = true; S.cells.forEach(x => { if (x.mine) x.open = true; }); api.setScore(0); render(true); api.lose(0); return; }
                if (c.n === 0) nb(i).forEach(j => { if (!S.cells[j].open) reveal(j); });
            };
            const render = (boom) => {
                grid.innerHTML = '';
                S.cells.forEach((c, i) => {
                    const b = el('button', 'za-mcell');
                    if (c.open) { b.classList.add('open'); b.innerHTML = c.mine ? '<i class="fi fi-rr-burst"></i>' : (c.n ? '<span class="mn' + c.n + '">' + c.n + '</span>' : ''); }
                    else if (c.flag) { b.classList.add('flag'); b.innerHTML = '<i class="fi fi-rr-flag"></i>'; }
                    if (boom && c.mine && !c.flag) b.classList.add('boom');
                    b.onclick = () => {
                        if (S.over) return;
                        if (S.flagMode) { if (!c.open) { c.flag = !c.flag; render(); } return; }
                        if (!S.started) plant(i);
                        if (c.open || c.flag) return;
                        reveal(i);
                        if (!S.over) { api.setScore(S.openCount * 5); render(); if (S.openCount >= N * N - MINES) { S.over = true; api.win(100 + (LV - 1) * 30); } }
                    };
                    grid.appendChild(b);
                });
            };
            render();
            api.setStatus('Level ' + LV + ': ' + MINES + ' mines. First tap is always safe. Use flag mode to mark mines.');
        }
    },
    {
        id: 'triple-grid', name: 'Triple Grid', icon: 'fi-rr-grid', cat: 'board', tint: '#2dd4bf', levels: 15,
        desc: 'Play tic-tac-toe against the Arcade CPU. 10 levels. Each level needs one more round passed without a CPU win.',
        how: 'Tap a square to place X. The CPU is O. A win or a draw passes the round. A CPU win ends the level. Pass every round to clear the level.',
        goal: 'pass the rounds',
        mount(api) {
            const LV = api.level || 1;
            const ROUNDS = LV;
            const S = { b: Array(9).fill(''), over: false, lock: false, done: 0 };
            const panel = el('div', 'za-panel');
            panel.innerHTML = '<div class="za-sub" id="tg-msg">Round 1 of ' + ROUNDS + '. You are X. Tap a square.</div><div class="za-grid3" id="tg-grid"></div>';
            api.stage.appendChild(panel);
            const grid = panel.querySelector('#tg-grid');
            const msg = panel.querySelector('#tg-msg');
            const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
            const winner = (b) => { for (const [a, c, d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a]; return b.every(Boolean) ? 'draw' : ''; };
            const mm = (b, me, depth) => {
                const w = winner(b); if (w === 'X') return 10 - depth; if (w === 'O') return depth - 10; if (w === 'draw') return 0;
                const scores = [];
                for (let i = 0; i < 9; i++) if (!b[i]) { b[i] = me; scores.push(mm(b, me === 'X' ? 'O' : 'X', depth + 1)); b[i] = ''; }
                return me === 'X' ? Math.max(...scores) : Math.min(...scores);
            };
            const cpuMove = () => {
                let best = Infinity, pick = -1;
                for (let i = 0; i < 9; i++) if (!S.b[i]) { S.b[i] = 'O'; const sc = mm(S.b, 'X', 0); S.b[i] = ''; if (sc < best) { best = sc; pick = i; } }
                return pick;
            };
            const render = () => {
                grid.innerHTML = '';
                S.b.forEach((v, i) => { const b = el('button', 'za-ttt' + (v === 'X' ? ' x' : v === 'O' ? ' o' : ''), v); b.onclick = () => play(i); grid.appendChild(b); });
            };
            const passRound = (label) => {
                S.done++;
                S.over = true;
                api.setScore(S.done * 50);
                if (S.done >= ROUNDS) { api.setStatus(label + ' Level clear.'); api.win(S.done * 50 + (LV - 1) * 20); return; }
                S.b = Array(9).fill(''); S.over = false; S.lock = false;
                render();
                msg.textContent = 'Round ' + S.done + ' passed. Round ' + (S.done + 1) + ' of ' + ROUNDS + '. You are X.';
            };
            const play = (i) => {
                if (S.over || S.lock || S.b[i]) return;
                S.b[i] = 'X'; render();
                let w = winner(S.b);
                if (w === 'X') { passRound('You won.'); return; }
                if (w === 'draw') { passRound('Draw.'); return; }
                S.lock = true; msg.textContent = 'CPU is thinking...';
                api.timeout(() => {
                    const m = cpuMove(); if (m >= 0) S.b[m] = 'O'; render();
                    w = winner(S.b);
                    if (w === 'O') { S.over = true; api.lose(S.done * 50); return; }
                    if (w === 'draw') { passRound('Draw.'); return; }
                    S.lock = false; msg.textContent = 'Your turn.';
                }, 320);
            };
            render();
            api.setStatus('You are X. Pass ' + ROUNDS + ' round' + (ROUNDS === 1 ? '' : 's') + '.');
        }
    },
    {
        id: 'lumen-flip', name: 'Lumen Flip', icon: 'fi-rr-bulb', cat: 'puzzle', tint: '#fbbf24', levels: 15,
        desc: 'Tap lamps to flip them and their neighbors. 10 levels. Higher levels grow the grid from 4x4 up to 6x6 and scramble it more.',
        how: 'Tap a lamp to flip it and the lamps above, below, left and right of it. Turn every lamp off to win. Higher levels scramble the board more and grow the grid.',
        goal: 'turn every lamp off',
        mount(api) {
            const LV = api.level || 1;
            const N = LV >= 7 ? 6 : LV >= 4 ? 5 : 4;
            const SCRAMBLE = 8 + LV * 3;
            const S = { on: Array(N * N).fill(false), moves: 0, over: false };
            const toggle = (i) => { const r = Math.floor(i / N), c = i % N; [[0,0],[1,0],[-1,0],[0,1],[0,-1]].forEach(([dr, dc]) => { const rr2 = r + dr, cc = c + dc; if (rr2 >= 0 && rr2 < N && cc >= 0 && cc < N) S.on[rr2 * N + cc] = !S.on[rr2 * N + cc]; }); };
            for (let k = 0; k < SCRAMBLE; k++) toggle(Math.floor(Math.random() * N * N));
            if (S.on.every(v => !v)) toggle(5);
            const panel = el('div', 'za-panel');
            panel.innerHTML = '<div class="za-sub" id="lf-msg">Turn every lamp off. Moves: 0</div><div class="za-grid4" id="lf-grid"></div>';
            api.stage.appendChild(panel);
            const grid = panel.querySelector('#lf-grid');
            grid.style.maxWidth = N >= 5 ? '330px' : '';
            grid.style.gridTemplateColumns = 'repeat(' + N + ', 1fr)';
            const render = () => {
                grid.innerHTML = '';
                S.on.forEach((v, i) => {
                    const b = el('button', 'za-lamp' + (v ? ' on' : ''), v ? '<i class="fi fi-rr-bulb"></i>' : '');
                    b.onclick = () => {
                        if (S.over) return;
                        S.moves++; toggle(i); render();
                        panel.querySelector('#lf-msg').textContent = 'Turn every lamp off. Moves: ' + S.moves;
                        if (S.on.every(x => !x)) { S.over = true; api.setScore(80); api.win(80 + (LV - 1) * 30 - Math.min(30, S.moves)); }
                    };
                    grid.appendChild(b);
                });
            };
            render();
            api.setStatus('Level ' + LV + ': ' + N + 'x' + N + ' lamps. Each tap flips a cross of five lamps.');
        }
    },
    {
        id: 'line-forge', name: 'Line Forge', icon: 'fi-rr-circle', cat: 'board', tint: '#f87171', levels: 15,
        desc: 'Drop discs and connect four before the Arcade CPU. 10 levels. Higher levels make the CPU think deeper and plan more moves.',
        how: 'Tap a column to drop your red disc. The CPU plays yellow. Connect four in a row to win. A draw on a full board also passes. A CPU win ends the level.',
        goal: 'connect 4',
        mount(api) {
            const LV = api.level || 1;
            const DEPTH = Math.min(4, 1 + Math.floor((LV - 1) / 2));
            const R = 6, C = 7, S = { b: Array.from({ length: R }, () => Array(C).fill(0)), over: false, lock: false };
            const panel = el('div', 'za-panel');
            panel.innerHTML = '<div class="za-sub" id="lf2-msg">You are red. Tap a column.</div><div class="za-c4-cols" id="c4-cols"></div><div class="za-c4" id="c4-grid"></div>';
            api.stage.appendChild(panel);
            const colsBox = panel.querySelector('#c4-cols'), grid = panel.querySelector('#c4-grid'), msg = panel.querySelector('#lf2-msg');
            const drop = (b, col, p) => { for (let r = R - 1; r >= 0; r--) if (!b[r][col]) { b[r][col] = p; return r; } return -1; };
            const winAt = (b, r, c, p) => { for (const [dr, dc] of [[0,1],[1,0],[1,1],[1,-1]]) { let n = 1; for (const s of [1, -1]) { let rr2 = r + dr * s, cc = c + dc * s; while (rr2 >= 0 && rr2 < R && cc >= 0 && cc < C && b[rr2][cc] === p) { n++; rr2 += dr * s; cc += dc * s; } } if (n >= 4) return true; } return false; };
            const anyWin = (b, p) => { for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (b[r][c] === p && winAt(b, r, c, p)) return true; return false; };
            const valid = (b) => { const out = []; for (let c = 0; c < C; c++) if (!b[0][c]) out.push(c); return out; };
            const evalB = (b) => {
                let sc = 0;
                const windows = [];
                for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
                    if (c + 3 < C) windows.push([b[r][c], b[r][c+1], b[r][c+2], b[r][c+3]]);
                    if (r + 3 < R) windows.push([b[r][c], b[r+1][c], b[r+2][c], b[r+3][c]]);
                    if (r + 3 < R && c + 3 < C) windows.push([b[r][c], b[r+1][c+1], b[r+2][c+2], b[r+3][c+3]]);
                    if (r + 3 < R && c - 3 >= 0) windows.push([b[r][c], b[r+1][c-1], b[r+2][c-2], b[r+3][c-3]]);
                }
                for (const w of windows) { const me = w.filter(v => v === 2).length, op = w.filter(v => v === 1).length; if (me && !op) sc += [0, 2, 8, 30, 10000][me]; if (op && !me) sc -= [0, 3, 10, 40, 10000][op]; }
                for (let r = 0; r < R; r++) if (b[r][3] === 2) sc += 3; else if (b[r][3] === 1) sc -= 3;
                return sc;
            };
            const search = (b, depth, alpha, beta, max) => {
                const v = valid(b);
                const terminal = anyWin(b, 2) || anyWin(b, 1) || !v.length;
                if (depth === 0 || terminal) return evalB(b);
                if (max) { let best = -Infinity; for (const c of [3,2,4,1,5,0,6]) { if (!v.includes(c)) continue; const r = drop(b, c, 2); const sc = search(b, depth - 1, alpha, beta, false); b[r][c] = 0; if (sc > best) best = sc; alpha = Math.max(alpha, best); if (alpha >= beta) break; } return best; }
                let best = Infinity; for (const c of [3,2,4,1,5,0,6]) { if (!v.includes(c)) continue; const r = drop(b, c, 1); const sc = search(b, depth - 1, alpha, beta, true); b[r][c] = 0; if (sc < best) best = sc; beta = Math.min(beta, best); if (alpha >= beta) break; } return best;
            };
            const cpu = () => {
                let pick = valid(S.b)[0], best = -Infinity;
                for (const c of [3,2,4,1,5,0,6]) { if (S.b[0][c]) continue; const r = drop(S.b, c, 2); const sc = search(S.b, DEPTH, -Infinity, Infinity, false); S.b[r][c] = 0; if (sc > best) { best = sc; pick = c; } }
                return pick;
            };
            const render = () => {
                colsBox.innerHTML = '';
                for (let c = 0; c < C; c++) { const b = el('button', 'za-c4-col', '▼'); b.onclick = () => play(c); colsBox.appendChild(b); }
                grid.innerHTML = '';
                for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) grid.appendChild(el('div', 'za-c4-cell' + (S.b[r][c] === 1 ? ' p' : S.b[r][c] === 2 ? ' a' : '')));
            };
            const play = (c) => {
                if (S.over || S.lock || S.b[0][c]) return;
                let r = drop(S.b, c, 1); render();
                if (winAt(S.b, r, c, 1)) { S.over = true; api.setScore(100); api.win(100 + (LV - 1) * 40); return; }
                if (!valid(S.b).length) { S.over = true; api.setScore(50); api.setStatus('Draw. A draw counts as passed.'); api.win(50 + (LV - 1) * 20); return; }
                S.lock = true; msg.textContent = 'CPU is thinking...';
                api.timeout(() => {
                    const cc = cpu(); r = drop(S.b, cc, 2); render();
                    if (winAt(S.b, r, cc, 2)) { S.over = true; api.lose(0); return; }
                    if (!valid(S.b).length) { S.over = true; api.setScore(50); api.setStatus('Draw. A draw counts as passed.'); api.win(50 + (LV - 1) * 20); return; }
                    S.lock = false; msg.textContent = 'Your turn.';
                }, 300);
            };
            render();
            api.setStatus('You are red.');
        }
    },
    {
        id: 'crown-gambit', name: 'Crown Gambit', icon: 'fi-rr-chess-knight', cat: 'board', tint: '#eab308', levels: 15,
        desc: 'Play chess against the Arcade AI. 10 levels. Higher levels give the AI a deeper search. Checkmate wins. A stalemate draw passes.',
        how: 'Tap a white piece, then tap a green square to move. The AI plays black. Checkmate the AI king to win. A stalemate also passes. A loss ends the level.',
        goal: 'checkmate or draw',
        mount(api) {
            const START = [
                'r','n','b','q','k','b','n','r',
                'p','p','p','p','p','p','p','p',
                null,null,null,null,null,null,null,null,
                null,null,null,null,null,null,null,null,
                null,null,null,null,null,null,null,null,
                null,null,null,null,null,null,null,null,
                'P','P','P','P','P','P','P','P',
                'R','N','B','Q','K','B','N','R'
            ];
            const GLYPH = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙', k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
            const VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
            const isW = p => p && p === p.toUpperCase();
            const LV = api.level || 1;
            const DEPTH = Math.min(3, 1 + Math.floor((LV - 1) / 3));
            const S = { b: START.slice(), sel: -1, legal: [], turn: 'w', over: false, lock: false, last: null };
            function movesFrom(b, sq) {
                const p = b[sq]; if (!p) return [];
                const white = isW(p), t = p.toUpperCase(), r = Math.floor(sq / 8), c = sq % 8, out = [];
                const push = (rr2, cc) => { if (rr2 < 0 || rr2 > 7 || cc < 0 || cc > 7) return false; const q = b[rr2 * 8 + cc]; if (q && isW(q) === white) return false; out.push(rr2 * 8 + cc); return !q; };
                if (t === 'P') { const d = white ? -1 : 1, st = white ? 6 : 1; if (r + d >= 0 && r + d <= 7 && !b[(r + d) * 8 + c]) { out.push((r + d) * 8 + c); if (r === st && !b[(r + 2 * d) * 8 + c]) out.push((r + 2 * d) * 8 + c); } for (const cc of [c - 1, c + 1]) { const rr2 = r + d; if (rr2 < 0 || rr2 > 7 || cc < 0 || cc > 7) continue; const q = b[rr2 * 8 + cc]; if (q && isW(q) !== white) out.push(rr2 * 8 + cc); } return out; }
                if (t === 'N') { [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]].forEach(([dr, dc]) => { const rr2 = r + dr, cc = c + dc; if (rr2 >= 0 && rr2 < 8 && cc >= 0 && cc < 8) { const q = b[rr2 * 8 + cc]; if (!q || isW(q) !== white) out.push(rr2 * 8 + cc); } }); return out; }
                const dirs = t === 'B' ? [[-1,-1],[-1,1],[1,-1],[1,1]] : t === 'R' ? [[-1,0],[1,0],[0,-1],[0,1]] : [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]];
                for (const [dr, dc] of dirs) { let rr2 = r + dr, cc = c + dc; while (push(rr2, cc)) { rr2 += dr; cc += dc; } }
                return out;
            }
            function attacked(b, sq, byWhite) {
                const r = Math.floor(sq / 8), c = sq % 8;
                const opp = q => q && isW(q) === byWhite;
                const pd = byWhite ? 1 : -1;
                for (const cc of [c - 1, c + 1]) { const rr2 = r + pd; if (rr2 >= 0 && rr2 < 8 && cc >= 0 && cc < 8) { const q = b[rr2 * 8 + cc]; if (q && isW(q) === byWhite && q.toUpperCase() === 'P') return true; } }
                for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) { const rr2 = r + dr, cc = c + dc; if (rr2 >= 0 && rr2 < 8 && cc >= 0 && cc < 8) { const q = b[rr2 * 8 + cc]; if (q && isW(q) === byWhite && q.toUpperCase() === 'N') return true; } }
                for (const [dr, dc] of [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]]) {
                    let rr2 = r + dr, cc = c + dc, step = 1;
                    while (rr2 >= 0 && rr2 < 8 && cc >= 0 && cc < 8) {
                        const q = b[rr2 * 8 + cc];
                        if (q) { if (isW(q) === byWhite) { const u = q.toUpperCase(); if (u === 'K' && step === 1) return true; if (dr && dc ? (u === 'B' || u === 'Q') : (u === 'R' || u === 'Q')) return true; } break; }
                        rr2 += dr; cc += dc; step++;
                    }
                }
                return false;
            }
            function legalMoves(b, white) {
                const out = [];
                for (let s = 0; s < 64; s++) {
                    const p = b[s]; if (!p || isW(p) !== white) continue;
                    for (const t of movesFrom(b, s)) {
                        const nb = b.slice(); nb[t] = p; nb[s] = null;
                        if (p.toUpperCase() === 'P' && (t < 8 || t >= 56)) nb[t] = white ? 'Q' : 'q';
                        const ks = nb.indexOf(white ? 'K' : 'k');
                        if (ks >= 0 && !attacked(nb, ks, !white)) out.push([s, t]);
                    }
                }
                return out;
            }
            const evalB = (b) => { let e = 0; for (const p of b) { if (p) e += isW(p) ? VAL[p.toUpperCase()] : -VAL[p.toUpperCase()]; } return e; };
            function search(b, white, depth, alpha, beta) {
                const ms = legalMoves(b, white);
                if (!ms.length) { const ks = b.indexOf(white ? 'K' : 'k'); return ks >= 0 && attacked(b, ks, !white) ? (white ? -99999 - depth : 99999 + depth) : 0; }
                if (depth === 0) return evalB(b);
                ms.sort((a, c) => (b[c[1]] ? VAL[b[c[1]].toUpperCase()] : 0) - (b[a[1]] ? VAL[b[a[1]].toUpperCase()] : 0));
                if (white) { let best = -Infinity; for (const [s, t] of ms) { const nb = b.slice(), p = nb[s]; nb[t] = (p.toUpperCase() === 'P' && (t < 8 || t >= 56)) ? 'Q' : p; nb[s] = null; const sc = search(nb, false, depth - 1, alpha, beta); if (sc > best) best = sc; if (best > alpha) alpha = best; if (alpha >= beta) break; } return best; }
                let best = Infinity; for (const [s, t] of ms) { const nb = b.slice(), p = nb[s]; nb[t] = (p.toUpperCase() === 'P' && (t < 8 || t >= 56)) ? 'q' : p; nb[s] = null; const sc = search(nb, true, depth - 1, alpha, beta); if (sc < best) best = sc; if (best < beta) beta = best; if (alpha >= beta) break; } return best;
            }
            function applyMove(b, s, t, white) { const p = b[s]; b[t] = (p.toUpperCase() === 'P' && (t < 8 || t >= 56)) ? (white ? 'Q' : 'q') : p; b[s] = null; }
            const panel = el('div', 'za-panel');
            panel.innerHTML = '<div class="za-sub" id="cg-msg">You are White. Tap a piece, then a green square.</div><div class="za-board8" id="cg-board"></div>';
            api.stage.appendChild(panel);
            const boardEl = panel.querySelector('#cg-board'), msg = panel.querySelector('#cg-msg');
            const render = () => {
                boardEl.innerHTML = '';
                S.b.forEach((p, i) => {
                    const r = Math.floor(i / 8), c = i % 8;
                    const sq = el('button', 'za-sq ' + ((r + c) % 2 ? 'dark' : 'light') + (i === S.sel ? ' sel' : '') + (S.last && (S.last[0] === i || S.last[1] === i) ? ' last' : '') + (S.legal.some(m => m[1] === i) ? ' move' : ''));
                    if (p) { sq.textContent = GLYPH[p]; sq.classList.add(isW(p) ? 'wp' : 'bp'); }
                    sq.onclick = () => clickSq(i);
                    boardEl.appendChild(sq);
                });
            };
            const endCheck = (forWhite) => {
                const ms = legalMoves(S.b, forWhite);
                if (ms.length) return false;
                const ks = S.b.indexOf(forWhite ? 'K' : 'k');
                const inChk = ks >= 0 && attacked(S.b, ks, !forWhite);
                S.over = true;
                if (!inChk) { api.setScore(50); api.setStatus('Stalemate. A draw counts as passed.'); S.turn = ''; render(); api.win(50 + (LV - 1) * 20); return true; }
                if (forWhite) { S.turn = ''; render(); api.lose(0); } else { S.turn = ''; render(); api.setScore(100); api.win(100 + (LV - 1) * 40); }
                return true;
            };
            const cpuTurn = () => {
                if (S.over) return;
                const ms = legalMoves(S.b, false);
                if (!ms.length) { endCheck(false); return; }
                ms.sort((a, c) => (S.b[c[1]] ? VAL[S.b[c[1]].toUpperCase()] : 0) - (S.b[a[1]] ? VAL[S.b[a[1]].toUpperCase()] : 0));
                let best = null, bs = Infinity;
                for (const [s, t] of ms) {
                    const nb = S.b.slice(); applyMove(nb, s, t, false);
                    const sc = search(nb, true, DEPTH, -Infinity, Infinity) + Math.random() * 6;
                    if (sc < bs) { bs = sc; best = [s, t]; }
                }
                applyMove(S.b, best[0], best[1], false); S.last = best; render();
                if (endCheck(true)) return;
                S.turn = 'w'; S.lock = false; msg.textContent = 'Your turn.';
            };
            const clickSq = (i) => {
                if (S.over || S.lock || S.turn !== 'w') return;
                const hit = S.legal.find(m => m[0] === S.sel && m[1] === i);
                if (hit) {
                    applyMove(S.b, S.sel, i, true); S.last = [S.sel, i]; S.sel = -1; S.legal = [];
                    render();
                    if (endCheck(false)) return;
                    S.lock = true; S.turn = 'b'; msg.textContent = 'Arcade AI is thinking...';
                    api.timeout(cpuTurn, 240);
                    return;
                }
                if (S.b[i] && isW(S.b[i])) {
                    if (S.turn !== 'w') return;
                    const all = legalMoves(S.b, true);
                    S.sel = i; S.legal = all.filter(m => m[0] === i);
                    msg.textContent = S.legal.length ? 'Pick a highlighted square.' : 'That piece has no legal moves.';
                } else { S.sel = -1; S.legal = []; }
                render();
            };
            render();
            api.setStatus('You are White. Checkmate the AI king.');
        }
    },
    {
        id: 'royal-jump', name: 'Royal Jump', icon: 'fi-rr-chess-board', cat: 'board', tint: '#fb7185', levels: 15,
        desc: 'Win checkers against the Arcade AI. 10 levels. Higher levels make the AI avoid traps and plan jump chains. Captures are mandatory.',
        how: 'Tap a red piece, then tap a green square to move. Each jump captures a black piece. Captures are mandatory. Take every AI piece to win. A loss ends the level.',
        goal: 'take every piece',
        mount(api) {
            const b = Array(64).fill(0);
            for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2 === 1) b[r * 8 + c] = 3;
            for (let r = 5; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2 === 1) b[r * 8 + c] = 1;
            const side = p => p === 0 ? 0 : (p <= 2 ? 1 : 2);
            const isKing = p => p === 2 || p === 4;
            const LV = api.level || 1;
            const SMART = LV >= 2;
            const EXPERT = LV >= 4;
            const S = { b, sel: -1, moves: [], chain: false, turn: 1, over: false, lock: false };
            function moves(sideToMove, onlyFrom) {
                const caps = [], steps = [];
                for (let s = 0; s < 64; s++) {
                    if (side(S.b[s]) !== sideToMove) continue;
                    if (onlyFrom !== -1 && s !== onlyFrom) continue;
                    const r = Math.floor(s / 8), c = s % 8, king = isKing(S.b[s]), dirs = [];
                    if (king || sideToMove === 1) dirs.push([-1, -1], [-1, 1]);
                    if (king || sideToMove === 2) dirs.push([1, -1], [1, 1]);
                    for (const [dr, dc] of dirs) {
                        const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc;
                        if (r2 >= 0 && r2 < 8 && c2 >= 0 && c2 < 8) { const mid = S.b[r1 * 8 + c1], dst = S.b[r2 * 8 + c2]; if (mid && side(mid) === 3 - sideToMove && dst === 0) caps.push({ from: s, to: r2 * 8 + c2, cap: r1 * 8 + c1 }); }
                        const r3 = r + dr, c3 = c + dc;
                        if (onlyFrom === -1 && r3 >= 0 && r3 < 8 && c3 >= 0 && c3 < 8 && S.b[r3 * 8 + c3] === 0) steps.push({ from: s, to: r3 * 8 + c3, cap: -1 });
                    }
                }
                if (onlyFrom !== -1) return caps;
                return caps.length ? caps : steps;
            }
            function apply(bd, m, sd) {
                const nb = bd.slice(); let p = nb[m.from]; nb[m.from] = 0; if (m.cap >= 0) nb[m.cap] = 0;
                const r = Math.floor(m.to / 8);
                if (sd === 1 && r === 0) p = 2; if (sd === 2 && r === 7) p = 4;
                nb[m.to] = p; return nb;
            }
            const GLYPH_P = { 1: '●', 2: '♛', 3: '○', 4: '♕' };
            const panel = el('div', 'za-panel');
            panel.innerHTML = '<div class="za-sub" id="rj-msg">You are red. Tap a piece, then a green square.</div><div class="za-board8" id="rj-board"></div>';
            api.stage.appendChild(panel);
            const boardEl = panel.querySelector('#rj-board'), msg = panel.querySelector('#rj-msg');
            const dests = () => { if (S.sel < 0) return []; return S.chain ? moves(1, S.sel) : moves(1, -1).filter(m => m.from === S.sel); };
            const render = () => {
                const d = dests();
                boardEl.innerHTML = '';
                for (let i = 0; i < 64; i++) {
                    const r = Math.floor(i / 8), c = i % 8, p = S.b[i];
                    const sq = el('button', 'za-sq ' + ((r + c) % 2 ? 'dark' : 'light') + (i === S.sel ? ' sel' : '') + (d.some(m => m.to === i) ? ' move' : ''));
                    if (p) { sq.textContent = GLYPH_P[p]; sq.classList.add(p <= 2 ? 'wp' : 'bp'); }
                    sq.onclick = () => clickSq(i);
                    boardEl.appendChild(sq);
                }
            };
            const finishTurn = () => {
                S.sel = -1; S.chain = false; S.turn = 2; S.lock = true; render();
                if (!moves(2, -1).length) { S.over = true; api.setScore(100); api.setStatus('You cleared the board!'); api.win(100 + (LV - 1) * 40); return; }
                msg.textContent = 'Arcade AI is thinking...';
                api.timeout(aiTurn, 280);
            };
            const aiTurn = () => {
                if (S.over) return;
                const ms = moves(2, -1);
                if (!ms.length) { S.over = true; S.turn = 0; render(); return; }
                const isCap = ms[0].cap >= 0;
                let m = ms[Math.floor(Math.random() * ms.length)];
                if (isCap && SMART) { for (const cand of ms) { const nb = apply(S.b, cand, 2); const saved = S.b; S.b = nb; const chainNext = moves(2, cand.to).length > 0; S.b = saved; if (chainNext) { m = cand; break; } } }
                if (EXPERT) {
                    let bestVal = -Infinity;
                    for (const cand of ms) {
                        const nb = apply(S.b, cand, 2);
                        const saved = S.b; S.b = nb;
                        const oppCaps = moves(1, -1).filter(x => x.cap >= 0).length;
                        S.b = saved;
                        const val = (cand.cap >= 0 ? 20 : 0) - oppCaps * 12 + (isKing(nb[cand.to]) ? 6 : 0) + Math.random() * 2;
                        if (val > bestVal) { bestVal = val; m = cand; }
                    }
                }
                S.b = apply(S.b, m, 2);
                if (isCap) {
                    let cur = m, chainGuard = 0;
                    while (chainGuard++ < 12) {
                        const next = moves(2, cur.to); if (!next.length) break;
                        let pick = next[Math.floor(Math.random() * next.length)];
                        if (SMART) {
                            pick = next[0];
                            for (const cand of next) { const nb = apply(S.b, cand, 2); const saved = S.b; S.b = nb; const more = moves(2, cand.to).length > 0; S.b = saved; if (more) { pick = cand; break; } }
                        }
                        S.b = apply(S.b, pick, 2); cur = pick;
                    }
                }
                render();
                if (!moves(1, -1).length) { S.over = true; S.turn = 0; api.lose(0); return; }
                S.turn = 1; S.lock = false; S.sel = -1; S.chain = false; msg.textContent = 'Your turn.'; render();
            };
            const clickSq = (i) => {
                if (S.over || S.lock || S.turn !== 1) return;
                const d = dests();
                const hit = d.find(m => m.to === i);
                if (hit) {
                    S.b = apply(S.b, hit, 1);
                    if (hit.cap >= 0 && moves(1, hit.to).length) { S.sel = hit.to; S.chain = true; render(); msg.textContent = 'Jump again!'; return; }
                    if (!moves(2, -1).length) { S.over = true; S.sel = -1; render(); api.setScore(100); api.setStatus('You cleared the board!'); api.win(100 + (LV - 1) * 40); return; }
                    finishTurn(); return;
                }
                if (S.chain) return;
                if (side(S.b[i]) === 1) {
                    const legal = moves(1, -1);
                    S.sel = i;
                    msg.textContent = legal.some(m => m.from === i) ? 'Pick a highlighted square.' : (legal[0].cap >= 0 ? 'A capture is available. You must take it.' : 'That piece cannot move.');
                    render();
                } else { S.sel = -1; render(); }
            };
            render();
            api.setStatus('You are red. Captures are mandatory.');
        }
    },
    {
        id: 'chroma-wilds', name: 'Chroma Wilds', icon: 'fi-rr-card-heart', cat: 'board', tint: '#a855f7', levels: 15,
        desc: 'An UNO-style card duel. Empty your hand before the Arcade AI. 10 levels. Higher levels give the AI fewer starting cards and sharper plays.',
        how: 'Tap a card that matches the top card by color or symbol. Tap Draw a card if you cannot play. Wild cards let you pick a color. Play your last card to win. If the AI goes out first, you lose.',
        goal: 'empty your hand first',
        mount(api) {
            const COL = { r: '#ef4444', y: '#eab308', g: '#22c55e', b: '#3b82f6', w: '#1f2937' };
            const CNAME = { r: 'Red', y: 'Yellow', g: 'Green', b: 'Blue', w: 'Wild' };
            const LABEL = c => c.t === 'num' ? String(c.n) : c.t === 'skip' ? '⊘' : c.t === 'rev' ? '⇄' : c.t === 'd2' ? '+2' : c.t === 'w4' ? 'Wild +4' : 'Wild';
            const LV = api.level || 1;
            const AI_CARDS = Math.max(3, 9 - Math.floor((LV - 1) * 0.6));
            const S = { deck: [], discard: [], you: [], ai: [], color: 'r', turn: 'you', busy: false, over: false, awaitingColor: null };
            function buildDeck() {
                const d = [];
                for (const c of ['r', 'y', 'g', 'b']) {
                    d.push({ c, t: 'num', n: 0 });
                    for (let n = 1; n <= 9; n++) { d.push({ c, t: 'num', n }); d.push({ c, t: 'num', n }); }
                    for (const t of ['skip', 'rev', 'd2', 'skip', 'rev', 'd2']) d.push({ c, t, n: -1 });
                }
                for (let i = 0; i < 4; i++) { d.push({ c: 'w', t: 'wild', n: -1 }); d.push({ c: 'w', t: 'w4', n: -1 }); }
                return shuffle(d);
            }
            function drawCard() {
                if (!S.deck.length) { if (S.discard.length > 1) { const top = S.discard.pop(); S.deck = shuffle(S.discard); S.discard = [top]; } else return null; }
                return S.deck.pop() || null;
            }
            const top = () => S.discard[S.discard.length - 1];
            const playable = (c) => c.c === 'w' || c.c === S.color || (top().t === 'num' && c.t === 'num' && c.n === top().n) || (c.t !== 'num' && c.t === top().t);
            S.deck = buildDeck();
            for (let i = 0; i < 7; i++) S.you.push(drawCard());
            for (let i = 0; i < AI_CARDS; i++) S.ai.push(drawCard());
            let first = drawCard();
            while (first && first.c === 'w') { S.deck.unshift(first); first = drawCard(); }
            S.discard.push(first); S.color = first.c;
            const panel = el('div', 'za-panel');
            panel.innerHTML = '<div class="za-uno-top"><div class="za-sub">Arcade AI: <b id="cw-ai">7 cards</b></div><div class="za-uno-pile" id="cw-pile"></div><div class="za-sub">Active color: <b id="cw-color">Red</b></div></div><div class="za-sub" id="cw-msg">Play a matching card.</div><div class="za-opts" id="cw-colors" style="display:none;"></div><div class="za-uno-hand" id="cw-hand"></div><div class="za-row"><button class="za-btn" id="cw-draw">Draw a card</button></div>';
            api.stage.appendChild(panel);
            const handEl = panel.querySelector('#cw-hand'), pileEl = panel.querySelector('#cw-pile'), colorEl = panel.querySelector('#cw-colors'), msg = panel.querySelector('#cw-msg');
            const cardHtml = c => `<b>${LABEL(c)}</b><small>${CNAME[c.c]}</small>`;
            const colorName = () => CNAME[S.color];
            const render = () => {
                const t = top();
                pileEl.innerHTML = t ? `<div class="za-ucard show" style="background:${COL[t.c === 'w' ? S.color : t.c]}">${cardHtml(t)}</div>` : '';
                panel.querySelector('#cw-ai').textContent = S.ai.length + ' card' + (S.ai.length === 1 ? '' : 's') + (S.ai.length === 1 ? ' • UNO!' : '');
                panel.querySelector('#cw-color').textContent = colorName();
                handEl.innerHTML = '';
                S.you.forEach((c, i) => {
                    const b = el('button', 'za-ucard' + (playable(c) && S.turn === 'you' ? ' playable' : ''), cardHtml(c));
                    b.style.background = COL[c.c === 'w' ? 'w' : c.c];
                    b.onclick = () => youPlay(i);
                    handEl.appendChild(b);
                });
                handEl.classList.toggle('danger', S.you.length === 1);
                panel.querySelector('#cw-draw').disabled = S.turn !== 'you' || S.busy || S.over || S.awaitingColor !== null;
            };
            const applyEffectAndPass = (card, byYou) => {
                const opp = byYou ? 'ai' : 'you';
                if (card.c === 'w') S.color = card.chosen;
                else S.color = card.c;
                let extraTurn = false;
                if (card.t === 'd2') { const d1 = drawCard(), d2 = drawCard(); if (opp === 'ai') { if (d1) S.ai.push(d1); if (d2) S.ai.push(d2); } else { if (d1) S.you.push(d1); if (d2) S.you.push(d2); } extraTurn = true; }
                if (card.t === 'w4') { for (let k = 0; k < 4; k++) { const d = drawCard(); if (d) (opp === 'ai' ? S.ai : S.you).push(d); } extraTurn = true; }
                if (card.t === 'skip' || card.t === 'rev') extraTurn = true;
                render();
                if (extraTurn) { S.turn = byYou ? 'you' : 'ai'; if (byYou) { msg.textContent = 'Nice! Play again.'; S.busy = false; render(); } else { msg.textContent = 'Arcade AI plays again...'; api.timeout(aiTurn, 750); } }
                else { S.turn = byYou ? 'ai' : 'you'; if (byYou) { msg.textContent = 'Arcade AI is thinking...'; api.timeout(aiTurn, 750); } else { S.busy = false; msg.textContent = 'Your turn.'; render(); } }
            };
            const youPlay = (i) => {
                if (S.turn !== 'you' || S.busy || S.over || S.awaitingColor !== null) return;
                const c = S.you[i]; if (!playable(c)) { msg.textContent = 'That card does not match the color or symbol.'; return; }
                if (c.c === 'w') {
                    S.awaitingColor = i; render();
                    colorEl.style.display = 'grid';
                    colorEl.innerHTML = '';
                    [['r', 'Red'], ['y', 'Yellow'], ['g', 'Green'], ['b', 'Blue']].forEach(([k, n]) => { const b = el('button', 'za-btn za-color-btn', n); b.style.background = COL[k]; b.onclick = () => { colorEl.style.display = 'none'; const idx = S.awaitingColor; S.awaitingColor = null; playCard(idx, k); }; colorEl.appendChild(b); });
                    msg.textContent = 'Pick a color for your wild card.';
                    return;
                }
                playCard(i, null);
            };
            const playCard = (i, chosen) => {
                const c = S.you.splice(i, 1)[0]; c.chosen = chosen || 'r';
                S.discard.push(c); S.busy = true; render();
                if (S.you.length === 0) { S.over = true; api.setScore(100); api.setStatus('You played your last card!'); api.win(100 + (LV - 1) * 50); return; }
                if (S.you.length === 1) msg.textContent = 'UNO! One card left.';
                applyEffectAndPass(c, true);
            };
            const aiTurn = () => {
                if (S.over) return;
                S.turn = 'ai'; S.busy = true; render();
                let idx = S.ai.findIndex(c => c.c !== 'w' && playable(c));
                if (LV >= 4) { const strong = S.ai.findIndex(c => playable(c) && (c.t === 'd2' || c.t === 'skip' || c.t === 'rev' || c.t === 'w4')); if (strong >= 0) idx = strong; }
                if (idx < 0) idx = S.ai.findIndex(c => c.c === 'w' && playable(c));
                if (idx < 0) {
                    const d = drawCard(); if (d) S.ai.push(d); render();
                    if (d && playable(d) && d.c !== 'w') { idx = S.ai.length - 1; } else { S.turn = 'you'; S.busy = false; msg.textContent = 'Arcade AI drew a card. Your turn.'; render(); return; }
                }
                const c = S.ai.splice(idx, 1)[0];
                if (c.c === 'w') c.chosen = ['r', 'y', 'g', 'b'][Math.floor(Math.random() * 4)];
                else c.chosen = c.c;
                S.discard.push(c); render();
                if (S.ai.length === 0) { S.over = true; S.turn = ''; api.setStatus('Arcade AI went out first.'); api.lose(0); return; }
                if (S.ai.length === 1) msg.textContent = 'Arcade AI called UNO!';
                applyEffectAndPass(c, false);
            };
            panel.querySelector('#cw-draw').onclick = () => {
                if (S.turn !== 'you' || S.busy || S.over || S.awaitingColor !== null) return;
                const d = drawCard(); if (d) S.you.push(d);
                S.busy = true; S.turn = 'ai'; render(); msg.textContent = 'You drew a card. Arcade AI is thinking...';
                api.timeout(aiTurn, 750);
            };
            render();
            api.setStatus('Match the color or symbol. Wild cards pick a new color.');
        }
    },
    {
        id: 'animalcrossingwildworld', name: 'Animal Crossing - Wild World (USA)', icon: 'fi-rr-island-tropical', cat: 'web', tint: '#22c55e', external: true,
        desc: 'Animal Crossing - Wild World (USA) for Nintendo DS. Runs in a browser emulator. Single player.',
        how: 'This is a full DS game inside a browser emulator. Use the on-screen DS controls. It has no arcade score and no arcade levels. Progress saves inside the emulator.',
        goal: 'Just play',
        mount(api) {
            const frame = el('iframe', 'za-frame');
            frame.src = 'animalcrossingwildworld.html';
            frame.title = 'Animal Crossing - Wild World (USA)';
            frame.allow = 'fullscreen; autoplay; gamepad';
            frame.setAttribute('allowfullscreen', '');
            api.stage.appendChild(frame);
            api.setStatus('External game. Score and leaderboard are off.');
        }
    },
    {
        id: 'twoplayergames-234', name: 'TwoPlayerGames 2 3 4 Player v1.6', icon: 'fi-rr-users-alt', cat: 'web', tint: '#f43f5e', external: true,
        desc: 'TwoPlayerGames 2 3 4 Player, version 1.6. A Unity web game for 2, 3 or 4 players on one screen.',
        how: 'This is a Unity web game for 2, 3 or 4 players on one screen. Wait for the loading bar and the logo, then the game loads. It has no arcade score and no arcade levels.',
        goal: 'Just play',
        mount(api) {
            const frame = el('iframe', 'za-frame');
            frame.src = 'twoplayergames.html';
            frame.title = 'TwoPlayerGames 2 3 4 Player v1.6';
            frame.allow = 'fullscreen; autoplay; gamepad';
            frame.setAttribute('allowfullscreen', '');
            api.stage.appendChild(frame);
            api.setStatus('External Unity game. Score and leaderboard are off.');
        }
    },
    {
        id: 'signal-stack', name: 'Signal Stack', icon: 'fi-rr-signal-alt', cat: 'puzzle', tint: '#38bdf8', levels: 15,
        desc: 'Watch the glowing pads, then tap the same pattern. 10 levels. Each level adds a step and raises the speed.',
        how: 'Watch each pad light up and learn the pattern. Then tap the pads in the same order. One wrong tap ends the level. Each level adds one more step to the pattern.',
        goal: 'repeat the pattern',
        mount(api) {
            const LV = api.level || 1;
            const LEN = 3 + (LV - 1);
            const SPEED = Math.max(230, 620 - (LV - 1) * 40);
            const PADS = [{ n: 'Star', icon: 'fi-rr-star', c: '#f472b6' }, { n: 'Heart', icon: 'fi-rr-heart', c: '#38bdf8' }, { n: 'Bolt', icon: 'fi-rr-bolt', c: '#34d399' }, { n: 'Moon', icon: 'fi-rr-moon', c: '#fbbf24' }];
            const S = { seq: [], step: 0, lock: true, over: false };
            const panel = el('div', 'za-panel');
            panel.innerHTML = '<div class="za-sub" id="ss-msg">Watch the pattern.</div><div class="za-pad-grid" id="ss-pads"></div><div class="za-sub" id="ss-prog">Level ' + LV + ' • ' + LEN + ' steps</div>';
            api.stage.appendChild(panel);
            const padBox = panel.querySelector('#ss-pads');
            const msg = panel.querySelector('#ss-msg');
            const prog = panel.querySelector('#ss-prog');
            const pads = PADS.map((p, i) => {
                const b = el('button', 'za-pad', '<i class="fi ' + p.icon + '"></i>');
                b.style.setProperty('--pc', p.c);
                b.onclick = () => tap(i);
                padBox.appendChild(b);
                return b;
            });
            while (S.seq.length < LEN) S.seq.push(Math.floor(Math.random() * 4));
            const flash = (i, ms) => {
                pads[i].classList.add('on');
                api.timeout(() => pads[i].classList.remove('on'), ms);
            };
            const show = () => {
                S.lock = true; S.step = 0;
                msg.textContent = 'Watch the pattern.';
                S.seq.forEach((v, k) => api.timeout(() => { if (!S.over) flash(v, Math.min(260, SPEED * 0.55)); }, 600 + k * SPEED));
                api.timeout(() => { if (!S.over) { msg.textContent = 'Now tap the same pattern.'; S.lock = false; } }, 600 + S.seq.length * SPEED + 150);
            };
            const tap = (i) => {
                if (S.lock || S.over) return;
                flash(i, 180);
                if (i === S.seq[S.step]) {
                    S.step++;
                    api.setScore(S.step * 20);
                    prog.textContent = 'Level ' + LV + ' • Step ' + S.step + ' / ' + LEN;
                    if (S.step >= LEN) { S.over = true; S.lock = true; api.setStatus('Pattern complete.'); api.win(LEN * 20 + (LV - 1) * 20); }
                } else {
                    S.over = true; S.lock = true;
                    msg.textContent = 'Wrong pad. The pattern was ' + S.seq.map(v => PADS[v].n).join(', ') + '.';
                    api.lose(S.step * 20);
                }
            };
            api.timeout(show, 500);
            api.setStatus('Level ' + LV + ': repeat ' + LEN + ' steps.');
        }
    },
    {
        id: 'tower-guard', name: 'Tower Guard', icon: 'fi-rr-tower-control', cat: 'action', tint: '#a3e635', levels: 15,
        desc: 'Slide your shield and block falling comets. 10 levels. Each level needs more blocks and sends faster comets.',
        how: 'Drag the screen or use the arrow keys to slide the shield. Block every comet with the shield. A comet that hits the ground costs one shield charge. Three hits and the tower falls.',
        goal: 'block the comets',
        mount(api) {
            const { c, g } = makeCanvas(api);
            const LV = api.level || 1;
            const TARGET = 10 + (LV - 1) * 3;
            const S = { x: W / 2, blocked: 0, lives: 3, orbs: [], t: 0, spawn: 0.6, left: false, right: false, dragX: null };
            const move = (e) => { S.dragX = canvasPoint(c, e).x; };
            api.listen(c, 'pointerdown', move);
            api.listen(c, 'pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') move(e); });
            api.listen(c, 'pointerup', () => { S.dragX = null; });
            api.keys((k, down) => { if (k === 'ArrowLeft' || k === 'a') S.left = down; if (k === 'ArrowRight' || k === 'd') S.right = down; });
            api.dpad((d) => { if (d === 'left') S.left = true; if (d === 'right') S.right = true; }, () => { S.left = false; S.right = false; });
            api.setStatus('Level ' + LV + ': block ' + TARGET + ' comets.');
            api.raf((dt) => {
                S.t += dt;
                if (S.dragX != null) S.x += (S.dragX - S.x) * Math.min(1, dt * 14);
                if (S.left) S.x -= 340 * dt;
                if (S.right) S.x += 340 * dt;
                S.x = Math.max(42, Math.min(W - 42, S.x));
                S.spawn -= dt;
                if (S.spawn <= 0) {
                    S.orbs.push({ x: 24 + Math.random() * (W - 48), y: -24, r: 12, vy: Math.min(300, 120 + Math.random() * 50 + Math.min(80, S.t * 3) + (LV - 1) * 14) });
                    S.spawn = Math.max(0.42, 0.9 - S.t * 0.012 - (LV - 1) * 0.05);
                }
                for (const o of S.orbs) {
                    o.y += o.vy * dt;
                    if (o.dead) continue;
                    if (o.y > H - 64 && o.y < H - 28 && Math.abs(o.x - S.x) < 44) {
                        o.dead = true; S.blocked++; api.setScore(S.blocked * 10);
                        if (S.blocked >= TARGET) { draw(); api.win(S.blocked * 10 + (LV - 1) * 30); return; }
                    } else if (o.y > H - 18) {
                        o.dead = true; S.lives--; api.setStatus('Tower hit! ' + Math.max(0, S.lives) + ' charges left.');
                        if (S.lives <= 0) { draw(); api.lose(S.blocked * 10); return; }
                    }
                }
                S.orbs = S.orbs.filter(o => !o.dead && o.y < H + 30);
                draw();
            });
            function draw() {
                const bg = g.createLinearGradient(0, 0, 0, H);
                bg.addColorStop(0, '#0c1a2b'); bg.addColorStop(1, '#04070f');
                g.fillStyle = bg; g.fillRect(0, 0, W, H);
                g.fillStyle = '#1e293b'; g.fillRect(0, H - 18, W, 18);
                g.fillStyle = '#a3e635'; g.fillRect(0, H - 18, W, 4);
                g.fillStyle = '#64748b'; rr(g, W / 2 - 26, H - 58, 52, 44, 6); g.fill();
                g.fillStyle = '#94a3b8'; rr(g, W / 2 - 32, H - 66, 64, 12, 4); g.fill();
                for (const o of S.orbs) {
                    const grd = g.createRadialGradient(o.x - 4, o.y - 4, 2, o.x, o.y, o.r);
                    grd.addColorStop(0, '#fde68a'); grd.addColorStop(1, '#f97316');
                    g.fillStyle = grd; g.beginPath(); g.arc(o.x, o.y, o.r, 0, Math.PI * 2); g.fill();
                }
                g.fillStyle = '#a3e635'; rr(g, S.x - 42, H - 48, 84, 12, 6); g.fill();
                g.fillStyle = 'rgba(163,230,53,.25)'; rr(g, S.x - 42, H - 68, 84, 22, 8); g.fill();
                g.fillStyle = '#0f172a'; g.beginPath(); g.arc(S.x, H - 42, 5, 0, Math.PI * 2); g.fill();
                g.fillStyle = 'rgba(255,255,255,.8)'; g.font = '700 13px -apple-system, sans-serif'; g.textAlign = 'left';
                g.fillText('Level ' + LV + ' • Blocked ' + S.blocked + ' / ' + TARGET, 14, 26);
                g.fillText('Charges ' + Math.max(0, S.lives), 14, 46);
            }
        }
    }
];
const GAME_BY_ID = {};
GAMES.forEach(g => { GAME_BY_ID[g.id] = g; });
const CATS = [['all', 'All'], ['action', 'Action'], ['puzzle', 'Puzzle'], ['board', 'Board & Cards'], ['web', 'Web Game']];

function localBest(id) { return Number(localStorage.getItem('zynkos_za_best_' + id) || 0); }
function maxLevelOf(def) { return def && def.levels && def.levels > 1 ? def.levels : 0; }
function clearedLevels(id) { const def = GAME_BY_ID[id]; return Math.min(maxLevelOf(def), Number(localStorage.getItem('zynkos_za_lvl_' + id) || 0) || 0); }
function defaultLevel(def) { const max = maxLevelOf(def); return max ? Math.min(max, clearedLevels(def.id) + 1) : 0; }
function unlockLevel(id, level) { if (level > clearedLevels(id)) { try { localStorage.setItem('zynkos_za_lvl_' + id, String(level)); } catch (_) {} } }
function localWins() { return Number(localStorage.getItem('zynkos_za_wins') || 0); }
function localBoard() { try { return JSON.parse(localStorage.getItem('zynkos_za_board') || '[]'); } catch (_) { return []; } }
function bumpLocalBoard(gameId, score) {
    const list = localBoard();
    list.push({ game: gameId, name: (typeof currentUser !== 'undefined' && currentUser && (currentUser.display_name || currentUser.username)) || 'You', score: Math.round(score), at: Date.now() });
    const trimmed = list.slice(-80);
    try { localStorage.setItem('zynkos_za_board', JSON.stringify(trimmed)); } catch (_) {}
}

function updateWidget() {
    const a = document.getElementById('w-arcade-score');
    const b = document.getElementById('w-arcade-best');
    if (a) a.textContent = `${localWins()} ROUND${localWins() === 1 ? '' : 'S'} WON`;
    if (b) b.textContent = `${GAMES.length} games • Tap to play`;
    const pill = document.getElementById('arcade-wallet-pill');
    if (pill) pill.textContent = `${(typeof currentUser !== 'undefined' && currentUser && currentUser.z_credits) || 0} Z`;
}

function renderLobby() {
    if (!root) return;
    view = 'lobby';
    const q = lobbySearch.trim().toLowerCase();
    const list = GAMES.filter(g => (lobbyFilter === 'all' || g.cat === lobbyFilter) && (!q || (g.name + ' ' + g.desc + ' ' + (g.how || '')).toLowerCase().includes(q)));
    const official = GAMES.find(g => g.official);
    root.innerHTML = `
        <div class="za-hero">
            <div>
                <div class="za-hero-kicker">ZYNKARCADE</div>
                <div class="za-hero-title">${GAMES.length} games</div>
                <div class="za-hero-sub">15 levels in most games. First clear of a level pays +5 Z-credits and a 10% chance of +25 XP. Replays pay nothing.</div>
            </div>
            <div class="za-hero-stats">
                <div><b>${localWins()}</b><span>Rounds won</span></div>
                <div><b>${(typeof currentUser !== 'undefined' && currentUser && currentUser.z_credits) || 0}</b><span>Z-credits</span></div>
            </div>
        </div>
        ${official ? `<button class="za-feature" style="--tint:${official.tint}" onclick="ZA.play('${official.id}')">
            <span class="za-feature-logo">${official.logo}</span>
            <span class="za-feature-text">
                <span class="za-feature-kicker"><i class="fi fi-rr-star"></i> OFFICIAL ZYNKOS GAME</span>
                <span class="za-feature-title">${esc(official.name)}</span>
                <span class="za-feature-desc">${esc(official.desc)}</span>
            </span>
            <span class="za-feature-play"><i class="fi fi-rr-play"></i> Play</span>
        </button>` : ''}
        <div class="za-tools">
            <input class="ios-input" id="za-search" placeholder="Search games..." value="${esc(lobbySearch)}" oninput="ZA.setSearch(this.value)" autocomplete="off">
            <div class="za-chips">${CATS.map(([k, n]) => `<button class="ch-pill ${lobbyFilter === k ? 'active' : ''}" onclick="ZA.setFilter('${k}')">${n}</button>`).join('')}</div>
        </div>
        <div class="za-grid">${list.map(g => {
            const best = localBest(g.id);
            const max = maxLevelOf(g);
            const cleared = clearedLevels(g.id);
            const levelTag = max ? `<span class="za-game-lv">${cleared >= max ? '<i class="fi fi-rr-check"></i> All levels' : '<i class="fi fi-rr-layers"></i> Lv ' + Math.min(max, cleared + 1) + '/' + max}</span>` : '<span class="za-game-lv"><i class="fi fi-rr-play"></i> Single</span>';
            return `<button class="za-card-game ${g.official ? 'official' : ''}" style="--tint:${g.tint}" onclick="ZA.play('${g.id}')">
                ${g.logo ? `<span class="za-emoji za-logo">${g.logo}</span>` : `<span class="za-emoji"><i class="fi ${g.icon}"></i></span>`}
                ${levelTag}
                ${g.official ? '<span class="za-official-tag"><i class="fi fi-rr-star"></i> Official ZynkOS</span>' : ''}
                <span class="za-game-name">${esc(g.name)}</span>
                <span class="za-game-desc">${esc(g.desc)}</span>
                <span class="za-game-foot"><span><i class="fi fi-rr-target"></i> ${esc(g.goal)}</span>${best ? `<span><i class="fi fi-rr-trophy"></i> Best ${best}</span>` : '<span><i class="fi fi-rr-sparkles"></i> New</span>'}</span>
            </button>`;
        }).join('') || '<div class="za-empty">No games match that search.</div>'}</div>
    `;
}

function renderPlayShell(def, level) {
    const max = maxLevelOf(def);
    const lv = level || 0;
    const cleared = clearedLevels(def.id);
    const levelChips = max ? `<div class="za-levels">${Array.from({ length: max }, (_, i) => {
        const n = i + 1;
        const open = n <= cleared + 1;
        const done = n <= cleared;
        return `<button class="za-lv ${n === lv ? 'active' : ''} ${done ? 'done' : ''}" ${open ? `onclick="ZA.play('${def.id}', ${n})"` : 'disabled'}><i class="fi ${open ? (done ? 'fi-rr-check' : 'fi-rr-play') : 'fi-rr-lock'}"></i> Level ${n}</button>`;
    }).join('')}</div>` : '';
    root.innerHTML = `
        <div class="za-play">
            <div class="za-playbar">
                <button class="ios-link-btn" onclick="ZA.toLobby()"><i class="fi fi-rr-angle-left"></i> All games</button>
                <div class="za-play-title">${def.logo ? `<span class="za-play-logo">${def.logo}</span>` : `<i class="fi ${def.icon}"></i>`} ${esc(def.name)}${def.official ? ' <span class="za-official-mini">OFFICIAL</span>' : ''}</div>
                <button class="ios-link-btn" onclick="ZA.showBoard('${def.id}')"><i class="fi fi-rr-trophy"></i> Scores</button>
            </div>
            <div class="za-hud">
                <div class="za-hud-cell"><span>Score</span><b id="za-score">0</b></div>
                ${max ? `<div class="za-hud-cell"><span>Level</span><b>${lv} / ${max}</b></div>` : ''}
                <div class="za-hud-cell"><span>Goal</span><b>${def.external ? '—' : esc(def.goal)}</b></div>
                <div class="za-status" id="za-status">${def.external ? 'Loading...' : 'Get ready...'}</div>
            </div>
            ${levelChips}
            <div class="za-how"><i class="fi fi-rr-info"></i><span>${esc(def.how || def.desc)}</span></div>
            <div class="za-stage" id="za-stage"></div>
        </div>`;
}

function runCleanups(a) {
    if (!a || a.cleaned) return;
    a.cleaned = true;
    a.cleanups.forEach(fn => { try { fn(); } catch (_) {} });
    a.cleanups = [];
}

function stopActive() {
    if (!active) return;
    const a = active;
    active = null;
    runCleanups(a);
    if (a.observer) { try { a.observer.disconnect(); } catch (_) {} }
}

function paidLevels(id) {
    try {
        const a = JSON.parse(localStorage.getItem('zynkos_za_paid_' + id) || '[]');
        return Array.isArray(a) ? a : [];
    } catch (_) { return []; }
}
function markPaidLevel(id, level) {
    const a = paidLevels(id);
    if (a.includes(level)) return;
    a.push(level);
    try { localStorage.setItem('zynkos_za_paid_' + id, JSON.stringify(a)); } catch (_) {}
}
function todayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}

function recordRound(def, pts, won, level) {
    const user = (typeof currentUser !== 'undefined' && currentUser && currentUser.id) ? currentUser : null;
    if (!won) return null;
    const best = Math.max(localBest(def.id), pts);
    try { localStorage.setItem('zynkos_za_best_' + def.id, String(best)); localStorage.setItem('zynkos_za_wins', String(localWins() + 1)); } catch (_) {}
    bumpLocalBoard(def.id, pts);
    const max = maxLevelOf(def);
    const lv = max ? (Number(level) || 1) : 0;
    const dayKey = 'zynkos_za_paid_day_' + def.id;
    let alreadyPaid = false;
    if (max) alreadyPaid = paidLevels(def.id).includes(lv);
    else {
        let day = '';
        try { day = localStorage.getItem(dayKey) || ''; } catch (_) {}
        alreadyPaid = day === todayKey();
    }
    let credits = 0, xp = 0;
    if (user && !alreadyPaid) {
        if (typeof addZCredits === 'function') {
            credits = addZCredits(5);
        } else {
            user.z_credits = (Number(user.z_credits) || 0) + 5;
            credits = 5;
        }
        if (typeof persistProfile === 'function') persistProfile();
        if (typeof updateBalanceLabels === 'function') updateBalanceLabels();
        if (Math.random() < 0.1) { xp = 25; if (typeof awardXp === 'function') awardXp(xp, 'Arcade win'); }
        if (typeof qEvent === 'function') qEvent('arcade', 1);
        if (max) markPaidLevel(def.id, lv);
        else { try { localStorage.setItem(dayKey, todayKey()); } catch (_) {} }
    }
    if (user && typeof sbClient !== 'undefined' && sbClient) {
        try { sbClient.rpc('arcade_submit_score', { p_game: def.id, p_score: Math.round(pts), p_round_won: true }).then(() => {}, () => {}); } catch (_) {}
    }
    return { credits, xp, best, repeat: alreadyPaid, level: lv };
}

function showOverlay(def, won, pts, reward, level) {
    const stage = active && active.stage;
    if (!stage) return;
    const max = maxLevelOf(def);
    const lv = level || 0;
    const allDone = max && lv >= max;
    const nextUnlocked = max && lv && lv < max;
    const box = el('div', 'za-overlay');
    const lines = [];
    if (won) {
        if (reward && reward.repeat) lines.push('<div class="za-reward muted">Already cleared. Replays do not pay again. Try the next level!</div>');
        else if (reward && reward.credits) {
            lines.push(`<div class="za-reward">+${reward.credits} Z-credits</div>`);
            if (reward.xp) lines.push(`<div class="za-reward xp">Lucky roll: +${reward.xp} XP (10% chance)</div>`);
            else lines.push('<div class="za-reward muted">No XP this time. The XP roll has a 10% chance each clear.</div>');
        }
        else if (!reward) lines.push('<div class="za-reward muted">Sign in to earn Z-credits and XP on your first clear.</div>');
    } else {
        lines.push('<div class="za-reward muted">No reward this time. Pass the level to earn +5 Z-credits.</div>');
    }
    const title = won ? (allDone ? '<i class="fi fi-rr-crown"></i> All Levels Cleared!' : max ? `<i class="fi fi-rr-confetti"></i> Level ${lv} Passed!` : '<i class="fi fi-rr-confetti"></i> Round Passed!') : '<i class="fi fi-rr-skull"></i> Round Over';
    const btns = [];
    if (nextUnlocked) btns.push(`<button class="ios-btn" onclick="ZA.play('${def.id}', ${lv + 1})">Next Level (${lv + 1})</button>`);
    else if (won) btns.push(`<button class="ios-btn" onclick="ZA.play('${def.id}', ${lv})">Play Again</button>`);
    else btns.push(`<button class="ios-btn" onclick="ZA.play('${def.id}', ${lv})">Retry${max ? ' Level ' + lv : ''}</button>`);
    if (max) btns.push(`<button class="ios-btn secondary" onclick="ZA.play('${def.id}', 1)">Back to Level 1</button>`);
    btns.push(`<button class="ios-btn secondary" onclick="ZA.showBoard('${def.id}')">Leaderboard</button>`);
    btns.push(`<button class="ios-btn secondary" onclick="ZA.toLobby()">All Games</button>`);
    box.innerHTML = `
        <div class="za-result ${won ? 'win' : 'lose'}">${title}</div>
        <div class="za-sub">${esc(def.name)}${max ? ` • Level ${lv} / ${max}` : ''} • Score ${Math.round(pts)}${localBest(def.id) ? ` • Best ${localBest(def.id)}` : ''}</div>
        ${lines.join('')}
        <div class="za-overlay-btns">${btns.join('')}</div>`;
    stage.appendChild(box);
}

function finishRound(won, pts) {
    const a = active;
    if (!a || a.done) return;
    a.done = true;
    runCleanups(a);
    const def = a.def;
    const lv = a.level || 0;
    const reward = recordRound(def, pts, won, lv);
    if (won && lv && lv <= maxLevelOf(def)) unlockLevel(def.id, lv);
    updateWidget();
    showOverlay(def, won, pts, reward, lv);
}

function mountGame(def, level) {
    stopActive();
    const max = maxLevelOf(def);
    const lv = max ? Math.max(1, Math.min(max, Number(level) || defaultLevel(def))) : 0;
    renderPlayShell(def, lv);
    const stage = document.getElementById('za-stage');
    const scoreEl = document.getElementById('za-score');
    const statusEl = document.getElementById('za-status');
    const a = { def, level: lv, cleanups: [], cleaned: false, done: false, stage };
    active = a;
    const api = {
        def, stage, level: lv || 1, levelMax: max || 1,
        onStop(fn) { a.cleanups.push(fn); },
        listen(target, type, fn, opts) { target.addEventListener(type, fn, opts); a.cleanups.push(() => target.removeEventListener(type, fn, opts)); },
        timeout(fn, ms) { const t = setTimeout(() => { if (!a.cleaned) fn(); }, ms); a.cleanups.push(() => clearTimeout(t)); return t; },
        interval(fn, ms) { const t = setInterval(() => { if (!a.cleaned) fn(); }, ms); a.cleanups.push(() => clearInterval(t)); return t; },
        raf(step) {
            let last = performance.now(), alive = true;
            a.cleanups.push(() => { alive = false; });
            const tick = (now) => { if (!alive || a.cleaned) return; const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now; step(dt); if (alive && !a.cleaned) requestAnimationFrame(tick); };
            requestAnimationFrame(tick);
        },
        keys(handler) {
            const onDown = (e) => { const k = e.key; if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k) && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) e.preventDefault(); handler(k.length === 1 ? k.toLowerCase() : k, true, e); };
            const onUp = (e) => handler(e.key.length === 1 ? e.key.toLowerCase() : e.key, false, e);
            window.addEventListener('keydown', onDown); window.addEventListener('keyup', onUp);
            a.cleanups.push(() => { window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp); });
        },
        swipe(target, fn) {
            let sx = 0, sy = 0, on = false;
            const down = (e) => { on = true; sx = e.clientX; sy = e.clientY; };
            const up = (e) => { if (!on) return; on = false; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return; fn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); };
            const cancel = () => { on = false; };
            target.addEventListener('pointerdown', down); target.addEventListener('pointerup', up); target.addEventListener('pointercancel', cancel);
            a.cleanups.push(() => { target.removeEventListener('pointerdown', down); target.removeEventListener('pointerup', up); target.removeEventListener('pointercancel', cancel); });
        },
        setScore(n) { if (scoreEl) scoreEl.textContent = String(Math.round(n)); },
        setStatus(t) { if (statusEl) statusEl.textContent = String(t); },
        win(score) { finishRound(true, Number(score) || 0); },
        lose(score) { finishRound(false, Number(score) || 0); },
        dpad(onDir, onUp) {
            const pad = el('div', 'za-dpad');
            pad.innerHTML = '<span></span><button data-d="up">▲</button><span></span><button data-d="left">◀</button><span></span><button data-d="right">▶</button><span></span><button data-d="down">▼</button><span></span>';
            pad.querySelectorAll('button').forEach(b => {
                b.addEventListener('pointerdown', (e) => { e.preventDefault(); onDir(b.dataset.d); });
                if (onUp) { b.addEventListener('pointerup', () => onUp(b.dataset.d)); b.addEventListener('pointerleave', () => onUp(b.dataset.d)); }
            });
            stage.appendChild(pad);
        }
    };
    try {
        def.mount(api);
    } catch (err) {
        console.error('Arcade game failed to start:', err);
        api.setStatus('This game could not start. Try again.');
    }
}

async function renderBoard(gameId) {
    if (!root) return;
    view = 'board';
    boardGameId = gameId || boardGameId || GAMES[0].id;
    const def = GAME_BY_ID[boardGameId] || GAMES[0];
    const token = ++boardToken;
    root.innerHTML = `
        <div class="za-play">
            <div class="za-playbar">
                <button class="ios-link-btn" onclick="ZA.toLobby()">‹ All games</button>
                <div class="za-play-title"><i class="fi fi-rr-trophy"></i> Leaderboard</div>
                <button class="ios-link-btn" onclick="ZA.backToGame()">Play</button>
            </div>
            <div class="za-chips za-board-chips">${GAMES.map(g => `<button class="ch-pill ${g.id === boardGameId ? 'active' : ''}" onclick="ZA.showBoard('${g.id}')"><i class="fi ${g.icon}"></i> ${esc(g.name)}</button>`).join('')}</div>
            <div class="glass-card za-board-head">
                <div class="za-board-game"><i class="fi ${def.icon}"></i> ${esc(def.name)}</div>
                <div class="za-sub">${esc(def.how || def.desc)}</div>
            </div>
            <div class="glass-list" id="za-board-list"><div class="list-row dim"><span>Loading scores...</span></div></div>
            <div class="za-sub" id="za-board-note"></div>
        </div>`;
    let rows = null, online = false;
    if (typeof sbClient !== 'undefined' && sbClient) {
        try {
            const { data, error } = await sbClient.rpc('arcade_top_scores', { p_game: boardGameId, p_limit: 20 });
            if (!error && Array.isArray(data)) { rows = data; online = true; }
        } catch (_) {}
    }
    if (token !== boardToken || view !== 'board') return;
    if (!online || !rows) {
        const mine = localBoard().filter(r => r.game === boardGameId).sort((a, b) => b.score - a.score).slice(0, 10);
        rows = mine.map((r, i) => ({ rank: i + 1, display_name: r.name, username: '', score: r.score, rounds_won: 1 }));
        const note = document.getElementById('za-board-note');
        if (note) note.textContent = 'Showing scores saved on this device. Run the latest supabase-setup.sql to turn on global leaderboards.';
    }
    const list = document.getElementById('za-board-list');
    if (!list) return;
    if (!rows.length) { list.innerHTML = '<div class="list-row dim"><span>No scores yet. Be the first!</span></div>'; return; }
    const me = (typeof currentUser !== 'undefined' && currentUser) ? currentUser.id : null;
    list.innerHTML = rows.map(r => {
        const medal = r.rank === 1 ? '<i class="fi fi-rr-trophy za-medal gold"></i>' : r.rank === 2 ? '<i class="fi fi-rr-medal za-medal silver"></i>' : r.rank === 3 ? '<i class="fi fi-rr-medal za-medal bronze"></i>' : '#' + r.rank;
        const name = r.display_name || r.username || 'Player';
        const isMe = me && r.user_id === me;
        return `<div class="list-row za-board-row ${isMe ? 'me' : ''}"><span class="za-rank">${medal}</span><span class="za-board-name"><b>${esc(name)}</b>${r.username ? `<small>@${esc(r.username)}</small>` : ''}</span><span class="za-board-pts"><b>${Number(r.score) || 0}</b><small>${Number(r.rounds_won) || 0} win${(Number(r.rounds_won) || 0) === 1 ? '' : 's'}</small></span></div>`;
    }).join('');
}

ZA.onAppOpen = function () {
    root = document.getElementById('za-root');
    if (!root) return;
    if (!active) { view = 'lobby'; renderLobby(); }
    updateWidget();
};
ZA.toLobby = function () {
    stopActive();
    view = 'lobby';
    root = document.getElementById('za-root');
    currentGameId = null;
    renderLobby();
    updateWidget();
};
ZA.backToGame = function () {
    if (currentGameId) ZA.play(currentGameId); else ZA.toLobby();
};
ZA.setSearch = function (v) {
    lobbySearch = v || '';
    const input = document.getElementById('za-search');
    const pos = input ? input.selectionStart : null;
    renderLobby();
    const again = document.getElementById('za-search');
    if (again) { again.focus(); if (pos != null) { try { again.setSelectionRange(pos, pos); } catch (_) {} } }
};
ZA.setFilter = function (k) {
    lobbyFilter = k || 'all';
    renderLobby();
};
ZA.showBoard = function (id) {
    stopActive();
    currentGameId = id || currentGameId || null;
    root = document.getElementById('za-root');
    renderBoard(id);
};
ZA.play = function (id, level) {
    const def = GAME_BY_ID[id];
    if (!def) return;
    currentGameId = id;
    if (typeof openApp === 'function') openApp('arcade');
    root = document.getElementById('za-root');
    if (!root) return;
    if (typeof playUiTap === 'function') playUiTap();
    mountGame(def, level);
    updateWidget();
};
ZA.stop = function () {
    stopActive();
    if (root) root.querySelectorAll('iframe').forEach(f => f.remove());
    view = 'lobby';
    currentGameId = null;
};
ZA.games = GAMES.map(g => ({ id: g.id, name: g.name, icon: g.icon, desc: g.desc, how: g.how, goal: g.goal, tint: g.tint, external: Boolean(g.external), cat: g.cat, levels: g.levels || 0, official: Boolean(g.official), logo: g.logo || '' }));

window.addEventListener('message', (e) => {
    if (e.data && e.data.type === 'za-animalcrossingwildworld-back') ZA.toLobby();
});

window.ZA = ZA;
if (typeof window !== 'undefined') { updateWidget(); }
})();

