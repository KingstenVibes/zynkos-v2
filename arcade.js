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

const GAMES = [
    {
        id: 'volt-dove', name: 'Volt Dove', emoji: '🕊️', tint: '#38bdf8', cat: 'action',
        desc: 'Hold or tap to flap. Pass 5 energy gates.', goal: '5 gates',
        mount(api) {
            const { c, g } = makeCanvas(api);
            const S = { y: H / 2, vy: 0, pipes: [], gates: 0, t: 0, spawn: 0.5, hold: false };
            api.listen(c, 'pointerdown', (e) => { e.preventDefault(); S.hold = true; });
            api.listen(window, 'pointerup', () => { S.hold = false; });
            api.listen(window, 'pointercancel', () => { S.hold = false; });
            api.keys((k, down) => { if (k === ' ' || k === 'ArrowUp' || k === 'w') S.hold = down; });
            api.dpad((d) => { if (d === 'up') S.hold = true; }, () => { S.hold = false; });
            api.setStatus('Hold to rise. Release to fall.');
            api.raf((dt) => {
                S.t += dt;
                S.vy += (S.hold ? -1600 : 980) * dt;
                S.vy = Math.max(-330, Math.min(440, S.vy));
                S.y += S.vy * dt;
                if (S.y < 14) { S.y = 14; S.vy = 0; }
                if (S.y > H - 14) { api.lose(S.gates * 10); return; }
                S.spawn -= dt;
                if (S.spawn <= 0) {
                    const gap = 128 - Math.min(30, S.gates * 5);
                    const gy = 46 + Math.random() * (H - 92 - gap);
                    S.pipes.push({ x: W + 10, gy, gap, passed: false });
                    S.spawn = 1.25;
                }
                const speed = 150 + S.gates * 9;
                for (const p of S.pipes) {
                    p.x -= speed * dt;
                    if (!p.passed && p.x + 28 < 70) {
                        p.passed = true; S.gates++; api.setScore(S.gates * 10);
                        if (S.gates >= 5) { draw(); api.win(50 + S.gates * 10); return; }
                    }
                    if (p.x < 90 && p.x + 30 > 56 && (S.y < p.gy + 8 || S.y > p.gy + p.gap - 8)) { draw(); api.lose(S.gates * 10); return; }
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
            }
        }
    },
    {
        id: 'nova-siege', name: 'Nova Siege', emoji: '🛸', tint: '#a78bfa', cat: 'action',
        desc: 'Slide your ship and blast drones. 3 hits and you are out.', goal: '100 points',
        mount(api) {
            const { c, g } = makeCanvas(api);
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
            api.setStatus('Drag or use arrows. Guns fire by themselves.');
            api.raf((dt) => {
                S.t += dt;
                if (S.dragX != null) S.x += (S.dragX - S.x) * Math.min(1, dt * 14);
                if (S.left) S.x -= 330 * dt;
                if (S.right) S.x += 330 * dt;
                S.x = Math.max(22, Math.min(W - 22, S.x));
                S.shoot -= dt;
                if (S.shoot <= 0) { S.bullets.push({ x: S.x, y: H - 46 }); S.shoot = 0.2; }
                S.spawn -= dt;
                if (S.spawn <= 0) { S.enemies.push({ x: 22 + Math.random() * (W - 44), y: -20, r: 15, hp: 1 }); S.spawn = Math.max(0.3, 0.85 - S.t * 0.015); }
                S.bullets.forEach(b => { b.y -= 560 * dt; });
                S.bullets = S.bullets.filter(b => b.y > -10);
                for (const e of S.enemies) {
                    e.y += (78 + S.t * 2.5) * dt;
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
                if (S.score >= 100) { api.win(S.score); return; }
            });
            function draw() {
                const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#12072b'); bg.addColorStop(1, '#05030f');
                g.fillStyle = bg; g.fillRect(0, 0, W, H);
                for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.15 + ((i * 7 + Math.floor(S.t * 20)) % 5) * 0.08) + ')'; g.fillRect((i * 97) % W, (i * 53 + S.t * 30 * (1 + (i % 3))) % H, 2, 2); }
                g.fillStyle = '#67e8f9'; S.bullets.forEach(b => g.fillRect(b.x - 2, b.y, 4, 11));
                S.enemies.forEach(e => { g.fillStyle = '#f472b6'; g.beginPath(); g.arc(e.x, e.y, e.r, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(e.x - 5, e.y - 3, 2.4, 0, Math.PI * 2); g.fill(); });
                g.fillStyle = '#a78bfa'; g.beginPath(); g.moveTo(S.x, H - 62); g.lineTo(S.x - 20, H - 34); g.lineTo(S.x + 20, H - 34); g.closePath(); g.fill();
                g.fillStyle = '#fde047'; g.beginPath(); g.arc(S.x, H - 42, 6, 0, Math.PI * 2); g.fill();
                g.fillStyle = 'rgba(255,255,255,.7)'; g.font = '700 13px -apple-system, sans-serif'; g.textAlign = 'left'; g.fillText('HULL ' + '♥'.repeat(Math.max(0, S.lives)), 14, 24);
            }
        }
    },
    {
        id: 'prism-tower', name: 'Prism Tower', emoji: '🏗️', cat: 'action', tint: '#f472b6',
        desc: 'Drop the sliding prism. Do not miss the tower.', goal: '8 blocks',
        mount(api) {
            const { c, g } = makeCanvas(api);
            const baseW = 130;
            const S = { blocks: [{ x: (W - baseW) / 2, w: baseW }], cur: { x: 0, w: baseW, dir: 1, y: 0 }, t: 0 };
            const drop = () => {
                if (S.locked) return;
                const below = S.blocks[S.blocks.length - 1];
                const left = Math.max(S.cur.x, below.x), right = Math.min(S.cur.x + S.cur.w, below.x + below.w);
                if (right - left < 8) { draw(); S.locked = true; api.lose((S.blocks.length - 1) * 10); return; }
                S.blocks.push({ x: left, w: right - left });
                api.setScore((S.blocks.length - 1) * 10);
                if (S.blocks.length > 8) { draw(); S.locked = true; api.win(100); return; }
                S.cur = { x: Math.random() < 0.5 ? 0 : W - (right - left), w: right - left, dir: S.cur.dir, y: 0 };
            };
            api.listen(c, 'pointerdown', (e) => { e.preventDefault(); drop(); });
            api.keys((k, down) => { if (down && (k === ' ' || k === 'ArrowDown' || k === 'Enter')) drop(); });
            api.dpad((d) => { if (d === 'up' || d === 'down') drop(); });
            api.setStatus('Tap or press Space to drop the block.');
            api.raf((dt) => {
                S.t += dt;
                const speed = 150 + S.blocks.length * 18;
                S.cur.x += S.cur.dir * speed * dt;
                if (S.cur.x <= 0) { S.cur.x = 0; S.cur.dir = 1; }
                if (S.cur.x + S.cur.w >= W) { S.cur.x = W - S.cur.w; S.cur.dir = -1; }
                draw();
            });
            function draw() {
                const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1b0a2e'); bg.addColorStop(1, '#08040f');
                g.fillStyle = bg; g.fillRect(0, 0, W, H);
                const total = 8, bh = 42, gap = 4, y0 = H - 26;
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
                g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '700 12px -apple-system, sans-serif'; g.textAlign = 'center'; g.fillText('Level ' + Math.min(total, S.blocks.length) + ' / 8', W / 2, H - 8);
            }
        }
    },
    {
        id: 'glow-serpent', name: 'Glow Serpent', emoji: '🐍', cat: 'action', tint: '#34d399',
        desc: 'Eat 5 orbs. Do not bite your tail or the walls.', goal: '5 orbs',
        mount(api) {
            const { c, g } = makeCanvas(api);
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
                const every = Math.max(0.09, 0.19 - S.orbs * 0.012);
                if (S.clock < every) { draw(); return; }
                S.clock = 0;
                S.dir = S.next;
                const head = { x: S.snake[0].x + S.dir.x, y: S.snake[0].y + S.dir.y };
                if (head.x < 0 || head.y < 0 || head.x >= N || head.y >= N || S.snake.some(s => s.x === head.x && s.y === head.y)) { draw(); api.lose(S.orbs * 20); return; }
                S.snake.unshift(head);
                if (head.x === S.food.x && head.y === S.food.y) {
                    S.orbs++; api.setScore(S.orbs * 20); place();
                    if (S.orbs >= 5) { draw(); api.win(100); return; }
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
                g.fillStyle = 'rgba(255,255,255,.65)'; g.font = '700 13px -apple-system, sans-serif'; g.textAlign = 'left'; g.fillText('Orbs ' + S.orbs + ' / 5', 14, 24);
            }
        }
    },
    {
        id: 'merge-reactor', name: 'Merge Reactor', emoji: '🧪', cat: 'puzzle', tint: '#fbbf24',
        desc: 'Slide and merge equal cells. Build the 512 core.', goal: '512 tile',
        mount(api) {
            const { c, g } = makeCanvas(api);
            const N = 4, pad = 16, top = 56, size = W - pad * 2, cell = (size - 10 * (N - 1)) / N;
            const S = { b: [], score: 0, over: false };
            const COLORS = { 2: '#1e3a5f', 4: '#1d4ed8', 8: '#0e7490', 16: '#0f766e', 32: '#15803d', 64: '#a16207', 128: '#b45309', 256: '#c2410c', 512: '#be123c', 1024: '#7c3aed', 2048: '#facc15' };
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
                if (S.b.includes(512)) { S.over = true; api.win(100 + S.score); return; }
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
                        g.font = '800 ' + (v >= 1024 ? 26 : v >= 128 ? 30 : 36) + 'px -apple-system, sans-serif';
                        g.textAlign = 'center'; g.textBaseline = 'middle';
                        g.fillText(String(v), x + cell / 2, y + cell / 2 + 2);
                        g.textBaseline = 'alphabetic';
                    }
                }
                g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '700 13px -apple-system, sans-serif'; g.textAlign = 'left'; g.fillText('Goal: build 512', pad, 30);
            }
        }
    },
    {
        id: 'meteor-dodge', name: 'Meteor Dodge', emoji: '☄️', cat: 'action', tint: '#fb7185',
        desc: 'Catch 8 stars and dodge the falling meteors.', goal: '8 stars',
        mount(api) {
            const { c, g } = makeCanvas(api);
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
                    S.objects.push({ x: 24 + Math.random() * (W - 48), y: -20, star, r: star ? 11 : 16, vy: (star ? 120 : 150) + Math.random() * 80 + S.t * 3 });
                    S.spawn = Math.max(0.22, 0.55 - S.t * 0.012);
                }
                for (const o of S.objects) {
                    o.y += o.vy * dt;
                    if (o.dead) continue;
                    if (Math.hypot(o.x - S.x, o.y - 40) < o.r + 16) {
                        o.dead = true;
                        if (o.star) { S.stars++; api.setScore(S.stars * 10); if (S.stars >= 8) { draw(); api.win(80); return; } }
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
                g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '700 13px -apple-system, sans-serif'; g.textAlign = 'left'; g.fillText('Stars ' + S.stars + ' / 8', 14, 22);
            }
        }
    },
    {
        id: 'paddle-pulse', name: 'Paddle Pulse', emoji: '🧱', cat: 'action', tint: '#22d3ee',
        desc: 'Bounce the orb and clear all 24 bricks. One miss ends it.', goal: 'all bricks',
        mount(api) {
            const { c, g } = makeCanvas(api);
            const S = { px: W / 2, ball: null, bricks: [], left: false, right: false, dragX: null, t: 0, launched: false };
            for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) S.bricks.push({ x: 14 + k * 56, y: 60 + r * 26, w: 50, h: 18, alive: true, r });
            const BC = ['#f472b6', '#fb923c', '#fde047', '#4ade80'];
            const launch = () => { if (S.launched) return; S.launched = true; const a = (-70 + Math.random() * 40 - 20) * Math.PI / 180; S.ball = { x: S.px, y: H - 52, vx: Math.sin(a) * 300, vy: -Math.cos(a) * 300 }; };
            const move = (e) => { S.dragX = canvasPoint(c, e).x; launch(); };
            api.listen(c, 'pointerdown', move); api.listen(c, 'pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') move(e); });
            api.listen(c, 'pointerup', () => { S.dragX = null; });
            api.keys((k, down) => { if (k === 'ArrowLeft' || k === 'a') S.left = down; if (k === 'ArrowRight' || k === 'd') S.right = down; if (down && k === ' ') launch(); });
            api.dpad((d) => { if (d === 'left') S.left = true; if (d === 'right') S.right = true; });
            api.setStatus('Drag, use arrows or tap Space to launch.');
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
                            if (alive === 0) { draw(); api.win(120); return; }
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
                g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '700 13px -apple-system, sans-serif'; g.textAlign = 'left'; g.fillText('Bricks ' + S.bricks.filter(b => !b.alive).length + ' / 24', 14, 30);
            }
        }
    },
    {
        id: 'sky-hopper', name: 'Sky Hopper', emoji: '🐇', cat: 'action', tint: '#facc15',
        desc: 'Jump over 10 crystal spikes. Do not touch them.', goal: '10 jumps',
        mount(api) {
            const { c, g } = makeCanvas(api);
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
                if (S.spawn <= 0) { const n = Math.random() < 0.3 && S.passed >= 3 ? 2 : 1; for (let i = 0; i < n; i++) S.obs.push({ x: W + 20 + i * 58, w: 22, h: 30 + Math.random() * 22, passed: false }); S.spawn = Math.max(0.85, 1.5 - S.passed * 0.04); }
                const speed = 210 + S.passed * 8;
                for (const o of S.obs) {
                    o.x -= speed * dt;
                    if (!o.passed && o.x + o.w < S.x) { o.passed = true; S.passed++; api.setScore(S.passed * 10); if (S.passed >= 10) { draw(); api.win(100); return; } }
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
                g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '700 13px -apple-system, sans-serif'; g.textAlign = 'left'; g.fillText('Spikes ' + S.passed + ' / 10', 14, 24);
            }
        }
    },
    {
        id: 'color-rush', name: 'Color Rush', emoji: '🎨', cat: 'puzzle', tint: '#f472b6',
        desc: 'Pick the INK color of the word, not the word itself. 10 right wins.', goal: '10 right',
        mount(api) {
            const COLORS = [{ n: 'Red', c: '#ef4444' }, { n: 'Green', c: '#22c55e' }, { n: 'Blue', c: '#3b82f6' }, { n: 'Yellow', c: '#eab308' }];
            const S = { right: 0, wrong: 0, ink: null, word: null, lock: false, left: 35 };
            const panel = el('div', 'za-panel');
            panel.innerHTML = '<div class="za-sub" id="cr-timer">35s</div><div class="za-rush-word" id="cr-word">Ready</div><div class="za-opts" id="cr-opts"></div><div class="za-sub" id="cr-msg">Tap the color of the ink.</div>';
            api.stage.appendChild(panel);
            const opts = panel.querySelector('#cr-opts');
            COLORS.forEach(col => { const b = el('button', 'za-btn za-color-btn', col.n); b.style.background = col.c; b.onclick = () => pick(col); opts.appendChild(b); });
            const next = () => {
                S.ink = COLORS[Math.floor(Math.random() * 4)];
                let w; do { w = COLORS[Math.floor(Math.random() * 4)]; } while (w.n === S.ink.n);
                S.word = w;
                const wEl = panel.querySelector('#cr-word'); wEl.textContent = w.n; wEl.style.color = S.ink.c;
            };
            const pick = (col) => {
                if (S.lock) return;
                if (col.n === S.ink.n) { S.right++; api.setScore(S.right * 10); panel.querySelector('#cr-msg').textContent = 'Correct!'; if (S.right >= 10) { S.lock = true; api.win(100); return; } next(); }
                else { S.wrong++; panel.querySelector('#cr-msg').textContent = 'Wrong ink. You have ' + Math.max(0, 3 - S.wrong) + ' tries left.'; if (S.wrong >= 3) { S.lock = true; api.lose(S.right * 10); return; } }
            };
            next();
            api.interval(() => { S.left--; const t = panel.querySelector('#cr-timer'); if (t) t.textContent = S.left + 's'; if (S.left <= 0) api.lose(S.right * 10); }, 1000);
            api.setStatus('Match the ink color.');
        }
    },
    {
        id: 'reflex-grid', name: 'Reflex Grid', emoji: '⚡', cat: 'puzzle', tint: '#fde047',
        desc: 'Tap 12 lit tiles before the 25 second timer runs out.', goal: '12 hits',
        mount(api) {
            const S = { hits: 0, left: 25, lit: -1, lock: false };
            const panel = el('div', 'za-panel');
            panel.innerHTML = '<div class="za-sub" id="rf-timer">25s left</div><div class="za-grid4x4" id="rf-grid"></div><div class="za-sub">Tap the glowing tile.</div>';
            api.stage.appendChild(panel);
            const grid = panel.querySelector('#rf-grid');
            const tiles = [];
            for (let i = 0; i < 16; i++) {
                const b = el('button', 'za-tile');
                b.onclick = () => {
                    if (S.lock || i !== S.lit) return;
                    S.lit = -1; b.classList.remove('lit'); S.hits++; api.setScore(S.hits * 10);
                    if (S.hits >= 12) { api.win(120); return; }
                    light();
                };
                tiles.push(b); grid.appendChild(b);
            }
            const light = () => { S.lit = Math.floor(Math.random() * 16); tiles[S.lit].classList.add('lit'); };
            api.timeout(light, 350);
            api.interval(() => { S.left--; const t = panel.querySelector('#rf-timer'); if (t) t.textContent = S.left + 's left'; if (S.left <= 0) api.lose(S.hits * 10); }, 1000);
            api.setStatus('Be fast.');
        }
    },
    {
        id: 'digit-dash', name: 'Digit Dash', emoji: '➗', cat: 'puzzle', tint: '#60a5fa',
        desc: 'Solve 8 quick math questions. Three wrong answers end the run.', goal: '8 right',
        mount(api) {
            const S = { right: 0, wrong: 0, answer: 0 };
            const panel = el('div', 'za-panel');
            panel.innerHTML = '<div class="za-sub" id="dd-streak">0 / 8 correct</div><div class="za-big" id="dd-q">—</div><div class="za-opts" id="dd-opts"></div><div class="za-sub" id="dd-msg">Pick the answer.</div>';
            api.stage.appendChild(panel);
            const opts = panel.querySelector('#dd-opts');
            const next = () => {
                const ops = ['+', '−', '×']; const op = ops[Math.floor(Math.random() * 3)];
                const a = 2 + Math.floor(Math.random() * (op === '×' ? 10 : 30)), b = 2 + Math.floor(Math.random() * (op === '×' ? 10 : 25));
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
                    panel.querySelector('#dd-streak').textContent = S.right + ' / 8 correct';
                    if (S.right >= 8) { S.lock = true; api.win(100); return; }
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
        id: 'aim-arc', name: 'Aim Arc', emoji: '🎯', cat: 'puzzle', tint: '#fb923c',
        desc: 'Tap 8 moving targets. Three misses and the round ends.', goal: '8 hits',
        mount(api) {
            const S = { hits: 0, miss: 0, target: null, lock: false };
            const panel = el('div', 'za-panel');
            panel.innerHTML = '<div class="za-sub" id="aa-msg">Tap the glowing target.</div><div class="za-aim-area" id="aa-area"></div>';
            api.stage.appendChild(panel);
            const area = panel.querySelector('#aa-area');
            const spawn = () => {
                if (S.lock) return;
                if (S.target) { S.target.remove(); S.miss++; panel.querySelector('#aa-msg').textContent = 'Missed! ' + Math.max(0, 3 - S.miss) + ' misses left.'; if (S.miss >= 3) { api.lose(S.hits * 10); return; } }
                const t = el('button', 'za-target', '◎');
                t.style.left = (8 + Math.random() * 76) + '%'; t.style.top = (8 + Math.random() * 72) + '%';
                const born = performance.now();
                t.onclick = () => {
                    if (S.lock || S.target !== t) return;
                    S.hits++; api.setScore(S.hits * 10); api.setStatus(S.hits + ' / 8 targets hit');
                    S.target.remove(); S.target = null;
                    if (S.hits >= 8) { api.win(100); return; }
                    api.timeout(spawn, 280);
                };
                t._born = born; S.target = t; area.appendChild(t);
                api.timeout(() => { if (S.target === t) spawn(); }, 1500);
            };
            api.timeout(spawn, 300);
            api.setStatus('Quick hands.');
        }
    },
    {
        id: 'echo-pairs', name: 'Echo Pairs', emoji: '🃏', cat: 'puzzle', tint: '#c084fc',
        desc: 'Match all 8 pairs before 90 seconds run out.', goal: 'all pairs',
        mount(api) {
            const ICONS = ['🍩', '🚀', '🐙', '🌵', '🎧', '🍕', '🦊', '⚡'];
            const deck = shuffle([...ICONS, ...ICONS]);
            const S = { open: [], matched: 0, left: 90, lock: false, moves: 0 };
            const panel = el('div', 'za-panel');
            panel.innerHTML = '<div class="za-sub" id="ep-timer">90s left</div><div class="za-cards" id="ep-grid"></div><div class="za-sub" id="ep-msg">Find the matching pairs.</div>';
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
                card.el.classList.add('open'); card.el.innerHTML = '<span>' + card.icon + '</span>';
                S.open.push(i);
                if (S.open.length === 2) {
                    S.moves++;
                    const [a, b] = S.open;
                    if (cards[a].icon === cards[b].icon) {
                        cards[a].done = cards[b].done = true; cards[a].el.classList.add('done'); cards[b].el.classList.add('done');
                        S.open = []; S.matched++; api.setScore(S.matched * 10);
                        if (S.matched >= 8) api.win(60 + S.left);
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
            api.interval(() => { S.left--; const t = panel.querySelector('#ep-timer'); if (t) t.textContent = S.left + 's left'; if (S.left <= 0) api.lose(S.matched * 10); }, 1000);
            api.setStatus('Remember where each icon is.');
        }
    },
    {
        id: 'glyph-trap', name: 'Glyph Trap', emoji: '🔤', cat: 'puzzle', tint: '#f97316',
        desc: 'Guess the hidden word. Six wrong letters spring the trap.', goal: 'guess the word',
        mount(api) {
            const WORDS = [
                { w: 'ORBIT', h: 'The path of a moon or satellite' }, { w: 'PRISM', h: 'Glass that splits light into colors' },
                { w: 'QUARTZ', h: 'A common crystal in watches' }, { w: 'NEBULA', h: 'A cloud of gas and dust in space' },
                { w: 'PIXEL', h: 'A tiny dot on a screen' }, { w: 'CIPHER', h: 'A secret code' },
                { w: 'VOLCANO', h: 'A mountain that can erupt' }, { w: 'GLACIER', h: 'A slow river of ice' },
                { w: 'COMPASS', h: 'A tool that points north' }, { w: 'LANTERN', h: 'A portable light in a case' }
            ];
            const pickW = WORDS[Math.floor(Math.random() * WORDS.length)];
            const S = { wrong: 0, guessed: new Set(), over: false };
            const panel = el('div', 'za-panel');
            panel.innerHTML = '<div class="za-sub" id="gt-hint">Hint: ' + esc(pickW.h) + '</div><div class="za-word" id="gt-word"></div><div class="za-sub" id="gt-lives">6 misses left</div><div class="za-letters" id="gt-letters"></div>';
            api.stage.appendChild(panel);
            const wordEl = panel.querySelector('#gt-word');
            const lives = panel.querySelector('#gt-lives');
            const drawWord = () => { wordEl.textContent = pickW.w.split('').map(ch => S.guessed.has(ch) ? ch : '_').join(' '); };
            drawWord();
            const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
            const letters = panel.querySelector('#gt-letters');
            alpha.forEach(ch => {
                const b = el('button', 'za-btn za-letter', ch);
                b.onclick = () => {
                    if (S.over || S.guessed.has(ch) || b.disabled) return;
                    S.guessed.add(ch); b.disabled = true;
                    if (pickW.w.includes(ch)) {
                        b.classList.add('good'); drawWord();
                        if (pickW.w.split('').every(c => S.guessed.has(c))) { S.over = true; api.setScore(60); api.win(60); }
                    } else {
                        b.classList.add('bad'); S.wrong++; lives.textContent = (6 - S.wrong) + ' misses left';
                        if (S.wrong >= 6) { S.over = true; drawWord(); api.lose(0); }
                    }
                };
                letters.appendChild(b);
            });
            api.setStatus('Pick letters to reveal the word.');
        }
    },
    {
        id: 'minefield-zero', name: 'Minefield Zero', emoji: '💣', cat: 'puzzle', tint: '#94a3b8',
        desc: 'Flag 10 mines and open every safe cell on the 8x8 field.', goal: 'clear the field',
        mount(api) {
            const N = 8, MINES = 10;
            const S = { cells: [], started: false, openCount: 0, flagMode: false, over: false };
            for (let i = 0; i < N * N; i++) S.cells.push({ mine: false, open: false, flag: false, n: 0 });
            const panel = el('div', 'za-panel');
            panel.innerHTML = '<div class="za-row"><button class="za-btn" id="mf-flag">Flag mode: Off</button><span class="za-sub" id="mf-count">Mines: 10</span></div><div class="za-mines" id="mf-grid"></div>';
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
                    if (c.open) { b.classList.add('open'); b.innerHTML = c.mine ? '💥' : (c.n ? '<span class="mn' + c.n + '">' + c.n + '</span>' : ''); }
                    else if (c.flag) { b.classList.add('flag'); b.textContent = '🚩'; }
                    if (boom && c.mine && !c.flag) b.classList.add('boom');
                    b.onclick = () => {
                        if (S.over) return;
                        if (S.flagMode) { if (!c.open) { c.flag = !c.flag; render(); } return; }
                        if (!S.started) plant(i);
                        if (c.open || c.flag) return;
                        reveal(i);
                        if (!S.over) { api.setScore(S.openCount * 5); render(); if (S.openCount >= N * N - MINES) { S.over = true; api.win(100); } }
                    };
                    grid.appendChild(b);
                });
            };
            render();
            api.setStatus('First tap is always safe. Use flag mode to mark mines.');
        }
    },
    {
        id: 'triple-grid', name: 'Triple Grid', emoji: '⭕', cat: 'board', tint: '#2dd4bf',
        desc: 'Beat the Arcade CPU at tic-tac-toe. A draw also passes.', goal: 'win or draw',
        mount(api) {
            const S = { b: Array(9).fill(''), over: false, lock: false };
            const panel = el('div', 'za-panel');
            panel.innerHTML = '<div class="za-sub" id="tg-msg">You are X. Tap a square.</div><div class="za-grid3" id="tg-grid"></div>';
            api.stage.appendChild(panel);
            const grid = panel.querySelector('#tg-grid');
            const msg = panel.querySelector('#tg-msg');
            const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
            const winner = (b) => { for (const [a, c, d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a]; return b.every(Boolean) ? 'draw' : ''; };
            const mm = (b, me, depth) => {
                const w = winner(b); if (w === 'X') return 10 - depth; if (w === 'O') return depth - 10; if (w === 'draw') return 0;
                const scores = [], moves = [];
                for (let i = 0; i < 9; i++) if (!b[i]) { b[i] = me; scores.push(mm(b, me === 'X' ? 'O' : 'X', depth + 1)); moves.push(i); b[i] = ''; }
                const best = me === 'X' ? Math.max(...scores) : Math.min(...scores);
                return best;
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
            const play = (i) => {
                if (S.over || S.lock || S.b[i]) return;
                S.b[i] = 'X'; render();
                let w = winner(S.b);
                if (w === 'X') { S.over = true; api.setScore(100); api.win(100); return; }
                if (w === 'draw') { S.over = true; api.setScore(50); api.setStatus('Draw. A draw counts as passed.'); api.win(50); return; }
                S.lock = true; msg.textContent = 'CPU is thinking...';
                api.timeout(() => {
                    const m = cpuMove(); if (m >= 0) S.b[m] = 'O'; render();
                    w = winner(S.b);
                    if (w === 'O') { S.over = true; api.lose(0); return; }
                    if (w === 'draw') { S.over = true; api.setScore(50); api.setStatus('Draw. A draw counts as passed.'); api.win(50); return; }
                    S.lock = false; msg.textContent = 'Your turn.';
                }, 320);
            };
            render();
            api.setStatus('You are X.');
        }
    },
    {
        id: 'lumen-flip', name: 'Lumen Flip', emoji: '💡', cat: 'puzzle', tint: '#fbbf24',
        desc: 'Tap lamps to flip them and their neighbors. Turn all 16 off.', goal: 'all lights off',
        mount(api) {
            const N = 4, S = { on: Array(16).fill(false), moves: 0, over: false };
            const toggle = (i) => { const r = Math.floor(i / N), c = i % N; [[0,0],[1,0],[-1,0],[0,1],[0,-1]].forEach(([dr, dc]) => { const rr2 = r + dr, cc = c + dc; if (rr2 >= 0 && rr2 < N && cc >= 0 && cc < N) S.on[rr2 * N + cc] = !S.on[rr2 * N + cc]; }); };
            for (let k = 0; k < 9; k++) toggle(Math.floor(Math.random() * 16));
            if (S.on.every(v => !v)) toggle(5);
            const panel = el('div', 'za-panel');
            panel.innerHTML = '<div class="za-sub" id="lf-msg">Turn every lamp off.</div><div class="za-grid4" id="lf-grid"></div>';
            api.stage.appendChild(panel);
            const grid = panel.querySelector('#lf-grid');
            const render = () => {
                grid.innerHTML = '';
                S.on.forEach((v, i) => { const b = el('button', 'za-lamp' + (v ? ' on' : ''), v ? '💡' : ''); b.onclick = () => { if (S.over) return; S.moves++; toggle(i); render(); if (S.on.every(x => !x)) { S.over = true; api.setScore(80); api.win(80); } }; grid.appendChild(b); });
            };
            render();
            api.setStatus('Each tap flips a cross of five lamps.');
        }
    },
    {
        id: 'line-forge', name: 'Line Forge', emoji: '🔴', cat: 'board', tint: '#f87171',
        desc: 'Drop discs and connect four before the Arcade CPU. A full board is a draw and passes.', goal: 'connect 4',
        mount(api) {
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
                for (const c of [3,2,4,1,5,0,6]) { if (S.b[0][c]) continue; const r = drop(S.b, c, 2); const sc = search(S.b, 3, -Infinity, Infinity, false); S.b[r][c] = 0; if (sc > best) { best = sc; pick = c; } }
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
                if (winAt(S.b, r, c, 1)) { S.over = true; api.setScore(100); api.win(100); return; }
                if (!valid(S.b).length) { S.over = true; api.setScore(50); api.setStatus('Draw. A draw counts as passed.'); api.win(50); return; }
                S.lock = true; msg.textContent = 'CPU is thinking...';
                api.timeout(() => {
                    const cc = cpu(); r = drop(S.b, cc, 2); render();
                    if (winAt(S.b, r, cc, 2)) { S.over = true; api.lose(0); return; }
                    if (!valid(S.b).length) { S.over = true; api.setScore(50); api.setStatus('Draw. A draw counts as passed.'); api.win(50); return; }
                    S.lock = false; msg.textContent = 'Your turn.';
                }, 300);
            };
            render();
            api.setStatus('You are red.');
        }
    },
    {
        id: 'crown-gambit', name: 'Crown Gambit', emoji: '♞', cat: 'board', tint: '#eab308',
        desc: 'Play chess against the Arcade AI. Checkmate wins; a stalemate draw passes.', goal: 'checkmate or draw',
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
                if (!inChk) { api.setScore(50); api.setStatus('Stalemate. A draw counts as passed.'); S.turn = ''; render(); api.win(50); return true; }
                if (forWhite) { S.turn = ''; render(); api.lose(0); } else { S.turn = ''; render(); api.setScore(100); api.win(100); }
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
                    const sc = search(nb, true, 2, -Infinity, Infinity) + Math.random() * 6;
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
        id: 'royal-jump', name: 'Royal Jump', emoji: '⛀', cat: 'board', tint: '#fb7185',
        desc: 'Win checkers against the Arcade AI. Captures are mandatory.', goal: 'take every piece',
        mount(api) {
            const b = Array(64).fill(0);
            for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2 === 1) b[r * 8 + c] = 3;
            for (let r = 5; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2 === 1) b[r * 8 + c] = 1;
            const side = p => p === 0 ? 0 : (p <= 2 ? 1 : 2);
            const isKing = p => p === 2 || p === 4;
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
                if (!moves(2, -1).length) { S.over = true; api.setScore(100); api.setStatus('You cleared the board!'); api.win(100); return; }
                msg.textContent = 'Arcade AI is thinking...';
                api.timeout(aiTurn, 280);
            };
            const aiTurn = () => {
                if (S.over) return;
                const ms = moves(2, -1);
                if (!ms.length) { S.over = true; S.turn = 0; render(); return; }
                const isCap = ms[0].cap >= 0;
                let m = ms[Math.floor(Math.random() * ms.length)];
                if (isCap) { for (const cand of ms) { const nb = apply(S.b, cand, 2); const saved = S.b; S.b = nb; const chainNext = moves(2, cand.to).length > 0; S.b = saved; if (chainNext) { m = cand; break; } } }
                S.b = apply(S.b, m, 2);
                if (isCap) {
                    let cur = m, chainGuard = 0;
                    while (chainGuard++ < 12) {
                        const next = moves(2, cur.to); if (!next.length) break;
                        let pick = next[0];
                        for (const cand of next) { const nb = apply(S.b, cand, 2); const saved = S.b; S.b = nb; const more = moves(2, cand.to).length > 0; S.b = saved; if (more) { pick = cand; break; } }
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
                    if (!moves(2, -1).length) { S.over = true; S.sel = -1; render(); api.setScore(100); api.setStatus('You cleared the board!'); api.win(100); return; }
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
        id: 'chroma-wilds', name: 'Chroma Wilds', emoji: '🃏', cat: 'board', tint: '#a855f7',
        desc: 'An UNO-style card duel. Empty your hand before the Arcade AI.', goal: 'empty your hand',
        mount(api) {
            const COL = { r: '#ef4444', y: '#eab308', g: '#22c55e', b: '#3b82f6', w: '#1f2937' };
            const CNAME = { r: 'Red', y: 'Yellow', g: 'Green', b: 'Blue', w: 'Wild' };
            const LABEL = c => c.t === 'num' ? String(c.n) : c.t === 'skip' ? '⊘' : c.t === 'rev' ? '⇄' : c.t === 'd2' ? '+2' : c.t === 'w4' ? 'Wild +4' : 'Wild';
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
            for (let i = 0; i < 7; i++) { S.you.push(drawCard()); S.ai.push(drawCard()); }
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
                if (S.you.length === 0) { S.over = true; api.setScore(100); api.setStatus('You played your last card!'); api.win(100); return; }
                if (S.you.length === 1) msg.textContent = 'UNO! One card left.';
                applyEffectAndPass(c, true);
            };
            const aiTurn = () => {
                if (S.over) return;
                S.turn = 'ai'; S.busy = true; render();
                let idx = S.ai.findIndex(c => c.c !== 'w' && playable(c));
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
        id: 'animalcrossingwildworld', name: 'animalcrossingwildworld', emoji: '🏝️', cat: 'web', tint: '#22c55e', external: true,
        desc: 'Animal Crossing - Wild World (USA) for Nintendo DS. Runs in a browser emulator and loads from a CDN.', goal: 'Just play',
        mount(api) {
            const frame = el('iframe', 'za-frame');
            frame.src = 'animalcrossingwildworld.html';
            frame.title = 'animalcrossingwildworld';
            frame.allow = 'fullscreen; autoplay; gamepad';
            frame.setAttribute('allowfullscreen', '');
            api.stage.appendChild(frame);
            api.setStatus('External game. Score and leaderboard are off.');
        }
    }
];
const GAME_BY_ID = {};
GAMES.forEach(g => { GAME_BY_ID[g.id] = g; });
const CATS = [['all', 'All'], ['action', 'Action'], ['puzzle', 'Puzzle'], ['board', 'Board & Cards'], ['web', 'Web Game']];

function localBest(id) { return Number(localStorage.getItem('zynkos_za_best_' + id) || 0); }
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
    const list = GAMES.filter(g => (lobbyFilter === 'all' || g.cat === lobbyFilter) && (!q || (g.name + ' ' + g.desc).toLowerCase().includes(q)));
    root.innerHTML = `
        <div class="za-hero">
            <div>
                <div class="za-hero-kicker">ZYNKARCADE</div>
                <div class="za-hero-title">${GAMES.length} games</div>
                <div class="za-hero-sub">Pass a round: always +5 Z-credits. 10% chance of +25 XP.</div>
            </div>
            <div class="za-hero-stats">
                <div><b>${localWins()}</b><span>Rounds won</span></div>
                <div><b>${(typeof currentUser !== 'undefined' && currentUser && currentUser.z_credits) || 0}</b><span>Z-credits</span></div>
            </div>
        </div>
        <div class="za-tools">
            <input class="ios-input" id="za-search" placeholder="Search games..." value="${esc(lobbySearch)}" oninput="ZA.setSearch(this.value)" autocomplete="off">
            <div class="za-chips">${CATS.map(([k, n]) => `<button class="ch-pill ${lobbyFilter === k ? 'active' : ''}" onclick="ZA.setFilter('${k}')">${n}</button>`).join('')}</div>
        </div>
        <div class="za-grid">${list.map(g => {
            const best = localBest(g.id);
            return `<button class="za-card-game" style="--tint:${g.tint}" onclick="ZA.play('${g.id}')">
                <span class="za-emoji">${g.emoji}</span>
                <span class="za-game-name">${esc(g.name)}</span>
                <span class="za-game-desc">${esc(g.desc)}</span>
                <span class="za-game-foot"><span>🎯 ${esc(g.goal)}</span>${best ? `<span>Best ${best}</span>` : '<span>New</span>'}</span>
            </button>`;
        }).join('') || '<div class="za-empty">No games match that search.</div>'}</div>
    `;
}

function renderPlayShell(def) {
    root.innerHTML = `
        <div class="za-play">
            <div class="za-playbar">
                <button class="ios-link-btn" onclick="ZA.toLobby()">‹ All games</button>
                <div class="za-play-title">${def.emoji} ${esc(def.name)}</div>
                <button class="ios-link-btn" onclick="ZA.showBoard('${def.id}')">🏆 Scores</button>
            </div>
            <div class="za-hud">
                <div class="za-hud-cell"><span>Score</span><b id="za-score">0</b></div>
                <div class="za-hud-cell"><span>Goal</span><b>${def.external ? '—' : esc(def.goal)}</b></div>
                <div class="za-status" id="za-status">${def.external ? 'Loading...' : 'Get ready...'}</div>
            </div>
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

function recordRound(def, pts, won) {
    const user = (typeof currentUser !== 'undefined' && currentUser && currentUser.id) ? currentUser : null;
    if (user && typeof qEvent === 'function') qEvent('arcade', 1);
    if (!won) return null;
    const best = Math.max(localBest(def.id), pts);
    try { localStorage.setItem('zynkos_za_best_' + def.id, String(best)); localStorage.setItem('zynkos_za_wins', String(localWins() + 1)); } catch (_) {}
    bumpLocalBoard(def.id, pts);
    let credits = 0, xp = 0;
    if (user) {
        user.z_credits = (Number(user.z_credits) || 0) + 5;
        credits = 5;
        if (typeof persistProfile === 'function') persistProfile();
        if (typeof updateBalanceLabels === 'function') updateBalanceLabels();
        if (Math.random() < 0.1) { xp = 25; if (typeof awardXp === 'function') awardXp(xp, 'Arcade win'); }
        if (typeof sbClient !== 'undefined' && sbClient) {
            try { sbClient.rpc('arcade_submit_score', { p_game: def.id, p_score: Math.round(pts), p_round_won: true }).then(() => {}, () => {}); } catch (_) {}
        }
    }
    return { credits, xp, best };
}

function showOverlay(def, won, pts, reward) {
    const stage = active && active.stage;
    if (!stage) return;
    const box = el('div', 'za-overlay');
    const lines = [];
    if (won) {
        if (reward && reward.credits) lines.push(`<div class="za-reward">+${reward.credits} Z-credits</div>`);
        if (reward && reward.xp) lines.push(`<div class="za-reward xp">Lucky roll: +${reward.xp} XP (10% chance)</div>`);
        else if (reward && reward.credits) lines.push('<div class="za-reward muted">No XP this time. The XP roll has a 10% chance each round.</div>');
        if (!reward || !reward.credits) lines.push('<div class="za-reward muted">Sign in to earn Z-credits and XP.</div>');
    } else {
        lines.push('<div class="za-reward muted">No reward this time. Pass the round to earn +5 Z-credits.</div>');
    }
    box.innerHTML = `
        <div class="za-result ${won ? 'win' : 'lose'}">${won ? '🎉 Round Passed!' : '💥 Round Over'}</div>
        <div class="za-sub">${esc(def.name)} • Score ${Math.round(pts)}${localBest(def.id) ? ` • Best ${localBest(def.id)}` : ''}</div>
        ${lines.join('')}
        <div class="za-overlay-btns">
            <button class="ios-btn" onclick="ZA.play('${def.id}')">Play Again</button>
            <button class="ios-btn secondary" onclick="ZA.showBoard('${def.id}')">Leaderboard</button>
            <button class="ios-btn secondary" onclick="ZA.toLobby()">All Games</button>
        </div>`;
    stage.appendChild(box);
}

function finishRound(won, pts) {
    const a = active;
    if (!a || a.done) return;
    a.done = true;
    runCleanups(a);
    const def = a.def;
    const reward = recordRound(def, pts, won);
    updateWidget();
    showOverlay(def, won, pts, reward);
}

function mountGame(def) {
    stopActive();
    renderPlayShell(def);
    const stage = document.getElementById('za-stage');
    const scoreEl = document.getElementById('za-score');
    const statusEl = document.getElementById('za-status');
    const a = { def, cleanups: [], cleaned: false, done: false, stage };
    active = a;
    const api = {
        def, stage,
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
                <div class="za-play-title">🏆 Leaderboard</div>
                <button class="ios-link-btn" onclick="ZA.backToGame()">Play</button>
            </div>
            <div class="za-chips za-board-chips">${GAMES.map(g => `<button class="ch-pill ${g.id === boardGameId ? 'active' : ''}" onclick="ZA.showBoard('${g.id}')">${g.emoji} ${esc(g.name)}</button>`).join('')}</div>
            <div class="glass-card za-board-head">
                <div class="za-board-game">${def.emoji} ${esc(def.name)}</div>
                <div class="za-sub">${esc(def.desc)}</div>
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
        const medal = r.rank === 1 ? '🥇' : r.rank === 2 ? '🥈' : r.rank === 3 ? '🥉' : '#' + r.rank;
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
ZA.play = function (id) {
    const def = GAME_BY_ID[id];
    if (!def) return;
    currentGameId = id;
    if (typeof openApp === 'function') openApp('arcade');
    root = document.getElementById('za-root');
    if (!root) return;
    if (typeof playUiTap === 'function') playUiTap();
    mountGame(def);
    updateWidget();
};
ZA.stop = function () {
    stopActive();
    if (root) root.querySelectorAll('iframe').forEach(f => f.remove());
    view = 'lobby';
    currentGameId = null;
};
ZA.games = GAMES.map(g => ({ id: g.id, name: g.name, emoji: g.emoji, desc: g.desc, goal: g.goal, tint: g.tint, external: Boolean(g.external), cat: g.cat }));

window.addEventListener('message', (e) => {
    if (e.data && e.data.type === 'za-animalcrossingwildworld-back') ZA.toLobby();
});

window.ZA = ZA;
if (typeof window !== 'undefined') { updateWidget(); }
})();
/* Done by KingstenVibes 
