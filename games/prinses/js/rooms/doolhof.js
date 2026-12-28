/* 🌿 Doolhof: teken met je vinger een lijn van de prinses naar haar eenhoorn. Is de lijn af, dan loopt de prinses
   hem na, pakt onderweg de sterretjes en springt op de eenhoorn.
   Gemaakt voor een vinger op de iPad: brede paden, de lijn blijft zelf in het midden van het pad, een beetje over
   de heg gaan geeft niet, loslaten mag (verder bij het puntje), teruggaan veegt de lijn uit.
   Elk doolhof is nieuw (mzMake); er zijn zeven maten, en na drie keer goed komt vanzelf de volgende maat.
   Vanaf het kasteel (hard) zijn er lange doodlopende paden en zie je de sterretjes pas als de prinses erlangs loopt.
   De laatste (night) is donker: alleen rond het puntje van de lijn brandt licht.
   💡 laat een vingertje het volgende stukje voordoen. Aantal en maat staan in noor-prinses-doolhof. */
const MZ_KEY = 'noor-prinses-doolhof';
const MZ_SIZES = [
    { icon: '🌱', cols: 5, rows: 4 }, { icon: '🌷', cols: 7, rows: 5 },
    { icon: '🌳', cols: 8, rows: 6 }, { icon: '🏰', cols: 10, rows: 7, hard: true },
    { icon: '🐉', cols: 13, rows: 9, hard: true }, { icon: '👑', cols: 15, rows: 10, hard: true },
    { icon: '🌙', cols: 13, rows: 9, hard: true, night: true }
];
const MZ_PER_SIZE = 3;            // wins before the next size comes by itself
const MZ_U = 100;                 // drawing units per maze cell
const MZ_SIDE = 140;              // grass left (princess) and right (unicorn) of the maze
const MZ_STARS = 3;
const MZ_NOTES = [523, 587, 659, 784, 880, 1047, 1175, 1319];
const mzSave = { n: 0, size: 0, streak: 0 };
try {
    const d = JSON.parse(localStorage.getItem(MZ_KEY));
    if (d) {
        mzSave.n = Math.max(0, parseInt(d.n, 10) || 0);
        mzSave.size = Math.min(MZ_SIZES.length - 1, Math.max(0, parseInt(d.size, 10) || 0));
        mzSave.streak = Math.max(0, parseInt(d.streak, 10) || 0);
    }
} catch (e) {}
function mzStore() {
    try { localStorage.setItem(MZ_KEY, JSON.stringify(mzSave)); } catch (e) {}
}

defineRoom({
    key: 'doolhof',
    name: 'Doolhof',
    icon: '🌿',
    say: 'Het doolhof! Breng de prinses naar haar eenhoorn!',
    build(x) {
        addObj(`<div class="mz-gate">
            <div class="mz-peek">${unicornSVG(uniLook, 'mzr')}</div>
            <div class="mz-hedge l"></div><div class="mz-hedge r"></div><div class="mz-hedge t"></div>
            <span class="f f1">🌸</span><span class="f f2">🌼</span><span class="f f3">🌷</span><span class="f f4">🌸</span>
            <div class="tap-hint" style="left:135px;top:-50px">👇</div>
        </div>`, x + 240, 130, x + 390, openMaze);
        addObj(`<div class="mz-sign"><div class="board">🦄 <b id="mzRoomCount">${mzSave.n}</b></div><div class="post"></div></div>`, x + 90, 270, x + 150, (node) => {
            bounceEl(node, 'jump');
            [659, 784, 1047].forEach((f, k) => setTimeout(() => playTone(f, 0.12, 0.07, 'triangle'), k * 90));
        });
        // A little maze in a frame: tap for another one
        addObj(`<div class="frame mz-frame">${mzPictureSVG()}</div>`, x + 80, 90, x + 140, (node) => {
            node.innerHTML = mzPictureSVG();
            playFreqSweep(500, 1100, 0.2, 0.07);
        });
        addObj('<div class="mz-bush"><i></i><i></i><i></i><div class="pot"></div><span class="bf">🦋</span></div>', x + 620, 250, x + 660, (node) => {
            node.classList.remove('fly');
            void node.offsetWidth;
            node.classList.add('fly');
            playFreqSweep(300, 700, 0.25, 0.06);
        });
    }
});

/* ─────────── Doolhof maken ───────────
   Cells are numbered r * cols + c. Two extra cells lie outside the maze: START (the princess, left of the
   entrance) and GOAL (the unicorn, right of the exit). links[i] = set of cells you can walk to from i.
   There are no loops, so there is exactly one way to the unicorn. */
function mzCarve(cols, rows) {
    const total = cols * rows;
    const links = Array.from({ length: total + 2 }, () => new Set());
    const join = (a, b) => { links[a].add(b); links[b].add(a); };
    const seen = new Set([0]);
    const stack = [0];
    while (stack.length) {
        const i = stack[stack.length - 1];
        const c = i % cols, r = Math.floor(i / cols);
        const free = [];
        if (c > 0) free.push(i - 1);
        if (c < cols - 1) free.push(i + 1);
        if (r > 0) free.push(i - cols);
        if (r < rows - 1) free.push(i + cols);
        const next = free.filter(j => !seen.has(j));
        if (!next.length) { stack.pop(); continue; }
        const j = randomPick(next);
        seen.add(j);
        join(i, j);
        stack.push(j);
    }
    const startRow = Math.floor(Math.random() * rows);
    const goalRow = Math.floor(Math.random() * rows);
    join(total, startRow * cols);
    join(total + 1, goalRow * cols + cols - 1);
    return { cols, rows, links, start: total, goal: total + 1, startRow, goalRow };
}

// The way from a to b (both included)
function mzRoute(m, a, b) {
    const prev = new Map([[a, null]]);
    const queue = [a];
    while (queue.length && !prev.has(b)) {
        const i = queue.shift();
        m.links[i].forEach(j => { if (!prev.has(j)) { prev.set(j, i); queue.push(j); } });
    }
    const path = [];
    for (let i = b; i !== null && i !== undefined; i = prev.get(i)) path.unshift(i);
    return path;
}

// How easy it is to get lost: a long way with many long dead ends beside it
function mzScore(m) {
    const on = new Set(m.route);
    let score = m.route.length / 2;
    m.route.forEach(i => m.links[i].forEach(j => {
        if (on.has(j)) return;
        let depth = 0;
        let layer = [[j, i]];
        while (layer.length) {
            depth++;
            layer = layer.flatMap(([c, from]) => [...m.links[c]].filter(n => n !== from).map(n => [n, c]));
        }
        score += Math.min(depth, 12);
    }));
    return score;
}

// Not a straight walk, but with side paths left to get lost in. Hard: the trickiest of a whole pile
function mzMake(cols, rows, hard) {
    if (hard) {
        let best = null;
        for (let k = 0; k < 30; k++) {
            const m = mzMake(cols, rows);
            m.score = mzScore(m);
            if (!best || m.score > best.score) best = m;
        }
        return best;
    }
    let m;
    for (let k = 0; k < 40; k++) {
        m = mzCarve(cols, rows);
        m.route = mzRoute(m, m.start, m.goal);
        const len = m.route.length - 2;
        if (len >= cols * 1.35 && len <= cols * rows * 0.65) break;
    }
    return m;
}

// Middle of a cell in drawing units
function mzPos(m, i) {
    if (i === m.start) return { x: -MZ_U / 2, y: (m.startRow + 0.5) * MZ_U };
    if (i === m.goal) return { x: (m.cols + 0.5) * MZ_U, y: (m.goalRow + 0.5) * MZ_U };
    return { x: (i % m.cols + 0.5) * MZ_U, y: (Math.floor(i / m.cols) + 0.5) * MZ_U };
}

function mzWallPath(m) {
    const { cols, rows, links } = m;
    const d = [];
    const seg = (x1, y1, x2, y2) => d.push(`M${x1 * MZ_U} ${y1 * MZ_U}L${x2 * MZ_U} ${y2 * MZ_U}`);
    seg(0, 0, cols, 0);
    seg(0, rows, cols, rows);
    for (let r = 0; r < rows; r++) {
        if (r !== m.startRow) seg(0, r, 0, r + 1);
        if (r !== m.goalRow) seg(cols, r, cols, r + 1);
        for (let c = 0; c < cols; c++) {
            const i = r * cols + c;
            if (c < cols - 1 && !links[i].has(i + 1)) seg(c + 1, r, c + 1, r + 1);
            if (r < rows - 1 && !links[i].has(i + cols)) seg(c, r + 1, c + 1, r + 1);
        }
    }
    return d.join('');
}

function mzLinePath(m, cells) {
    return cells.map((i, k) => { const p = mzPos(m, i); return `${k ? 'L' : 'M'}${p.x} ${p.y}`; }).join('');
}

function mzPictureSVG() {
    const m = mzMake(4, 4);
    return `<svg viewBox="-60 -20 520 440" class="mz-pic">
        <path d="${mzWallPath(m)}" stroke="#15803d" stroke-width="22" stroke-linecap="round" fill="none"/>
        <path d="${mzLinePath(m, m.route)}" stroke="#f472b6" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 38" fill="none"/>
    </svg>`;
}

/* ─────────── Tekenen (overlay) ─────────── */
const mzEl = document.getElementById('mzOv');
const mzStage = document.getElementById('mzStage');
let mazeOpen = false;
registerOverlay(() => mazeOpen, closeMaze);
// line = the drawn cells (starts at the princess), cur = where on the line the finger is
const mz = { m: null, line: [], cur: 0, finger: null, last: null, live: null, phase: 'draw', run: 0, raf: 0, hintT: 0, bonkT: 0, stars: [] };

function mzNew() {
    const { cols, rows, hard, night } = MZ_SIZES[mzSave.size];
    const m = mzMake(cols, rows, hard);
    const w = cols * MZ_U, h = rows * MZ_U;
    Object.assign(mz, { m, line: [m.start], cur: 0, finger: null, last: null, live: null, phase: 'draw' });
    mz.run++;
    cancelAnimationFrame(mz.raf);
    mzStopHint();

    // Stars spread over the way to the unicorn
    const inner = m.route.slice(1, -1);
    mz.stars = Array.from({ length: MZ_STARS }, (_, k) => inner[Math.floor((k + 0.6) * inner.length / MZ_STARS)]);

    const walls = mzWallPath(m);
    const flowers = [];
    for (let k = 0; k < cols * rows * 0.6; k++) {
        // On the outer hedge and on the corners inside, so they never lie on a path
        flowers.push([Math.floor(Math.random() * (cols + 1)) * MZ_U, Math.floor(Math.random() * (rows + 1)) * MZ_U,
            randomPick(['#f9a8d4', '#fde047', '#fff', '#c4b5fd'])]);
    }
    const s = mzPos(m, m.start), g = mzPos(m, m.goal);
    const drawn = '<path class="mz-line under" id="mzLineU"/><path class="mz-line" id="mzLine" stroke="url(#mzRainbow)"/>';
    // In the dark: a big sheet with a hole of light, that moves along (much cheaper on the iPad than a mask)
    const dark = `<g id="mzDark"><rect x="${-w * 2}" y="${-h * 2 - 400}" width="${w * 4}" height="${h * 4 + 800}" fill="url(#mzGlow)"/></g>`;
    mzStage.innerHTML = `<svg class="mz-svg" id="mzSvg" viewBox="${-MZ_SIDE} -30 ${w + MZ_SIDE * 2} ${h + 60}">
        <defs><linearGradient id="mzRainbow" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="300" y2="300" spreadMethod="repeat">
            ${['#f472b6', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#a78bfa', '#f472b6'].map((c, i) => `<stop offset="${i / 6}" stop-color="${c}"/>`).join('')}
        </linearGradient>
        <radialGradient id="mzGlow" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="260">
            <stop offset="0" stop-color="#1e1b4b" stop-opacity="0"/><stop offset=".55" stop-color="#1e1b4b" stop-opacity="0.1"/><stop offset="1" stop-color="#1e1b4b"/>
        </radialGradient></defs>
        <rect x="0" y="0" width="${w}" height="${h}" fill="#fef3c7"/>
        <path d="M${s.x - 40} ${s.y}H40M${w - 40} ${g.y}H${g.x + 40}" stroke="#fef3c7" stroke-width="74" stroke-linecap="round"/>
        ${night ? '' : drawn}
        <path d="${walls}" class="mz-wall shade" transform="translate(0 7)"/><path d="${walls}" class="mz-wall"/><path d="${walls}" class="mz-wall top"/>
        ${flowers.map(([x, y, c]) => `<g transform="translate(${x} ${y})"><circle r="8" fill="${c}"/><circle r="3" fill="#f59e0b"/></g>`).join('')}
        ${mz.stars.map(i => { const p = mzPos(m, i); return `<g transform="translate(${p.x} ${p.y})"><text class="mz-star${hard ? ' hid' : ''}" data-i="${i}" font-size="44" text-anchor="middle" y="16">⭐</text></g>`; }).join('')}
        ${night ? dark + drawn : ''}
        <g id="mzTip"><circle class="ring" r="30"/><circle r="15" fill="#fff" stroke="#ec4899" stroke-width="6"/></g>
        <g transform="translate(${g.x + 18} ${g.y})"><g class="mz-uni" id="mzUni"><svg x="-70" y="-78" width="140" height="131">${unicornSVG(uniLook, 'mzu')}</svg></g></g>
        <g id="mzGirl"><g class="mz-hop"><g class="mz-face"><svg x="-31" y="-64" width="62" height="99">${princessSVG('mzp')}</svg></g></g></g>
        <text id="mzFinger" font-size="80" x="-22" y="70">👆</text>
    </svg>`;
    applyLook();
    mzEl.classList.remove('won', 'walk');
    mzEl.classList.toggle('mz-night', !!night);
    mzPlaceGirl(s.x - 45, s.y);
    mzRender();
    mzRenderBar();
    mz.hintT = setTimeout(() => mzShowWay(3), 1200);
}

function mzLight(x, y) {
    const d = document.getElementById('mzDark');
    if (d) d.setAttribute('transform', `translate(${x} ${y})`);
}

function mzPlaceGirl(x, y, left) {
    document.getElementById('mzGirl').setAttribute('transform', `translate(${x} ${y})`);
    if (left !== undefined) mzEl.querySelector('.mz-face').classList.toggle('left', left);
}

function mzRenderBar() {
    document.getElementById('mzCount').textContent = `🦄 ${mzSave.n}`;
    const c = document.getElementById('mzRoomCount');
    if (c) c.textContent = mzSave.n;
    document.querySelectorAll('#mzSizes .tool-btn').forEach((b, i) => b.classList.toggle('sel', i === mzSave.size));
}

function mzRender() {
    let d = mzLinePath(mz.m, mz.line);
    const at = mz.live || mzPos(mz.m, mz.line[mz.cur]);
    if (mz.live && mz.cur === mz.line.length - 1) d += `L${at.x} ${at.y}`;
    document.getElementById('mzLine').setAttribute('d', d);
    document.getElementById('mzLineU').setAttribute('d', d);
    const tip = document.getElementById('mzTip');
    tip.setAttribute('transform', `translate(${at.x} ${at.y})`);
    mzLight(at.x, at.y);
}

// Screen -> drawing units (the drawing is centred in the svg)
function mzPoint(e) {
    const r = document.getElementById('mzSvg').getBoundingClientRect();
    const vw = mz.m.cols * MZ_U + MZ_SIDE * 2, vh = mz.m.rows * MZ_U + 60;
    const k = Math.min(r.width / vw, r.height / vh);
    return {
        x: (e.clientX - r.left - (r.width - vw * k) / 2) / k - MZ_SIDE,
        y: (e.clientY - r.top - (r.height - vh * k) / 2) / k - 30
    };
}

// The cell under a point. Beside the maze: the princess or the unicorn, whatever the height
function mzCellAt(p) {
    const { cols, rows, start, goal } = mz.m;
    if (p.x < 0) return start;
    if (p.x >= cols * MZ_U) return goal;
    const r = Math.min(rows - 1, Math.max(0, Math.floor(p.y / MZ_U)));
    return r * cols + Math.floor(p.x / MZ_U);
}

// One step of the finger to a neighbouring cell
function mzStep(i) {
    const { line } = mz;
    if (line[mz.cur + 1] === i) { mz.cur++; return; }
    if (mz.cur > 0 && line[mz.cur - 1] === i) {
        // Going back wipes the line
        if (mz.cur === line.length - 1) line.pop();
        mz.cur--;
        playTone(MZ_NOTES[mz.cur % MZ_NOTES.length] / 2, 0.06, 0.05, 'sine');
        return;
    }
    line.length = mz.cur + 1;
    line.push(i);
    mz.cur++;
    playTone(MZ_NOTES[mz.cur % MZ_NOTES.length], 0.1, 0.08, 'triangle');
    if (mz.stars.includes(i) && !MZ_SIZES[mzSave.size].hard) setTimeout(() => playTone(1568, 0.15, 0.05, 'sine'), 60);
}

// The finger is at p: follow it if you can walk there from the end of the line in one or two steps
function mzFollow(p) {
    const { m } = mz;
    const here = mz.line[mz.cur];
    const cell = mzCellAt(p);
    let ok = true;
    if (cell !== here) {
        const way = mzRoute(m, here, cell);
        ok = way.length <= 3;
        if (ok) way.slice(1).forEach(mzStep);
    }
    // The last bit of line stretches along with the finger, but not through a hedge
    mz.live = null;
    const at = mz.line[mz.cur];
    const c = mzPos(m, at);
    const dx = p.x - c.x, dy = p.y - c.y;
    if (ok && at !== m.start && at !== m.goal) {
        const flat = Math.abs(dx) > Math.abs(dy);
        const open = [...m.links[at]].some(j => {
            const q = mzPos(m, j);
            return flat ? Math.sign(q.x - c.x) === Math.sign(dx) && q.y === c.y : Math.sign(q.y - c.y) === Math.sign(dy) && q.x === c.x;
        });
        const clamp = v => Math.max(-MZ_U / 2, Math.min(MZ_U / 2, v));
        if (open) mz.live = flat ? { x: c.x + clamp(dx), y: c.y } : { x: c.x, y: c.y + clamp(dy) };
    }
    return ok;
}

function mzBonk() {
    const now = performance.now();
    if (now - mz.bonkT < 700) return;
    mz.bonkT = now;
    playTone(170, 0.1, 0.07, 'triangle');
    const ring = mzEl.querySelector('#mzTip .ring');
    ring.classList.remove('call');
    void ring.getBoundingClientRect();
    ring.classList.add('call');
}

mzStage.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (mz.phase !== 'draw' || mz.finger !== null) return;
    mzStopHint();
    const p = mzPoint(e);
    const cell = mzCellAt(p);
    // Put your finger anywhere on the line to go on from there, or close to the end of it
    const on = mz.line.indexOf(cell);
    mz.cur = on >= 0 ? on : mz.line.length - 1;
    if (on < 0 && mzRoute(mz.m, mz.line[mz.cur], cell).length > 3) {
        mzBonk();
        mzRender();
        return;
    }
    mz.finger = e.pointerId;
    mz.last = p;
    mzFollow(p);
    mzRender();
    mzCheckDone();
});
window.addEventListener('pointermove', (e) => {
    if (!mazeOpen || mz.finger !== e.pointerId || mz.phase !== 'draw') return;
    const p = mzPoint(e);
    const from = mz.last;
    // A fast swipe skips cells: walk along it in small steps
    const n = Math.max(1, Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / (MZ_U / 4)));
    let ok = true;
    for (let k = 1; k <= n && mz.line[mz.cur] !== mz.m.goal; k++) {
        ok = mzFollow({ x: from.x + (p.x - from.x) * k / n, y: from.y + (p.y - from.y) * k / n });
    }
    mz.last = p;
    if (!ok) mzBonk();
    mzRender();
    mzCheckDone();
});
function mzLift(e) {
    if (mz.finger !== e.pointerId) return;
    mz.finger = null;
    mz.live = null;
    if (mazeOpen && mz.phase === 'draw') {
        mzRender();
        clearTimeout(mz.hintT);
        mz.hintT = setTimeout(() => mzShowWay(3), 9000);
    }
}
window.addEventListener('pointerup', mzLift);
window.addEventListener('pointercancel', mzLift);

/* A finger shows the next bit, from the last good cell of the line */
function mzStopHint() {
    clearTimeout(mz.hintT);
    const f = document.getElementById('mzFinger');
    if (f) { f.getAnimations().forEach(a => a.cancel()); }
}
function mzShowWay(steps) {
    mzStopHint();
    if (!mazeOpen || mz.phase !== 'draw' || mz.finger !== null) return;
    const { m, line } = mz;
    let good = 0;
    while (good + 1 < line.length && line[good + 1] === m.route[good + 1]) good++;
    const pts = m.route.slice(good, good + steps + 1).map(i => mzPos(m, i));
    const frames = pts.map((p, k) => ({ transform: `translate(${p.x}px, ${p.y}px)`, opacity: k === pts.length - 1 ? 0 : 1 }));
    document.getElementById('mzFinger').animate(frames, { duration: 550 * pts.length, iterations: 2, easing: 'linear' });
}

/* ─────────── De lijn is af: de prinses loopt naar haar eenhoorn ─────────── */
function mzCheckDone() {
    if (mz.phase !== 'draw' || mz.line[mz.cur] !== mz.m.goal) return;
    mz.phase = 'walk';
    mz.finger = null;
    mz.live = null;
    mzRender();
    mzEl.classList.add('walk');
    playCorrect();
    const run = mz.run;
    const pts = mz.line.map(i => mzPos(mz.m, i));
    pts[0].x -= 45;
    pts[pts.length - 1].x -= 50;
    // Long mazes go a bit faster, so the walk never takes much longer than ten seconds
    const speed = Math.max(3, pts.length / 10);
    const left = new Set(mz.stars);
    let t0 = 0;
    let stepped = -1;
    const frame = (now) => {
        if (!mazeOpen || mz.run !== run) return;
        if (!t0) t0 = now;
        const t = Math.min(pts.length - 1, (now - t0) / 1000 * speed);
        const k = Math.min(pts.length - 2, Math.floor(t));
        const a = pts[k], b = pts[k + 1], f = t - k;
        const gx = a.x + (b.x - a.x) * f, gy = a.y + (b.y - a.y) * f;
        mzPlaceGirl(gx, gy, b.x === a.x ? undefined : b.x < a.x);
        mzLight(gx, gy);
        const near = Math.round(t);
        if (near !== stepped) {
            stepped = near;
            const cell = mz.line[near];
            if (left.delete(cell)) {
                mzEl.querySelector(`.mz-star[data-i="${cell}"]`).classList.add('got');
                playTone(988, 0.1, 0.08, 'triangle');
                setTimeout(() => playTone(1319, 0.14, 0.07, 'triangle'), 80);
            } else playTone(near % 2 ? 330 : 294, 0.04, 0.03, 'triangle');
        }
        if (t < pts.length - 1) mz.raf = requestAnimationFrame(frame);
        else mzWin(run);
    };
    mz.raf = requestAnimationFrame(frame);
}

function mzWin(run) {
    mz.phase = 'won';
    mzSave.n++;
    mzSave.streak++;
    mzStore();
    // Hop! On the back of the unicorn
    const g = mzPos(mz.m, mz.m.goal);
    mzPlaceGirl(g.x + 8, g.y - 30, false);
    mzEl.classList.remove('walk');
    mzEl.classList.add('won');
    mzRenderBar();
    playWin();
    const uni = document.getElementById('mzUni');
    [0, 500, 1000].forEach(ms => setTimeout(() => {
        if (mazeOpen && mz.run === run) ovCheer(mzEl, uni, ['💖', '🦄', '✨', '⭐', '🌈']);
    }, ms));
}

function mzSetSize(i) {
    mzSave.size = i;
    mzSave.streak = 0;
    mzStore();
    mzNew();
}

function openMaze() {
    mazeOpen = true;
    mzEl.classList.add('open');
    mzNew();
    playMusicBox();
}

function closeMaze() {
    mazeOpen = false;
    mz.run++;
    mz.finger = null;
    cancelAnimationFrame(mz.raf);
    mzStopHint();
    mzEl.classList.remove('open');
    mzStage.innerHTML = '';
    burst(state.x, 320, 30);
    playSparkleSound();
}

document.getElementById('mzSizes').innerHTML = MZ_SIZES.map((s, i) => `<button class="tool-btn" data-size="${i}" aria-label="Doolhof ${i + 1}">${s.icon}</button>`).join('');
document.getElementById('mzSizes').addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-size]');
    if (!b) return;
    playPop();
    mzSetSize(+b.dataset.size);
});
[['mzWipe', () => {
    if (mz.phase !== 'draw') return;
    mz.line = [mz.m.start];
    mz.cur = 0;
    mz.live = null;
    mzRender();
    playFreqSweep(700, 300, 0.2, 0.08);
}],
['mzHelp', () => { playFreqSweep(800, 1600, 0.2, 0.07); mzShowWay(5); }],
['mzNext', () => {
    playPop();
    if (mz.phase === 'won' && mzSave.streak >= MZ_PER_SIZE && mzSave.size < MZ_SIZES.length - 1) mzSetSize(mzSave.size + 1);
    else mzNew();
}],
['mzClose', closeMaze]].forEach(([id, fn]) => {
    document.getElementById(id).addEventListener('pointerdown', (e) => { e.stopPropagation(); fn(); });
});
mzEl.addEventListener('pointerdown', (e) => e.stopPropagation());
