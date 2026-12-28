/* 🔮 Knikkerbaan: teken met je vinger de banen waar de knikker overheen rolt, van de prinses naar het mandje van
   haar eenhoorn. ▶️ (of een tik op de knikker) laat hem los; je lijnen blijven staan, dus je kunt steeds een stukje
   veranderen. Tekenen mag ook terwijl hij rolt. Na een misser wijzen stipjes waar hij langs kwam.
   24 levels (KB_LEVELS in knikkerbaan-baan.js, daar zit ook al het rekenwerk) met drie sterren elk: eerst alleen
   muurtjes, dan molens, trampolines, toverpoorten, wind, mistwolken waar je niet in kunt tekenen, belletjes die
   eerst moeten klinken, en steeds minder krijt. 💡 stippelt telkens één lijn van een oplossing voor; trek je die
   over, dan springt hij precies goed. 🎨 = vrij bouwen: zelf spullen neerzetten (slepen; tikken = kantelen/omdraaien)
   en zoveel knikkers als je wilt. Aantal, sterren en het vrije bouwwerk staan in noor-prinses-knikkerbaan. */
const KB_KEY = 'noor-prinses-knikkerbaan';
const KB_FREE = KB_LEVELS.length;       // level number of free building
const KB_ROWS = ['🌱', '🌷', '🏰', '🐉'];
const KB_COLORS = ['#ec4899', '#f97316', '#eab308', '#22c55e', '#0ea5e9', '#8b5cf6'];
const KB_NOTES = [523, 587, 659, 784, 880, 1047];
const KB_MAX_BALLS = 25;
const KB_KINDS = { tramps: 6, bells: 6, mills: 4, gates: 2 };    // most you can put down
const kbSave = { n: 0, level: 0, stars: {}, free: null };

function kbNewFree() {
    return { start: [180, 90], goal: [820, 520], tramps: [[430, 570, 0]], bells: [[620, 250]], mills: [], gates: [], lines: [] };
}
(function kbLoad() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(KB_KEY)); } catch (e) {}
    if (!d) { kbSave.free = kbNewFree(); return; }
    kbSave.n = Math.max(0, parseInt(d.n, 10) || 0);
    kbSave.level = Math.min(KB_FREE, Math.max(0, parseInt(d.level, 10) || 0));
    KB_LEVELS.forEach((_, i) => { if (d.stars && Number.isInteger(d.stars[i])) kbSave.stars[i] = Math.min(3, Math.max(0, d.stars[i])); });
    // Everything in the free one must be numbers, else start again
    const list = (a, n) => Array.isArray(a) && a.every(q => Array.isArray(q) && q.length === n && q.every(Number.isFinite));
    const f = d.free;
    const ok = f && list([f.start, f.goal], 2) && list(f.tramps, 3) && list(f.bells, 2) && list(f.mills, 4) && list(f.gates, 4) &&
        Array.isArray(f.lines) && f.lines.every(l => Array.isArray(l) && l.length > 1 && list(l, 2));
    kbSave.free = ok ? f : kbNewFree();
})();
function kbStore() {
    try { localStorage.setItem(KB_KEY, JSON.stringify(kbSave)); } catch (e) {}
}

defineRoom({
    key: 'knikkerbaan',
    name: 'Knikkerbaan',
    icon: '🔮',
    say: 'De knikkerbaan! Teken zelf de banen!',
    build(x) {
        addObj(`<div class="kb-machine">
            <i class="ch c1"></i><i class="ch c2"></i><i class="ch c3"></i><i class="cup"></i>
            <i class="ball"></i><i class="ball b2"></i><span class="pencil">🖍️</span>
            <div class="tap-hint" style="left:145px;top:-54px">👇</div>
        </div>`, x + 230, 130, x + 390, openMarbles);
        addObj(`<div class="kb-sign"><div class="board">🔮 <b id="kbRoomCount">${kbSave.n}</b></div><div class="post"></div></div>`, x + 80, 270, x + 140, (node) => {
            bounceEl(node, 'jump');
            [523, 659, 784].forEach((f, k) => setTimeout(() => playTone(f, 0.12, 0.07, 'triangle'), k * 90));
        });
        // A jar of marbles: one hops out and rolls away, down the scale
        addObj(`<div class="kb-jar"><div class="lidj"></div><div class="glass">${Array.from({ length: 14 }, (_, i) =>
            `<i style="left:${8 + (i % 4) * 24 + (Math.floor(i / 4) % 2) * 8}px;bottom:${4 + Math.floor(i / 4) * 21}px;--c:${KB_COLORS[(i * 5) % 6]}"></i>`).join('')}</div><i class="out"></i></div>`, x + 620, 270, x + 640, (node) => {
            node.style.setProperty('--o', randomPick(KB_COLORS));
            node.classList.remove('go');
            void node.offsetWidth;
            node.classList.add('go');
            KB_NOTES.slice().reverse().forEach((f, k) => setTimeout(() => playTone(f, 0.07, 0.07, 'sine'), 250 + k * 130));
        });
        addObj('<div class="frame kb-frame"><i></i></div>', x + 80, 90, x + 140, (node) => {
            node.style.setProperty('--h', Math.floor(Math.random() * 360) + 'deg');
            playFreqSweep(500, 1100, 0.2, 0.07);
        });
    }
});

/* ─────────── Overlay ─────────── */
const kbEl = document.getElementById('kbOv');
const kbStage = document.getElementById('kbStage');
let marblesOpen = false;
registerOverlay(() => marblesOpen, closeMarbles);
/* L = the level, strokes = the drawn lines, balls = marbles on their way (each with a node), pen = the line under the
   finger, drag = something of the free building under the finger, tool = 'pen' or 'wipe' */
const kb = { lvl: -1, L: null, strokes: [], balls: [], bells: new Set(), t: 0, acc: 0, last: 0, raf: 0, phase: 'draw', tool: 'pen',
    finger: null, from: null, at: null, pen: null, drag: null, color: 0, hint: 0, misses: 0, trail: [], run: 0, sound: 0 };

/* ─── Het tekenen van het veld ─── */
function kbArms([, , len]) {
    return [0, 90, 180, 270].map(a => `<g transform="rotate(${a})"><rect x="0" y="-7" width="${len + 6}" height="14" rx="7" fill="${a % 180 ? '#fb923c' : '#f472b6'}"/><circle cx="${len - 4}" r="4" fill="#fff"/></g>`).join('')
        + '<circle r="15" fill="#facc15" stroke="#fff" stroke-width="4"/>';
}

function kbItemsSVG(L) {
    const line = (w, cls) => `<path class="${cls}" d="M${w[0]} ${w[1]}L${w[2]} ${w[3]}"/>`;
    const wood = (w) => line(w, 'kb-wood under') + line(w, 'kb-wood') + line(w, 'kb-wood grain');
    const out = [];
    (L.wind || []).forEach(([x, y, w, h]) => {
        out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="26" fill="#fff" opacity=".45"/>`);
        for (let k = 0; k < 4; k++) out.push(`<path class="kb-gust" style="animation-delay:${-k * 0.35}s" d="M${x + w * (k + 0.8) / 4.6} ${y + h - 20}v${-h * 0.45}"/>`);
        out.push(`<text x="${x + w / 2}" y="${y + h - 4}" font-size="54" text-anchor="middle">🌬️</text>`);
    });
    (L.fog || []).forEach(([x, y, w, h]) => {
        const puffs = [];
        const nx = Math.round(w / 60), ny = Math.round(h / 60);
        for (let i = 0; i <= nx; i++) puffs.push([x + w * i / nx, y], [x + w * i / nx, y + h]);
        for (let i = 1; i < ny; i++) puffs.push([x, y + h * i / ny], [x + w, y + h * i / ny]);
        out.push(`<g class="kb-fog"><rect x="${x}" y="${y}" width="${w}" height="${h}"/>${puffs.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="24"/>`).join('')}</g>
            <g transform="translate(${x + w / 2} ${y + h * 0.75})" opacity=".75"><text font-size="46" text-anchor="middle" y="16">🖍️</text><circle r="38" fill="none" stroke="#ef4444" stroke-width="8"/><path d="M-27 -27L27 27" stroke="#ef4444" stroke-width="8"/></g>`);
    });
    (L.slides || []).forEach((s, i) => {
        out.push(`<path class="kb-track" d="M${s[0]} ${s[1]}L${s[2] + s[4]} ${s[3] + s[5]}"/><g id="kbSlide${i}">${wood(s)}<text x="${(s[0] + s[2]) / 2}" y="${(s[1] + s[3]) / 2 + 9}" font-size="26" text-anchor="middle">↕️</text></g>`);
    });
    if (L.walk) out.push(`<path class="kb-track" d="M${L.goal[0]} ${L.goal[1] + 38}h${L.walk[0]}"/><path class="kb-turn" d="M${L.goal[0] + L.walk[0] - 18} ${L.goal[1] + 20}l18 18l-18 18"/>`);
    (L.walls || []).forEach(w => out.push(wood(w)));
    (L.tramps || []).forEach((t, i) => {
        out.push(`<g transform="translate(${t[0]} ${t[1]}) rotate(${t[2]})"><g class="kb-tramp" id="kbTramp${i}">
            <path d="M-44 6l10 12-10 12M44 6l-10 12 10 12M-8 6l10 12-10 12" fill="none" stroke="#64748b" stroke-width="5"/>
            <rect x="${-KB_TRAMP - KB_WALL}" y="${-KB_WALL}" width="${KB_TRAMP * 2 + KB_WALL * 2}" height="${KB_WALL * 2}" rx="${KB_WALL}" fill="#0ea5e9"/>
            <rect x="${-KB_TRAMP}" y="${-KB_WALL}" width="${KB_TRAMP * 2}" height="7" rx="3" fill="#bae6fd"/></g></g>`);
    });
    (L.gates || []).forEach((g, i) => {
        const c = i % 2 ? '#f59e0b' : '#a855f7';
        const ring = (x, y, inn) => `<g transform="translate(${x} ${y})"><circle r="${KB_PORTAL}" fill="${inn ? c : '#fff'}" opacity="${inn ? 0.9 : 0.75}"/>
            <g class="kb-swirl${inn ? '' : ' back'}"><circle r="${KB_PORTAL - 3}" fill="none" stroke="${inn ? '#fff' : c}" stroke-width="6" stroke-dasharray="26 14"/><circle r="17" fill="none" stroke="${inn ? '#fff' : c}" stroke-width="5" stroke-dasharray="14 9"/></g></g>`;
        out.push(ring(g[2], g[3], false), ring(g[0], g[1], true));
    });
    (L.mills || []).forEach((m, i) => {
        const r = m[2] + 20, s = Math.sign(m[3]);
        out.push(`<g transform="translate(${m[0]} ${m[1]})"><g transform="scale(${s} 1)"><path class="kb-turn" d="M${r * 0.5} ${-r * 0.87}A${r} ${r} 0 0 1 ${r * 0.87} ${-r * 0.5}l4 -18m-4 18l-18 -4"/></g><g id="kbMill${i}">${kbArms(m)}</g></g>`);
    });
    (L.bells || []).forEach((b, i) => {
        out.push(`<g transform="translate(${b[0]} ${b[1]})"><g class="kb-bell" id="kbBell${i}"><circle r="${KB_BELL + 7}"/><text font-size="42" text-anchor="middle" y="15">🔔</text></g></g>`);
    });
    (L.stars || []).forEach((s, i) => {
        out.push(`<g transform="translate(${s[0]} ${s[1]})"><g class="kb-star" id="kbStar${i}"><text font-size="42" text-anchor="middle" y="15">⭐</text></g></g>`);
    });
    return out.join('');
}

function kbDrawField() {
    const L = kb.L;
    kbStage.innerHTML = `<svg class="kb-svg" id="kbSvg" viewBox="0 0 ${KB_W} ${KB_H}">
        <defs><radialGradient id="kbGlass" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#fff" stop-opacity=".55"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#1e1b4b" stop-opacity=".35"/></radialGradient>
            <clipPath id="kbClip"><rect width="${KB_W}" height="${KB_H}" rx="26"/></clipPath></defs>
        <rect class="kb-sky" width="${KB_W}" height="${KB_H}" rx="26"/>
        <path d="M0 ${KB_H - 14}q25 -18 50 0${'t50 0'.repeat(19)}V${KB_H - 26}q0 26 -26 26H26q-26 0 -26 -26z" fill="#4ade80"/>
        <g id="kbGoalBack"><g class="kb-uni"><svg id="kbUniSvg" width="150" height="140">${unicornSVG(uniLook, 'kbu')}</svg></g><path d="M${-KB_BASKET} 0L${-KB_BASKET + 10} 76H${KB_BASKET - 10}L${KB_BASKET} 0z" fill="#92400e"/></g>
        <g clip-path="url(#kbClip)"><g id="kbItems"></g></g>
        <path id="kbTrail" class="kb-trail"/>
        <g id="kbGhost"></g>
        <g id="kbLines"></g>
        <g id="kbBalls"></g>
        <g id="kbGoalFront"><path d="M${-KB_BASKET} 0L${-KB_BASKET + 10} 78H${KB_BASKET - 10}L${KB_BASKET} 0z" fill="#d97706" opacity=".88"/>
            <path d="M${-KB_BASKET + 4} 24H${KB_BASKET - 4}M${-KB_BASKET + 7} 50H${KB_BASKET - 7}M-24 4L-19 76M0 4V76M24 4L19 76" stroke="#92400e" stroke-width="4" opacity=".6"/>
            <path d="M${-KB_BASKET} 0H${KB_BASKET}" stroke="#fbbf24" stroke-width="10" stroke-linecap="round"/><text font-size="30" text-anchor="middle" y="50">💖</text>
            <g class="kb-lid" id="kbLid"><path d="M${-KB_BASKET - 4} -4H${KB_BASKET + 4}" stroke="#7c3aed" stroke-width="15" stroke-linecap="round"/><text font-size="26" text-anchor="middle" y="6">🔔</text></g></g>
        <g id="kbStart"><g id="kbGirl"><ellipse cy="38" rx="42" ry="13" fill="#fff"/><circle cx="-20" cy="34" r="13" fill="#fff"/><circle cx="18" cy="33" r="14" fill="#fff"/><g class="kb-hop"><svg x="-31" y="-64" width="62" height="99">${princessSVG('kbp')}</svg></g></g>
            <path class="kb-hatch" d="M-19 ${KB_BALL + 5}H19"/><g id="kbReady">${kbBallSVG('#38bdf8')}</g></g>
    </svg>`;
    applyLook();
    document.getElementById('kbItems').innerHTML = kbItemsSVG(L);
    kbPlaceEnds();
    kbDrawLines();
    kbDrawGhost();
    kbMoveThings();
}

function kbBallSVG(c) {
    return `<circle r="${KB_BALL}" fill="${c}"/><path d="M-9 4Q0 -10 9 -3Q2 10 -9 4z" fill="#fff" opacity=".55"/><circle r="${KB_BALL}" fill="url(#kbGlass)"/>`;
}

// The princess with the marble, and the basket with the unicorn
function kbPlaceEnds() {
    const { start, goal, walk } = kb.L;
    const left = start[0] <= 500;
    document.getElementById('kbStart').setAttribute('transform', `translate(${start[0]} ${start[1]})`);
    document.getElementById('kbGirl').setAttribute('transform', `translate(${left ? -56 : 56} 0)`);
    const flip = goal[0] + (walk ? walk[0] : 0) > 830;
    const u = document.getElementById('kbUniSvg');
    u.setAttribute('x', flip ? -198 : 48);
    u.setAttribute('y', -46);
    kbMoveThings();
}

// Everything that moves by itself, at time kb.t
function kbMoveThings() {
    const { L, t } = kb;
    const g = kbGoalAt(L, t);
    ['kbGoalBack', 'kbGoalFront'].forEach(id => document.getElementById(id).setAttribute('transform', `translate(${g.x} ${g.y})`));
    (L.mills || []).forEach((m, i) => document.getElementById('kbMill' + i).setAttribute('transform', `rotate(${(t * m[3] * 180 / Math.PI) % 360})`));
    (L.slides || []).forEach((s, i) => { const o = kbSlideAt(s, t); document.getElementById('kbSlide' + i).setAttribute('transform', `translate(${o.x} ${o.y})`); });
}

function kbPath(pts) { return pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(''); }

function kbLineSVG(s) {
    const d = kbPath(s.pts);
    return `<path class="kb-line under" d="${d}"/><path class="kb-line" d="${d}" stroke="${KB_COLORS[s.c]}"/><path class="kb-line shine" d="${d}"/>`;
}

function kbDrawLines() {
    const g = document.getElementById('kbLines');
    g.innerHTML = '';
    kb.strokes.forEach(kbAddLine);
    kbInk();
}
function kbAddLine(s) {
    s.node = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    s.node.innerHTML = kbLineSVG(s);
    document.getElementById('kbLines').appendChild(s.node);
}

function kbDrawGhost() {
    const used = kb.strokes.map(s => s.sol);
    document.getElementById('kbGhost').innerHTML = kb.L.free ? '' : kb.L.sol.slice(0, kb.hint).map((l, i) =>
        used.includes(i) ? '' : `<path class="kb-ghost" d="${kbPath(l)}"/>`).join('');
}

/* ─── Krijt ─── */
// Lines traced from 💡 cost nothing, so help always fits
function kbInkLeft() {
    if (!kb.L.ink) return Infinity;
    return kb.L.ink - kb.strokes.reduce((s, l) => s + (l.sol === undefined ? kbLength(l.pts) : 0), 0);
}
function kbInk() {
    const box = document.getElementById('kbInk');
    box.classList.toggle('on', !!kb.L.ink);
    if (!kb.L.ink) return;
    const k = Math.max(0, kbInkLeft() / kb.L.ink);
    box.firstElementChild.style.width = k * 100 + '%';
    box.classList.toggle('low', k < 0.25);
}

/* ─── Vinger ─── */
function kbPoint(e) {
    const r = document.getElementById('kbSvg').getBoundingClientRect();
    const k = Math.min(r.width / KB_W, r.height / KB_H);
    return { x: (e.clientX - r.left - (r.width - KB_W * k) / 2) / k, y: (e.clientY - r.top - (r.height - KB_H * k) / 2) / k };
}

function kbPenAdd(p) {
    if (!kbMayDraw(kb.L, p.x, p.y)) { kbPenUp(); return; }
    if (!kb.pen) {
        const s = kbStroke([[p.x, p.y]], kb.color);
        // Close to the end of a dotted line: tracing it, whatever is left of the crayon
        s.trace = !kb.L.free && kb.L.sol.slice(0, kb.hint).some(l => l.some(q => Math.hypot(q[0] - p.x, q[1] - p.y) < 45));
        if (!s.trace && kbInkLeft() < 10) { kbInkEmpty(); return; }
        kb.pen = s;
        kb.strokes.push(s);
        kbAddLine(s);
        return;
    }
    const s = kb.pen, q = s.pts[s.pts.length - 1];
    const d = Math.hypot(p.x - q[0], p.y - q[1]);
    if (d < 7) return;
    if (!s.trace && kbInkLeft() < d) { kbInkEmpty(); kbPenUp(); kb.finger = null; return; }
    s.pts.push([p.x, p.y]);
    const m = KB_PEN + KB_BALL;
    s.box = [Math.min(s.box[0], p.x - m), Math.min(s.box[1], p.y - m), Math.max(s.box[2], p.x + m), Math.max(s.box[3], p.y + m)];
}

function kbInkEmpty() {
    bounceEl(document.getElementById('kbInk'), 'nope');
    playTone(170, 0.12, 0.08, 'triangle');
}

// The line is done: take the shakes out of it, or make it exactly the dotted one it was traced from
function kbPenUp() {
    const s = kb.pen;
    kb.pen = null;
    if (!s) return;
    if (kbLength(s.pts) < 16) { kbDropLine(s); return; }
    const a = s.pts[0], z = s.pts[s.pts.length - 1];
    const close = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 60;
    const used = kb.strokes.map(l => l.sol);
    const i = kb.L.free ? -1 : kb.L.sol.slice(0, kb.hint).findIndex((l, k) => !used.includes(k) &&
        ((close(a, l[0]) && close(z, l[1])) || (close(a, l[1]) && close(z, l[0]))) && s.pts.every(p => kbOff(p, l) < 45));
    if (i >= 0) {
        s.pts = kb.L.sol[i].map(p => p.slice());
        s.sol = i;
        playFreqSweep(700, 1500, 0.2, 0.08);
    } else {
        if (kb.L.ink && s.trace) kbTrim(s);
        for (let k = 0; k < 2; k++) s.pts = s.pts.map((p, j) => j && j < s.pts.length - 1 ?
            [0, 1].map(c => (s.pts[j - 1][c] + p[c] * 2 + s.pts[j + 1][c]) / 4) : p);
    }
    s.box = kbStroke(s.pts).box;
    kb.color = (kb.color + 1) % KB_COLORS.length;
    s.node.innerHTML = kbLineSVG(s);
    kbDrawGhost();
    kbInk();
    kbKeepFree();
}
// Traced something, but not the dotted line after all: it still costs crayon
function kbTrim(s) {
    while (s.pts.length > 2 && kbInkLeft() < 0) s.pts.pop();
}
function kbOff(p, [a, b]) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(p[0] - a[0] - dx * k, p[1] - a[1] - dy * k);
}
function kbDropLine(s) {
    kb.strokes = kb.strokes.filter(l => l !== s);
    s.node.remove();
    kbDrawGhost();
    kbInk();
}

function kbWipeAt(p) {
    const hit = kb.strokes.filter(s => s.pts.some((q, i) => kbOff([p.x, p.y], [s.pts[Math.max(0, i - 1)], q].map(v => v.slice())) < 26 || Math.hypot(q[0] - p.x, q[1] - p.y) < 26));
    hit.forEach(kbDropLine);
    let gone = hit.length;
    if (kb.L.free) {
        const it = kbItemAt(p, 40);
        if (it && it.list) {
            kb.L[it.kind].splice(it.i, 1);
            kbItems();
            gone++;
        }
    }
    if (!gone) return;
    playFreqSweep(700, 300, 0.12, 0.08);
    kbKeepFree();
}

function kbItems() { document.getElementById('kbItems').innerHTML = kbItemsSVG(kb.L); kbMoveThings(); }

// Free building: what is under the finger? at = where its x stands in the list (a gate has two ends)
function kbItemAt(p, r) {
    const L = kb.L;
    const all = [];
    Object.keys(KB_KINDS).forEach(kind => L[kind].forEach((it, i) => {
        all.push({ kind, i, list: true, p: it, at: 0 });
        if (kind === 'gates') all.push({ kind, i, list: true, p: it, at: 2 });
    }));
    all.push({ kind: 'start', p: L.start, at: 0 }, { kind: 'goal', p: L.goal, at: 0, dy: 38 });
    let best = null, bd = r;
    all.forEach(a => {
        const d = Math.hypot(a.p[a.at] - p.x, a.p[a.at + 1] + (a.dy || 0) - p.y);
        if (d < bd) { bd = d; best = a; }
    });
    return best;
}

kbStage.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (kb.finger !== null || kb.phase === 'won') return;
    const p = kbPoint(e);
    kb.finger = e.pointerId;
    kb.from = p;
    kb.at = p;
    kb.moved = 0;
    if (kb.tool === 'wipe') { kbWipeAt(p); return; }
    kb.drag = kb.L.free ? kbItemAt(p, 44) : null;
    if (!kb.drag) kbPenAdd(p);
});
window.addEventListener('pointermove', (e) => {
    if (!marblesOpen || kb.finger !== e.pointerId) return;
    const p = kbPoint(e), a = kb.at;
    kb.moved = Math.max(kb.moved, Math.hypot(p.x - kb.from.x, p.y - kb.from.y));
    if (kb.drag) {
        if (kb.moved < 10) return;
        const d = kb.drag, top = d.kind === 'start' ? 70 : 30;
        d.p[d.at] = Math.round(Math.max(60, Math.min(KB_W - 60, d.p[d.at] + p.x - a.x)));
        d.p[d.at + 1] = Math.round(Math.max(top, Math.min(d.kind === 'goal' ? 520 : KB_H - 35, d.p[d.at + 1] + p.y - a.y)));
        if (d.list) kbItems(); else kbPlaceEnds();
        kb.at = p;
        return;
    }
    // A fast swipe skips a lot: walk along it in small steps
    const n = Math.max(1, Math.ceil(Math.hypot(p.x - a.x, p.y - a.y) / 8));
    for (let k = 1; k <= n && kb.finger !== null; k++) {
        const q = { x: a.x + (p.x - a.x) * k / n, y: a.y + (p.y - a.y) * k / n };
        if (kb.tool === 'wipe') kbWipeAt(q); else kbPenAdd(q);
    }
    kb.at = p;
    if (kb.pen) {
        const d = kbPath(kb.pen.pts);
        kb.pen.node.childNodes.forEach(n2 => n2.setAttribute('d', d));
        kbInk();
    }
});
function kbLift(e) {
    if (kb.finger !== e.pointerId) return;
    kb.finger = null;
    const d = kb.drag;
    kb.drag = null;
    if (!marblesOpen) return;
    kbPenUp();
    const tap = kb.moved < 10;
    if (d) {
        if (tap) kbTapItem(d);
        kbKeepFree();
    } else if (tap && kb.tool === 'pen' && Math.hypot(kb.from.x - kb.L.start[0], kb.from.y - kb.L.start[1]) < 75) kbGo();
}
window.addEventListener('pointerup', kbLift);
window.addEventListener('pointercancel', kbLift);

function kbTapItem(d) {
    if (d.kind === 'start') { kbGo(); return; }
    if (d.kind === 'tramps') d.p[2] = d.p[2] >= 30 ? -30 : d.p[2] + 15;
    if (d.kind === 'mills') d.p[3] = -d.p[3];
    if (d.kind === 'bells') { kbRing(d.i); return; }
    if (d.list) { kbItems(); playFreqSweep(500, 900, 0.12, 0.07); }
}

/* ─── De knikker rolt ─── */
function kbGo() {
    if (kb.phase === 'won') return;
    if (kb.L.free) {
        if (kb.balls.length >= KB_MAX_BALLS) return;
        kbLaunch(randomPick(KB_COLORS));
        return;
    }
    if (kb.phase === 'roll') return;
    kb.phase = 'roll';
    kb.t = 0;
    kb.acc = 0;
    kb.bells.clear();
    kb.trail = [];
    document.getElementById('kbTrail').setAttribute('d', '');
    kbLaunch('#38bdf8');
    kbButtons();
}

function kbLaunch(color) {
    const b = kbBall(kb.L);
    b.node = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    b.node.innerHTML = kbBallSVG(color);
    b.turn = 0;
    document.getElementById('kbBalls').appendChild(b.node);
    kb.balls.push(b);
    kbEl.classList.add('rolling');
    playFreqSweep(900, 400, 0.15, 0.08);
    kbRunLoop();
}

function kbRunLoop() {
    cancelAnimationFrame(kb.raf);
    kb.last = 0;
    kb.raf = requestAnimationFrame(kbLoop);
}

function kbLoop(now) {
    if (!marblesOpen) return;
    kb.acc += Math.min(0.05, (now - (kb.last || now)) / 1000);
    kb.last = now;
    while (kb.acc >= KB_DT && (kb.balls.length || kb.L.free)) {
        kb.acc -= KB_DT;
        for (const b of kb.balls) if (!b.done) kbStep(kb.L, kb.strokes, kb.bells, b, kb.t, (kind, d) => kbEvent(kind, d, b));
        if (kb.balls.length > 1) kbBump(kb.balls);
        // From a whole number of steps, so every ride is exactly the same
        kb.t = Math.round(kb.t / KB_DT + 1) * KB_DT;
        if (kb.balls.some(b => b.done)) kbSweep();
    }
    kb.balls.forEach(b => {
        b.turn += b.vx * 0.06;
        b.node.setAttribute('transform', `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${(b.turn % 360).toFixed(0)})`);
    });
    const b = kb.balls[0];
    if (b && !kb.L.free) {
        const q = kb.trail[kb.trail.length - 1];
        if (!q || Math.hypot(q[0] - b.x, q[1] - b.y) > 30) kb.trail.push([b.x, b.y]);
    }
    kbMoveThings();
    // Free building keeps turning; a level stands still until the marble goes
    if (kb.balls.length || (kb.L.free && kb.L.mills.length)) kb.raf = requestAnimationFrame(kbLoop);
}

function kbEvent(kind, d, b) {
    const now = performance.now();
    if (kind === 'line' || kind === 'wall' || kind === 'lid') {
        // Every line has its own note
        if (d.v < 70 || now - kb.sound < 60) return;
        kb.sound = now;
        const loud = Math.min(0.12, 0.03 + d.v / 6000);
        if (kind === 'line') playTone(KB_NOTES[d.stroke.c], 0.16, loud, 'triangle');
        else playTone(kind === 'lid' ? 180 : 260, 0.07, loud, 'triangle');
    } else if (kind === 'tramp') {
        const n = document.getElementById('kbTramp' + kb.L.tramps.indexOf(d.at));
        kbReplay(n, 'hit');
        playFreqSweep(260, 900, 0.22, 0.1);
    } else if (kind === 'gate') playFreqSweep(1400, 500, 0.25, 0.08);
    else if (kind === 'bell') {
        kbRing(d.i);
        if (d.first && !kb.L.free && kb.bells.size === kb.L.bells.length) {
            document.getElementById('kbLid').classList.add('open');
            [784, 988, 1319].forEach((f, k) => setTimeout(() => playTone(f, 0.12, 0.08, 'triangle'), 120 + k * 80));
        }
    } else if (kind === 'star') {
        document.getElementById('kbStar' + d.i).classList.add('got');
        playTone(988, 0.1, 0.09, 'triangle');
        setTimeout(() => playTone(1319, 0.14, 0.08, 'triangle'), 80);
    }
}
function kbReplay(n, cls) {
    n.classList.remove(cls);
    void n.getBoundingClientRect();
    n.classList.add(cls);
}
function kbRing(i) {
    const n = document.getElementById('kbBell' + i);
    if (!n) return;
    kbReplay(n, 'ring');
    if (!kb.L.free) n.classList.add('rang');
    playTone([1047, 1319, 1568, 1175, 1397, 1760][i % 6], 0.6, 0.12, 'sine');
}

// Marbles that are home, or lying in the grass
function kbSweep() {
    kb.balls.filter(b => b.done).forEach(b => {
        b.node.remove();
        if (kb.L.free) {
            if (b.done === 'in') {
                kbCount();
                kbReplay(kbEl.querySelector('.kb-uni'), 'hop');
                [784, 1047].forEach((f, k) => setTimeout(() => playTone(f, 0.12, 0.09, 'triangle'), k * 90));
                ovCheer(kbEl, document.getElementById('kbGoalFront'), ['💖', '✨', '⭐']);
            } else playTone(200, 0.08, 0.06, 'triangle');
        } else if (b.done === 'in') kbWin(b);
        else kbMiss(b);
    });
    kb.balls = kb.balls.filter(b => !b.done);
    if (!kb.balls.length) kbEl.classList.remove('rolling');
}

function kbCount() {
    kbSave.n++;
    kbStore();
    document.getElementById('kbRoomCount').textContent = kbSave.n;
}

// Everything back to how it was before the ride; the lines stay
function kbReset() {
    kb.balls.forEach(b => b.node.remove());
    kb.balls = [];
    kb.bells.clear();
    kb.phase = 'draw';
    if (!kb.L.free) kb.t = 0;
    kbEl.classList.remove('rolling', 'won');
    kbEl.querySelectorAll('.kb-star.got, .kb-bell.rang, .kb-lid.open').forEach(n => n.classList.remove('got', 'rang', 'open', 'ring'));
    kbMoveThings();
    kbButtons();
}

function kbMiss(b) {
    kb.misses++;
    playFreqSweep(420, 180, 0.25, 0.09);
    kb.trail.push([b.x, b.y]);
    document.getElementById('kbTrail').setAttribute('d', kbPath(kb.trail));
    kbPuff(b);
    kbReset();
}
// A little puff where the marble ended
function kbPuff(b) {
    const n = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    n.setAttribute('x', Math.max(30, Math.min(KB_W - 30, b.x)));
    n.setAttribute('y', Math.min(KB_H - 10, b.y + 14));
    n.setAttribute('class', 'kb-puff');
    n.textContent = '💨';
    document.getElementById('kbBalls').appendChild(n);
    setTimeout(() => n.remove(), 700);
}

function kbWin(b) {
    kb.phase = 'won';
    kb.run++;
    kb.misses = 0;
    if (kb.pen) kbPenUp();
    kb.finger = null;
    kbSave.stars[kb.lvl] = Math.max(kbSave.stars[kb.lvl] || 0, b.stars.length);
    kbCount();
    kbEl.classList.add('won');
    kbButtons();
    playWin();
    const run = kb.run, uni = document.getElementById('kbGoalBack');
    [0, 500, 1000].forEach(ms => setTimeout(() => {
        if (marblesOpen && kb.run === run && kb.phase === 'won') ovCheer(kbEl, uni, ['💖', '🦄', '✨', '⭐', '🔮']);
    }, ms));
}

/* ─── Levels en knoppen ─── */
function kbLevel(i) {
    kb.lvl = kbSave.level = i;
    kbStore();
    const free = i === KB_FREE;
    kb.L = free ? Object.assign(kbSave.free, { free: true }) : KB_LEVELS[i];
    kb.strokes = free ? kbSave.free.lines.map((l, k) => kbStroke(l, k % KB_COLORS.length)) : [];
    Object.assign(kb, { balls: [], t: 0, acc: 0, phase: 'draw', tool: 'pen', finger: null, pen: null, drag: null, hint: 0, misses: 0, trail: [] });
    kb.run++;
    cancelAnimationFrame(kb.raf);
    kbEl.classList.remove('rolling', 'won', 'pick');
    kbEl.classList.toggle('free', free);
    kbDrawField();
    kbEl.classList.toggle('locked', !free && !!kb.L.bells);
    kbButtons();
    if (free) kbRunLoop();
}

function kbKeepFree() {
    if (!kb.L.free) return;
    kbSave.free.lines = kb.strokes.map(s => s.pts.map(p => p.map(Math.round)));
    kbStore();
}

function kbButtons() {
    const free = kb.L.free, got = kbSave.stars[kb.lvl];
    document.getElementById('kbLevelBtn').innerHTML = free ? '🎨' : `${KB_ROWS[Math.floor(kb.lvl / 6)]} ${kb.lvl + 1}`;
    document.getElementById('kbGot').textContent = free ? '' : got === undefined ? '' : '⭐'.repeat(got) || '✔️';
    document.getElementById('kbPlay').textContent = kb.phase === 'won' ? '➡️' : kb.phase === 'roll' ? '⏹️' : '▶️';
    document.getElementById('kbPlay').setAttribute('aria-label', kb.phase === 'won' ? 'Volgende' : kb.phase === 'roll' ? 'Terug' : 'Rollen');
    document.getElementById('kbPen').classList.toggle('sel', kb.tool === 'pen');
    document.getElementById('kbWipe').classList.toggle('sel', kb.tool === 'wipe');
    // Missed a few times? Then the light bulb offers itself, quietly
    document.getElementById('kbHelp').classList.toggle('call', kb.phase === 'draw' && kb.misses >= 4 && kb.hint < (kb.L.sol || []).length);
}

function kbShowPick() {
    document.getElementById('kbPick').innerHTML = KB_ROWS.map((icon, r) => `<div class="kb-row"><span>${icon}</span>${KB_LEVELS.slice(r * 6, r * 6 + 6).map((_, c) => {
        const i = r * 6 + c, s = kbSave.stars[i];
        return `<button class="kb-tile r${r}${i === kb.lvl ? ' cur' : ''}" data-level="${i}" aria-label="Level ${i + 1}">${i + 1}<small>${s === undefined ? '' : '⭐'.repeat(s) || '✔️'}</small></button>`;
    }).join('')}</div>`).join('') + `<button class="kb-tile free" data-level="${KB_FREE}" aria-label="Vrij bouwen">🎨 🔮 🔔</button>`;
    kbEl.classList.add('pick');
}

function openMarbles() {
    marblesOpen = true;
    kbEl.classList.add('open');
    // Back to the same level: her lines are still there
    if (kb.lvl === kbSave.level && kb.phase !== 'won' && !kb.L.free) { kbDrawField(); kbButtons(); } else if (kb.phase === 'won' && kb.lvl < KB_FREE) kbLevel(kb.lvl + 1);
    else kbLevel(kbSave.level);
    playMusicBox();
}

function closeMarbles() {
    if (kb.phase !== 'won') kbReset();
    if (kb.pen) kbPenUp();
    kb.run++;
    kb.finger = null;
    kb.drag = null;
    marblesOpen = false;
    cancelAnimationFrame(kb.raf);
    kbEl.classList.remove('open', 'pick');
    kbStage.innerHTML = '';
    burst(state.x, 320, 30);
    playSparkleSound();
}

document.getElementById('kbPick').addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-level]');
    playPop();
    if (b) kbLevel(+b.dataset.level);
    else kbEl.classList.remove('pick');
});
[['kbLevelBtn', () => { playPop(); if (kbEl.classList.contains('pick')) kbEl.classList.remove('pick'); else kbShowPick(); }],
['kbPen', () => { playPop(); kb.tool = 'pen'; kbButtons(); }],
['kbWipe', () => { playPop(); kb.tool = kb.tool === 'wipe' ? 'pen' : 'wipe'; kbButtons(); }],
['kbClear', () => {
    if (kb.phase === 'won') return;
    kb.pen = null;
    kb.strokes = [];
    kbDrawLines();
    kbDrawGhost();
    kbKeepFree();
    playFreqSweep(800, 250, 0.3, 0.08);
}],
['kbHelp', () => {
    if (kb.phase === 'won' || kb.L.free) return;
    kb.hint = Math.min(kb.L.sol.length, kb.hint + 1);
    kb.tool = 'pen';
    kb.misses = 0;
    kbDrawGhost();
    kbButtons();
    playFreqSweep(800, 1600, 0.2, 0.07);
}],
['kbPlay', () => {
    if (kb.phase === 'won') { playPop(); kbLevel(kb.lvl + 1); } else if (kb.phase === 'roll') { playPop(); kbReset(); } else kbGo();
}],
['kbClose', closeMarbles]].forEach(([id, fn]) => {
    document.getElementById(id).addEventListener('pointerdown', (e) => { e.stopPropagation(); kbEl.classList.contains('pick') && id !== 'kbLevelBtn' && kbEl.classList.remove('pick'); fn(); });
});
// Free building: a new thing lands in the middle, then drag it where you want
document.getElementById('kbStuff').addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-kind]');
    if (!b || !kb.L.free) return;
    const kind = b.dataset.kind, list = kb.L[kind];
    if (list.length >= KB_KINDS[kind]) { bounceEl(b, 'nope'); playTone(170, 0.1, 0.07, 'triangle'); return; }
    const k = list.length;
    list.push({
        tramps: [300 + k * 150 % 450, 400 + k * 30, 0], bells: [350 + k * 90 % 400, 180 + k * 25],
        mills: [420 + k * 190 % 380, 330, 80, k % 2 ? -1.6 : 1.6], gates: [250, 420 - k * 120, 720, 130 + k * 120]
    }[kind]);
    kb.tool = 'pen';
    kbItems();
    kbButtons();
    kbKeepFree();
    kbRunLoop();
    playPop();
});
kbEl.addEventListener('pointerdown', (e) => e.stopPropagation());
