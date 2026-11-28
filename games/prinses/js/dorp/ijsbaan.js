/* ⛸️ IJsbaan in het dorp: zelf schaatsen. Tik of veeg op het ijs en de prinses (met haar eigen look)
   schaatst erheen en glijdt nog even door; achter haar blijft een spoor in het ijs. Pak de sterretjes
   (10 = een medaille), maak een pirouette of een sprongetje, en een pinguïn schaatst gezellig mee.
   Bij de koek-en-zopie maak je warme chocomelk (melk, cacao, slagroom, opdrinken).
   Aantal medailles in noor-prinses-schaatsen (ook op het bordje bij de baan). */
const IJ_KEY = 'noor-prinses-schaatsen';
const IJ_GOAL = 10;
const IJ_STARS = 3;
let ijMedals = 0;
try { ijMedals = Math.max(0, parseInt(localStorage.getItem(IJ_KEY), 10) || 0); } catch (e) {}

// Koek-en-zopie: every tap is the next step of the hot chocolate
const IJ_COCOA = [
    { cls: 'ij-s0', snd: [523] },
    { cls: 'ij-s1', snd: [392, 440] },
    { cls: 'ij-s2', snd: [440, 523] },
    { cls: 'ij-s3', snd: [659, 784, 988] },
    { cls: 'ij-s4', snd: [330, 262] }
];

defineRoom({
    key: 'ijsbaan',
    name: 'IJsbaan',
    icon: '⛸️',
    say: 'De ijsbaan! Schaatsen!',
    build(x) {
        place(el('<div class="ij-snowfall"></div>'), x, -500);
        place(el(`<div class="ij-bulbs"><svg viewBox="0 0 520 40"><path d="M0 6 Q130 34 260 6 Q390 34 520 6" stroke="#334155" stroke-width="2" fill="none"/>
            ${Array.from({ length: 13 }, (_, i) => { const bx = 20 + i * 40, by = 6 + 20 * Math.abs(Math.sin(Math.PI * bx / 260)); return `<circle cx="${bx}" cy="${by + 6}" r="6" fill="${['#f87171', '#fde047', '#4ade80', '#60a5fa', '#f9a8d4'][i % 5]}" style="animation-delay:${-i * 0.3}s"/>`; }).join('')}
        </svg></div>`), x + 30, 150);
        place(el('<div class="ij-arch"><span>⛸️ IJsbaan ⛸️</span></div>'), x + 170, 110);
        addObj(`<div class="ij-rinkobj">
            <div class="ij-ice"></div><div class="ij-boards"></div>
            <span class="sk s1">⛄</span><span class="sk s2">🐧</span>
            <div class="tap-hint" style="left:220px;top:-30px">👇</div>
        </div>`, x + 40, 280, x + 280, openSkate);
        addObj(`<div class="ij-medals"><div class="board">🥇 <b id="ijMedalCount">${ijMedals}</b></div><div class="post"></div></div>`, x + 500, 240, x + 520, (node) => {
            bounceEl(node, 'jump');
            [784, 988, 1175].forEach((f, k) => setTimeout(() => playTone(f, 0.12, 0.07, 'triangle'), k * 90));
        });
        addObj(`<div class="ij-stall">
            <div class="roof"></div><div class="sign">Koek &amp; Zopie</div>
            <div class="counter"><span class="pot">🍲</span><div class="ij-mug ij-s0" id="ijMug"><div class="ij-drink"></div><div class="ij-cream"></div></div><span class="koek">🍪</span></div>
        </div>`, x + 590, 170, x + 660, ijCocoa);
    }
});

let ijCocoaStep = 0;
function ijCocoa() {
    const mug = document.getElementById('ijMug');
    ijCocoaStep = (ijCocoaStep + 1) % IJ_COCOA.length;
    const step = IJ_COCOA[ijCocoaStep];
    mug.className = 'ij-mug ' + step.cls;
    step.snd.forEach((f, k) => setTimeout(() => playTone(f, 0.15, 0.07, 'sine'), k * 100));
    if (step.cls === 'ij-s4') {
        // Slurp
        playFreqSweep(500, 200, 0.4, 0.06);
        const r = mug.getBoundingClientRect();
        const p = screenToWorld(r.left + r.width / 2, r.top);
        burst(p.x, p.y, 12);
    }
}

/* ─────────── Schaatsen (overlay) ─────────── */
const ijEl = document.getElementById('ijOv');
let skateOpen = false;
registerOverlay(() => skateOpen, closeSkate);
const ij = { x: 0, y: 0, vx: 0, vy: 0, tx: null, ty: null, stars: [], got: 0, trail: [], raf: 0, last: 0,
    peng: { x: 0, y: 0, tx: 0, ty: 0, hop: 0 }, moved: false, trick: false, w: 0, h: 0 };

const ijRink = () => document.getElementById('ijRink');

// Is (px, py) on the ice? The rink is an ellipse; m = margin from the edge
function ijOnIce(px, py, m = 40) {
    const rx = ij.w / 2 - m, ry = ij.h / 2 - m * 0.6;
    const dx = (px - ij.w / 2) / rx, dy = (py - ij.h / 2) / ry;
    return dx * dx + dy * dy <= 1;
}
function ijRandomSpot(m = 60) {
    for (let i = 0; i < 50; i++) {
        const px = Math.random() * ij.w, py = Math.random() * ij.h;
        if (ijOnIce(px, py, m)) return { x: px, y: py };
    }
    return { x: ij.w / 2, y: ij.h / 2 };
}

function ijSpawnStar() {
    let p;
    for (let i = 0; i < 20; i++) {
        p = ijRandomSpot(70);
        if (Math.hypot(p.x - ij.x, p.y - ij.y) > 140) break;
    }
    const n = el('<div class="ij-star">⭐</div>');
    n.style.left = p.x + 'px';
    n.style.top = p.y + 'px';
    document.getElementById('ijStars').appendChild(n);
    ij.stars.push({ x: p.x, y: p.y, el: n });
}

function ijRenderCount() {
    document.getElementById('ijCount').textContent = `⭐ ${ij.got} / ${IJ_GOAL}`;
    document.getElementById('ijMedalsOv').textContent = `🥇 ${ijMedals}`;
    const c = document.getElementById('ijMedalCount');
    if (c) c.textContent = ijMedals;
    document.getElementById('ijHint').textContent = !ij.moved ? '👆 Tik of veeg op het ijs om te schaatsen!'
        : ij.got === 0 && ijMedals > 0 ? '🥇 Nog een medaille? Pak de sterretjes!' : '⭐ Pak de sterretjes!';
}

function ijCollect(s) {
    s.el.remove();
    ij.stars = ij.stars.filter(o => o !== s);
    ij.got++;
    playTone(988 + ij.got * 40, 0.1, 0.07, 'triangle');
    setTimeout(() => playTone(1319 + ij.got * 40, 0.12, 0.05, 'sine'), 70);
    const spark = el('<div class="ij-spark">✨</div>');
    spark.style.left = s.x + 'px';
    spark.style.top = s.y + 'px';
    ijRink().appendChild(spark);
    setTimeout(() => spark.remove(), 700);
    if (ij.got >= IJ_GOAL) {
        ij.got = 0;
        ijMedals++;
        try { localStorage.setItem(IJ_KEY, String(ijMedals)); } catch (e) {}
        const m = document.getElementById('ijMedal');
        m.classList.remove('show'); void m.offsetWidth; m.classList.add('show');
        playCorrect();
        ovCheer(ijEl, m, ['🥇', '⭐', '✨', '❄️']);
    }
    ijRenderCount();
    setTimeout(() => { if (skateOpen && ij.stars.length < IJ_STARS) ijSpawnStar(); }, 600);
}

function ijFrame(now) {
    if (!skateOpen) return;
    ij.raf = requestAnimationFrame(ijFrame);
    const dt = Math.min(0.05, (now - (ij.last || now)) / 1000);
    ij.last = now;
    const rink = ijRink();
    ij.w = rink.clientWidth;
    ij.h = rink.clientHeight;

    // Skate towards the finger, then glide on and slow down
    if (ij.tx !== null) {
        const dx = ij.tx - ij.x, dy = ij.ty - ij.y, d = Math.hypot(dx, dy);
        if (d < 24) { ij.tx = ij.ty = null; } else {
            const acc = 1100;
            ij.vx += dx / d * acc * dt;
            ij.vy += dy / d * acc * dt;
        }
    }
    const fr = Math.exp(-(ij.tx === null ? 1.1 : 2.2) * dt);
    ij.vx *= fr;
    ij.vy *= fr;
    const sp = Math.hypot(ij.vx, ij.vy), max = 460;
    if (sp > max) { ij.vx *= max / sp; ij.vy *= max / sp; }
    let nx = ij.x + ij.vx * dt, ny = ij.y + ij.vy * dt;
    if (!ijOnIce(nx, ny)) {
        // Bounce softly off the boards
        ij.vx *= -0.5;
        ij.vy *= -0.5;
        nx = ij.x;
        ny = ij.y;
        if (sp > 120) playTone(150, 0.08, 0.08, 'triangle');
    }
    ij.x = nx;
    ij.y = ny;

    // Skate marks in the ice
    if (sp > 40) ij.trail.push({ x: ij.x, y: ij.y, t: now });
    ij.trail = ij.trail.filter(p => now - p.t < 1600);
    const cv = document.getElementById('ijTrail');
    const dpr = window.devicePixelRatio || 1;
    if (cv.width !== Math.round(ij.w * dpr)) { cv.width = Math.round(ij.w * dpr); cv.height = Math.round(ij.h * dpr); }
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, ij.w, ij.h);
    g.lineCap = 'round';
    g.lineWidth = 3;
    for (let i = 1; i < ij.trail.length; i++) {
        const a = ij.trail[i - 1], b = ij.trail[i];
        if (b.t - a.t > 120) continue;
        g.strokeStyle = `rgba(255,255,255,${(0.9 * (1 - (now - b.t) / 1600)).toFixed(2)})`;
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.stroke();
    }

    const sk = document.getElementById('ijSkater');
    sk.style.transform = `translate(${ij.x}px, ${ij.y}px)`;
    if (Math.abs(ij.vx) > 20) sk.classList.toggle('left', ij.vx < 0);
    sk.classList.toggle('glide', sp > 60);

    // Stars
    ij.stars.slice().forEach(s => { if (Math.hypot(s.x - ij.x, s.y - (ij.y - 50)) < 60) ijCollect(s); });

    // The penguin skates along, from spot to spot
    const p = ij.peng;
    const pdx = p.tx - p.x, pdy = p.ty - p.y, pd = Math.hypot(pdx, pdy);
    if (pd < 10) {
        const s = ijRandomSpot(70);
        p.tx = s.x;
        p.ty = s.y;
    } else {
        p.x += pdx / pd * 90 * dt;
        p.y += pdy / pd * 90 * dt;
    }
    const pn = document.getElementById('ijPeng');
    pn.style.transform = `translate(${p.x}px, ${p.y}px)`;
    pn.classList.toggle('left', pdx < 0);
    if (Math.hypot(p.x - ij.x, p.y - ij.y) < 60 && now - p.hop > 1500) {
        p.hop = now;
        pn.classList.remove('hop'); void pn.offsetWidth; pn.classList.add('hop');
        playFreqSweep(1200, 1800, 0.1, 0.08);
    }
}

function ijPointer(e) {
    const r = ijRink().getBoundingClientRect();
    let px = e.clientX - r.left, py = e.clientY - r.top;
    // Tapped on the boards: aim for the closest spot on the ice
    if (!ijOnIce(px, py)) {
        const cx = ij.w / 2, cy = ij.h / 2;
        for (let k = 0; k < 20 && !ijOnIce(px, py); k++) { px = cx + (px - cx) * 0.9; py = cy + (py - cy) * 0.9; }
    }
    ij.tx = px;
    ij.ty = py;
    if (!ij.moved) { ij.moved = true; ijRenderCount(); }
}

let ijDrag = false;
ijRink().addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    ijDrag = true;
    ijPointer(e);
    // Swish
    playFreqSweep(1800, 900, 0.15, 0.04);
});
ijRink().addEventListener('pointermove', (e) => { if (ijDrag) ijPointer(e); });
window.addEventListener('pointerup', () => { ijDrag = false; });

function ijTrick(cls, ms, snd) {
    if (ij.trick) return;
    ij.trick = true;
    const body = document.querySelector('#ijSkater .body');
    body.classList.add(cls);
    snd();
    setTimeout(() => { body.classList.remove(cls); ij.trick = false; }, ms);
    const spark = el(`<div class="ij-spark big">${cls === 'spin' ? '💫' : '✨'}</div>`);
    spark.style.left = ij.x + 'px';
    spark.style.top = (ij.y - 80) + 'px';
    ijRink().appendChild(spark);
    setTimeout(() => spark.remove(), 700);
}
document.getElementById('ijSpin').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    ijTrick('spin', 1000, () => { for (let k = 0; k < 6; k++) setTimeout(() => playTone(600 + k * 120, 0.08, 0.05, 'sine'), k * 120); });
});
document.getElementById('ijJump').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    ijTrick('jump', 750, () => { playFreqSweep(400, 1000, 0.3, 0.07); setTimeout(() => playTone(200, 0.1, 0.08, 'triangle'), 650); });
});

function openSkate() {
    skateOpen = true;
    ijEl.classList.add('open');
    document.getElementById('ijGirl').innerHTML = princessSVG('ij');
    applyLook();
    const rink = ijRink();
    ij.w = rink.clientWidth;
    ij.h = rink.clientHeight;
    Object.assign(ij, { x: ij.w / 2, y: ij.h * 0.62, vx: 0, vy: 0, tx: null, ty: null, got: 0, trail: [], last: 0, moved: false, trick: false });
    Object.assign(ij.peng, { x: ij.w * 0.25, y: ij.h * 0.5, tx: ij.w * 0.7, ty: ij.h * 0.4, hop: 0 });
    document.getElementById('ijStars').innerHTML = '';
    ij.stars = [];
    for (let i = 0; i < IJ_STARS; i++) ijSpawnStar();
    ijRenderCount();
    cancelAnimationFrame(ij.raf);
    ij.raf = requestAnimationFrame(ijFrame);
}

function closeSkate() {
    skateOpen = false;
    cancelAnimationFrame(ij.raf);
    ijDrag = false;
    ijEl.classList.remove('open');
    _playWhoosh();
}
document.getElementById('ijClose').addEventListener('pointerdown', (e) => { e.stopPropagation(); closeSkate(); });
ijEl.addEventListener('pointerdown', (e) => e.stopPropagation());
