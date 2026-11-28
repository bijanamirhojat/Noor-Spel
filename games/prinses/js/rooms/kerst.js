/* 🎄 Kerstkamer: de kerstboom versieren (kies een bal, strik, snoepje... en tik op de boom; piek erop,
   slinger, lampjes aan). Dan slapen: 's nachts vliegt de Kerstman met zijn slee langs en legt hij cadeautjes onder
   de boom; 's ochtends tik je ze open. De boom (met de cadeautjes) blijft zo staan in de kamer en in noor-prinses-kerstboom;
   als het donker is in de kamer, branden de lampjes van de boom (laag boven de nacht, zoals de lamp).
   Verder: raam met sneeuw en een sneeuwpop, een bord kerstkoekjes en een sneeuwbol om te schudden. */
const KR_KEY = 'noor-prinses-kerstboom';
const KR_MAX = 40;
const KR_DECOS = [
    { k: 'rood', ball: '#dc2626' },
    { k: 'goud', ball: '#eab308' },
    { k: 'blauw', ball: '#2563eb' },
    { k: 'roze', ball: '#ec4899' },
    { k: 'strik', emoji: '🎀' },
    { k: 'snoep', emoji: '🍬' },
    { k: 'sneeuw', emoji: '❄️' },
    { k: 'bel', emoji: '🔔' }
];
// The three layers of the tree (viewBox 240 x 250)
const KR_TIERS = [[[120, 22], [80, 92], [160, 92]], [[120, 62], [60, 152], [180, 152]], [[120, 112], [45, 207], [195, 207]]];
const KR_LIGHTS = [[112, 60], [130, 78], [100, 86], [120, 104], [88, 124], [142, 118], [74, 144], [108, 140], [160, 140],
    [126, 160], [92, 170], [64, 188], [150, 178], [176, 196], [116, 192], [84, 200], [136, 202], [58, 202]];
const KR_LIGHT_COLORS = ['#fde047', '#f87171', '#60a5fa', '#4ade80', '#f9a8d4'];
// Where the Kerstman's presents stand: x, y, size, paper, ribbon
const KR_GIFT_SPOTS = [[2, 200, 44, '#dc2626', '#fde047'], [190, 202, 44, '#2563eb', '#fff'], [48, 216, 34, '#ec4899', '#fff']];
const KR_TOYS = ['🧸', '🦄', '🪀', '🚂', '🎨', '🐶', '🐱', '🐰', '👑', '🎠', '🧩', '🪁', '🎺', '🛼', '🐴', '📚', '🎹', '🦖', '🚀', '🪆'];

// presents: [{ toy, open }] from the Kerstman, under the tree until he comes again
function krEmptyTree() { return { items: [], star: false, garland: false, lights: false, presents: [] }; }
let krTree = krEmptyTree();
try {
    const s = JSON.parse(localStorage.getItem(KR_KEY));
    if (s && typeof s === 'object') {
        krTree.items = Array.isArray(s.items) ? s.items.filter(d => d && KR_DECOS.some(o => o.k === d.k)
            && Number.isFinite(d.x) && Number.isFinite(d.y)).slice(-KR_MAX) : [];
        krTree.star = !!s.star;
        krTree.garland = !!s.garland;
        krTree.lights = !!s.lights;
        krTree.presents = Array.isArray(s.presents) ? s.presents.filter(g => g && KR_TOYS.includes(g.toy))
            .slice(0, KR_GIFT_SPOTS.length).map(g => ({ toy: g.toy, open: !!g.open })) : [];
    }
} catch (e) {}
function krSave() { try { localStorage.setItem(KR_KEY, JSON.stringify(krTree)); } catch (e) {} }

function krInTri(px, py, [a, b, c]) {
    const s = (p, q, r) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]);
    const pt = [px, py];
    const d1 = s(pt, a, b), d2 = s(pt, b, c), d3 = s(pt, c, a);
    return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
}
function krOnTree(x, y) { return KR_TIERS.some(t => krInTri(x, y, t)); }

function krStarPath(cx, cy, s) {
    const p = [];
    for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.45 : s;
        p.push(`${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`);
    }
    return 'M' + p.join(' L') + 'Z';
}

function krDecoSVG(d, cls = '') {
    const o = KR_DECOS.find(v => v.k === d.k);
    if (o.ball) {
        return `<g class="kr-deco ${cls}" transform="translate(${d.x} ${d.y})">
            <rect x="-2.5" y="-10" width="5" height="4" fill="#ca8a04"/>
            <circle r="7.5" fill="${o.ball}"/><circle cx="-2.5" cy="-2.5" r="2.2" fill="#fff" opacity="0.6"/></g>`;
    }
    return `<text class="kr-deco ${cls}" x="${d.x}" y="${d.y + 6}" font-size="17" text-anchor="middle">${o.emoji}</text>`;
}

// The whole tree as SVG. only = 'lights': just the lights and the star (the glow layer in the room)
function krTreeSVG(t, { only = '', fresh = -1, hideGifts = false, popIn = false, tears = [], toyNew = -1 } = {}) {
    const lights = KR_LIGHTS.map(([x, y], i) => `<circle class="kr-light" cx="${x}" cy="${y}" r="4.4"
        fill="${KR_LIGHT_COLORS[i % KR_LIGHT_COLORS.length]}" style="animation-delay:${-(i * 0.37) % 1.6}s"/>`).join('');
    const star = t.star ? `<path class="kr-star" d="${krStarPath(120, 20, 17)}" fill="#facc15" stroke="#ca8a04" stroke-width="2"/>` : '';
    if (only === 'lights') return `<svg viewBox="0 0 240 250" class="kr-tree-svg">${t.lights ? lights : ''}${star}</svg>`;
    const tiers = KR_TIERS.map(([a, b, c], i) => `<path d="M${a[0]} ${a[1]} L${b[0]} ${b[1]} Q${a[0]} ${b[1] + 12} ${c[0]} ${c[1]}Z"
        fill="${['#22c55e', '#16a34a', '#15803d'][i]}"/>`).join('');
    const garland = t.garland ? `<path d="M96 76 Q122 92 146 80 M76 124 Q118 146 166 128 M60 176 Q120 204 184 180" class="kr-garland"/>` : '';
    const gifts = hideGifts ? '' : t.presents.map((g, i) => {
        const [x, y, s, c, r] = KR_GIFT_SPOTS[i];
        if (g.open) return `<text class="kr-toy${i === toyNew ? ' new' : ''}" x="${x + s / 2}" y="${y + s * 0.85}" font-size="${s}" text-anchor="middle">${g.toy}</text>`;
        const torn = (tears[i] || 0) > 0 ? `<path d="M${x + 3} ${y + s * 0.2} L${x + s * 0.45} ${y + s * 0.35} L${x + s * 0.3} ${y + s * 0.6} L${x + s * 0.5} ${y + s * 0.8} L${x + 3} ${y + s * 0.8}Z" fill="#fef3c7"/>` : '';
        return `<g class="kr-gift${popIn ? ' pop' : ''}" data-i="${i}" style="animation-delay:${popIn ? i * 0.35 : -i * 0.3}s"><rect x="${x}" y="${y}" width="${s}" height="${s * 0.8}" rx="3" fill="${c}"/>
        <rect x="${x + s / 2 - 3}" y="${y}" width="6" height="${s * 0.8}" fill="${r}"/><rect x="${x}" y="${y + s * 0.3}" width="${s}" height="6" fill="${r}"/>
        <circle cx="${x + s / 2 - 5}" cy="${y - 3}" r="5" fill="${r}"/><circle cx="${x + s / 2 + 5}" cy="${y - 3}" r="5" fill="${r}"/>${torn}</g>`;
    }).join('');
    return `<svg viewBox="0 0 240 250" class="kr-tree-svg${t.lights ? ' lit' : ''}">
        <rect x="108" y="200" width="24" height="26" fill="#78350f"/>
        <path d="M92 222 H148 L142 250 H98Z" fill="#b91c1c"/><rect x="88" y="218" width="64" height="8" rx="3" fill="#dc2626"/>
        ${tiers}${garland}${lights}
        ${t.items.map((d, i) => krDecoSVG(d, i === fresh ? 'new' : '')).join('')}
        ${star}${gifts}
    </svg>`;
}

function krRenderRoomTree() {
    const tree = document.getElementById('krRoomTree');
    const glow = document.getElementById('krRoomGlow');
    if (tree) tree.innerHTML = krTreeSVG(krTree);
    if (glow) glow.innerHTML = krTreeSVG(krTree, { only: 'lights' });
}

defineRoom({
    key: 'kerst',
    name: 'Kerstkamer',
    icon: '🎄',
    say: 'De kerstkamer! De boom versieren!',
    lampX: 760,
    build(x) {
        // A green garland with red bows along the ceiling (the lift stays free on the left)
        place(el(`<div class="kr-garland-top"><svg viewBox="0 0 560 50"><path d="M0 10 Q70 40 140 10 Q210 40 280 10 Q350 40 420 10 Q490 40 560 10"
            stroke="#15803d" stroke-width="12" fill="none" stroke-linecap="round"/>
            ${[0, 140, 280, 420, 560].map(bx => `<text x="${bx}" y="22" font-size="22" text-anchor="middle">🎀</text>`).join('')}</svg></div>`), x + 220, 0);
        addObj(`<div class="kr-window"><div class="sky"><div class="snow"></div><div class="snow s2"></div><span class="man">⛄</span></div><div class="kr-wframe"></div></div>`,
            x + 225, 70, x + 300, (node) => {
                node.classList.remove('flurry'); void node.offsetWidth; node.classList.add('flurry');
                // Jingle bells
                [1319, 1568, 1319, 1760, 1568].forEach((f, k) => setTimeout(() => { playTone(f, 0.12, 0.06, 'sine'); playTone(f * 2, 0.08, 0.02, 'sine'); }, k * 110));
            });
        addObj(`<div class="kr-cookies"><div class="plate"></div><div class="cs" id="krCookies"></div><div class="milk">🥛</div></div>`,
            x + 230, 318, x + 290, (node) => {
                const c = document.getElementById('krCookies');
                const n = c.children.length;
                if (!n) {
                    krFillCookies();
                    [523, 659, 784].forEach((f, k) => setTimeout(() => playTone(f, 0.12, 0.08, 'triangle'), k * 90));
                    return;
                }
                c.lastElementChild.remove();
                // Crunch
                for (let k = 0; k < 3; k++) setTimeout(() => playTone(300 + Math.random() * 300, 0.05, 0.08, 'square'), k * 80);
                bounceEl(node, 'jump');
            });
        addObj(`<div class="kr-tree"><div class="t" id="krRoomTree"></div><div class="tap-hint" style="left:120px;top:-10px">👇</div></div>`,
            x + 400, 108, x + 540, openTree);
        // The lights again, above the night layer: they glow when the room is dark
        place(el('<div class="kr-glow" id="krRoomGlow"></div>'), x + 400, 108);
        addObj(`<div class="kr-globe"><div class="ball"><span>🦌</span><div class="flakes"></div></div><div class="base"></div></div>`,
            x + 690, 290, x + 700, (node) => {
                node.classList.remove('shake'); void node.offsetWidth; node.classList.add('shake');
                for (let k = 0; k < 6; k++) setTimeout(() => playTone(1800 + Math.random() * 900, 0.06, 0.03, 'sine'), 200 + k * 120);
            });
        place(el('<div class="kr-table"></div>'), x + 670, 380);
        krFillCookies();
        krRenderRoomTree();
    },
    tick() {
        const glow = document.getElementById('krRoomGlow');
        if (glow) glow.classList.toggle('on', currentRoomKey() === 'kerst' && darkHere());
    }
});

function krFillCookies() {
    const c = document.getElementById('krCookies');
    if (c) c.innerHTML = '<span>🍪</span><span>⭐</span><span>🍪</span><span>⭐</span><span>🍪</span>';
}

/* ─────────── Boom versieren (overlay) ─────────── */
const krEl = document.getElementById('krOv');
let treeOpen = false;
registerOverlay(() => treeOpen, closeTree);
const kr = { pick: 'rood', cheered: false, phase: 'day', tears: [], timers: [] };
function krLater(fn, ms) { kr.timers.push(setTimeout(fn, ms)); }

function krDone() { return krTree.items.length >= 5 && krTree.star && krTree.lights; }

function krRender(fresh = -1, opts = {}) {
    document.getElementById('krTree').innerHTML = krTreeSVG(krTree, { fresh, tears: kr.tears, hideGifts: kr.phase === 'night' && !opts.popIn, ...opts });
    krEl.classList.toggle('kr-dark', krTree.lights || kr.phase === 'night');
    krEl.classList.toggle('kr-night', kr.phase === 'night');
    document.querySelectorAll('.kr-pick').forEach(b => b.classList.toggle('sel', b.dataset.k === kr.pick));
    const tog = (id, on, next) => {
        const b = document.getElementById(id);
        b.classList.toggle('on', on);
        b.classList.toggle('next', next);
    };
    const n = krTree.items.length;
    tog('krStar', krTree.star, n >= 5 && !krTree.star);
    tog('krGarland', krTree.garland, false);
    tog('krLights', krTree.lights, n >= 5 && krTree.star && !krTree.lights);
    const wrapped = krTree.presents.filter(g => !g.open).length;
    tog('krSleep', false, n >= 5 && krTree.star && krTree.lights && !wrapped && kr.phase === 'day');
    document.getElementById('krTray').classList.toggle('next', n === 0);
    document.getElementById('krHint').textContent =
        kr.phase === 'night' ? '😴 Sssst… de Kerstman komt!'
        : wrapped ? '🎁 De Kerstman is geweest! Tik op je cadeautjes!'
        : krTree.presents.length && krTree.presents.every(g => g.open) ? '🎄 Fijne kerst!'
        : n === 0 ? '🔴 Kies een bal en tik op de boom!'
        : n < 5 ? '🎄 Nog meer versiering!'
        : !krTree.star ? '⭐ Zet de piek erop!'
        : !krTree.lights ? '💡 Doe de lampjes aan!'
        : '🌙 Ga slapen… misschien komt de Kerstman!';
}

function krCheck() {
    if (kr.cheered || !krDone()) return;
    kr.cheered = true;
    playCorrect();
    ovCheer(krEl, document.getElementById('krTree'), ['⭐', '✨', '🎄', '❄️']);
}

function krPlace(e) {
    if (kr.phase === 'night') return;
    const gift = e.target.closest && e.target.closest('.kr-gift');
    if (gift) { krUnwrap(+gift.dataset.i); return; }
    const svg = document.querySelector('#krTree svg');
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * 240;
    const y = (e.clientY - r.top) / r.height * 250;
    if (!krOnTree(x, y)) { playTone(220, 0.1, 0.06, 'sine'); return; }
    if (krTree.items.length >= KR_MAX) krTree.items.shift();
    krTree.items.push({ k: kr.pick, x: Math.round(x), y: Math.round(y) });
    krSave();
    krRender(krTree.items.length - 1);
    krRenderRoomTree();
    const i = KR_DECOS.findIndex(d => d.k === kr.pick);
    playTone([523, 587, 659, 698, 784, 880, 988, 1047][i], 0.15, 0.08, 'triangle');
    playTone([523, 587, 659, 698, 784, 880, 988, 1047][i] * 2, 0.1, 0.03, 'sine');
    krCheck();
}

function krToggle(what) {
    if (kr.phase !== 'day') return;
    krTree[what] = !krTree[what];
    krSave();
    krRender();
    krRenderRoomTree();
    if (!krTree[what]) { playTone(330, 0.12, 0.06, 'sine'); return; }
    if (what === 'star') [784, 988, 1175, 1568].forEach((f, k) => setTimeout(() => playTone(f, 0.15, 0.06, 'sine'), k * 80));
    else if (what === 'lights') [523, 659, 784, 1047, 1319].forEach((f, k) => setTimeout(() => playTone(f, 0.1, 0.06, 'triangle'), k * 60));
    else playFreqSweep(400, 900, 0.4, 0.06);
    krCheck();
}

// Go to sleep: the Kerstman flies past in his sleigh and leaves presents under the tree
function krSleep() {
    if (kr.phase !== 'day') return;
    if (krTree.presents.some(g => !g.open)) {
        bounceEl(document.getElementById('krTree'), 'nope');
        return;
    }
    const toys = [];
    while (toys.length < KR_GIFT_SPOTS.length) {
        const t = randomPick(KR_TOYS);
        if (!toys.includes(t)) toys.push(t);
    }
    krTree.presents = toys.map(toy => ({ toy, open: false }));
    kr.tears = [];
    krSave();
    kr.phase = 'night';
    krRender();
    [784, 659, 523, 392].forEach((f, i) => krLater(() => playTone(f, 0.35, 0.06, 'sine'), i * 200));
    const sleigh = document.getElementById('krSleigh');
    const santa = document.getElementById('krSanta');
    krLater(() => {
        sleigh.classList.remove('fly'); void sleigh.offsetWidth; sleigh.classList.add('fly');
        // Jingle bells while he flies
        for (let k = 0; k < 14; k++) krLater(() => playTone(randomPick([1319, 1568, 1760]), 0.08, 0.04, 'sine'), k * 160);
    }, 800);
    krLater(() => {
        santa.classList.add('in');
        // Ho ho ho
        [0, 280, 560].forEach(d => krLater(() => { playTone(165, 0.22, 0.12, 'triangle'); playTone(110, 0.22, 0.06, 'sine'); }, d));
    }, 3200);
    krLater(() => {
        krRender(-1, { popIn: true });
        KR_GIFT_SPOTS.forEach((_, i) => krLater(() => playTone([880, 988, 1175][i], 0.15, 0.07, 'triangle'), i * 350));
    }, 4300);
    krLater(() => santa.classList.add('out'), 5800);
    krLater(krMorning, 6800);
}

function krMorning() {
    kr.timers.forEach(clearTimeout);
    kr.timers = [];
    kr.phase = 'day';
    const santa = document.getElementById('krSanta');
    santa.classList.remove('in', 'out');
    document.getElementById('krSleigh').classList.remove('fly');
    krRender();
    krRenderRoomTree();
    [523, 659, 784, 1047].forEach((f, k) => setTimeout(() => playTone(f, 0.25, 0.07, 'triangle'), k * 140));
}

// Two taps tear the paper, the third opens it
function krUnwrap(i) {
    const g = krTree.presents[i];
    if (!g || g.open) return;
    kr.tears[i] = (kr.tears[i] || 0) + 1;
    for (let n = 0; n < 3; n++) setTimeout(() => playFreqSweep(1400 + Math.random() * 400, 600, 0.07, 0.07), n * 60);
    if (kr.tears[i] < 3) { krRender(); return; }
    g.open = true;
    krSave();
    krRender(-1, { toyNew: i });
    krRenderRoomTree();
    const toy = document.querySelector('#krTree .kr-toy.new');
    if (toy) ovCheer(krEl, toy, ['✨', '⭐', '🎉', '❄️']);
    [659, 784, 988, 1319].forEach((f, k) => setTimeout(() => playTone(f, 0.12, 0.07, 'sine'), k * 70));
    if (krTree.presents.every(p => p.open)) setTimeout(playCorrect, 400);
}

function krClear() {
    if (kr.phase !== 'day') return;
    krTree = krEmptyTree();
    kr.cheered = false;
    krSave();
    _playWhoosh();
    krRender();
    krRenderRoomTree();
}

KR_DECOS.forEach(d => {
    const face = d.ball ? `<span class="kr-ball" style="--c:${d.ball}"></span>` : d.emoji;
    const b = el(`<button class="bd-btn kr-pick" data-k="${d.k}" aria-label="${d.k}">${face}</button>`);
    b.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        kr.pick = d.k;
        playTone(880, 0.06, 0.05, 'sine');
        krRender();
    });
    document.getElementById('krTray').appendChild(b);
});
document.getElementById('krTree').addEventListener('pointerdown', (e) => { e.stopPropagation(); krPlace(e); });
document.getElementById('krStar').addEventListener('pointerdown', (e) => { e.stopPropagation(); krToggle('star'); });
document.getElementById('krGarland').addEventListener('pointerdown', (e) => { e.stopPropagation(); krToggle('garland'); });
document.getElementById('krLights').addEventListener('pointerdown', (e) => { e.stopPropagation(); krToggle('lights'); });
document.getElementById('krSleep').addEventListener('pointerdown', (e) => { e.stopPropagation(); krSleep(); });
document.getElementById('krClear').addEventListener('pointerdown', (e) => { e.stopPropagation(); krClear(); });

function openTree() {
    treeOpen = true;
    kr.cheered = krDone();
    krEl.classList.add('open');
    krRender();
}

function closeTree() {
    treeOpen = false;
    // Closed in the middle of the night: the presents are already under the tree
    if (kr.phase === 'night') krMorning();
    krEl.classList.remove('open');
    _playWhoosh();
}
document.getElementById('krClose').addEventListener('pointerdown', (e) => { e.stopPropagation(); closeTree(); });
krEl.addEventListener('pointerdown', (e) => e.stopPropagation());
