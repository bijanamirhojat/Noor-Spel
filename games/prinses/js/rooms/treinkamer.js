/* 🛤️ Treinkamer: leg zelf het spoor en laat de trein erover rijden. Het rekenwerk (wat past op wat, waar rijdt de
   trein) staat in treinkamer-spoor.js.
   Leggen kan op drie manieren: een stukje uit de bak slepen, erop tikken (dan klikt het vast aan het losse eind, waar
   het stippelvakje knippert) of met je vinger over het gras tekenen. Stukjes draaien zichzelf zo dat ze passen; tikken
   draait ze verder, slepen verplaatst ze, van het bord af slepen = weg. Teken je tegen een bestaand spoor aan, dan
   komt daar een wissel. 🪄 maakt het spoor af.
   Rijden: is het spoor niet rond, dan rijdt de trein gewoon heen en weer, dus het gaat nooit mis. Bij een station
   stappen dieren in en bij het volgende station uit (💖). Bouwen mag ook terwijl hij rijdt, behalve onder de trein.
   Tik op een wissel = omzetten, tik op de trein = toeteren.
   Het spoor, het aantal wagons en de weggebrachte dieren staan in noor-prinses-trein. */
const TN_KEY = 'noor-prinses-trein';
const TN_TRAY = ['recht', 'bocht', 'wissel', 'kruis', 'station', 'brug', 'tunnel', 'overweg', 'verf', 'turbo'];
const TN_PAINT = ['#ef4444', '#3b82f6', '#f59e0b', '#22c55e', '#ec4899', '#8b5cf6', '#14b8a6'];
const TN_ANIMALS = ['🐰', '🐻', '🦊', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐶', '🐱', '🐹'];
const TN_SPEED = 165;
const TN_FAST = 330;
const tnSave = { n: 0, cars: 4, ps: [] };

// The first time there is a circle with two holes in it: she sees at once what to do
function tnFirst() {
    return tnSample({ loops: [[[2, 1], [7, 1], [7, 6], [2, 6]]], extra: { '4,1': 'station', '5,6': 'tunnel' } })
        .filter(p => !(p.x === 7 && p.y === 4) && !(p.x === 2 && p.y === 6));
}
(function tnLoad() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(TN_KEY)); } catch (e) {}
    if (!d || !Array.isArray(d.ps)) { tnSave.ps = tnFirst(); return; }
    tnSave.n = Math.max(0, parseInt(d.n, 10) || 0);
    tnSave.cars = Math.min(TN_MAX_CARS, Math.max(2, parseInt(d.cars, 10) || 4));
    d.ps.forEach(q => {
        if (!Array.isArray(q) || !Object.hasOwn(TN_KINDS, q[0]) || !q.slice(1).every(Number.isInteger)) return;
        const [k, x, y, r, s] = q;
        if (tnInside(x, y) && !tnFind(tnSave.ps, x, y) && r >= 0 && r < TN_KINDS[k].turns) tnSave.ps.push({ k, x, y, r, s: s === 1 ? 1 : 0 });
    });
})();
function tnStore() {
    try { localStorage.setItem(TN_KEY, JSON.stringify({ n: tnSave.n, cars: tnSave.cars, ps: tnSave.ps.map(p => [p.k, p.x, p.y, p.r, p.s || 0]) })); } catch (e) {}
}

/* ─────────── Tekeningen ───────────
   Every piece is drawn around (0, 0) as it lies when r = 0; tnPieceSVG turns it. */
const tnRail = (d) => `<path class="tn-rail" d="${d}"/><path class="tn-rail shine" d="${d}"/>`;
const TN_ART = {
    bed: '<rect x="-50" y="-24" width="100" height="48" fill="#dcc9a6"/>',
    sleepers: [-40, -20, 0, 20, 40].map(x => `<rect x="${x - 5}" y="-21" width="10" height="42" rx="3" fill="#8b5a2b"/>`).join(''),
    rails: tnRail('M-50 -13H50') + tnRail('M-50 13H50'),
    // A bend from the right (50, 0) to below (0, 50), around the corner (50, 50)
    bendBed: '<path d="M50 0A50 50 0 0 0 0 50" fill="none" stroke="#dcc9a6" stroke-width="48"/>',
    bendSleepers: [9, 27, 45, 63, 81].map(a => `<rect x="-71" y="-5" width="42" height="10" rx="3" fill="#8b5a2b" transform="translate(50 50) rotate(${a})"/>`).join(''),
    bendRails: tnRail('M50 -13A63 63 0 0 0 -13 50') + tnRail('M50 13A37 37 0 0 0 13 50')
};
const TN_STRAIGHT = TN_ART.bed + TN_ART.sleepers + TN_ART.rails;
const TN_ACROSS = `<g transform="rotate(90)">${TN_STRAIGHT}</g>`;
const tnBarrier = (y) => `<g transform="translate(-26 ${y})"><g class="tn-arm"><rect x="0" y="-4" width="50" height="8" rx="4" fill="#fff" stroke="#b91c1c" stroke-width="1.5"/><path d="M8 -4h9v8h-9zM26 -4h9v8h-9z" fill="#ef4444"/></g><circle r="6" fill="#475569"/><circle class="tn-lamp" r="4"/></g>`;

// Below the train
function tnBase(p) {
    switch (p.k) {
    case 'bocht': return TN_ART.bendBed + TN_ART.bendSleepers + TN_ART.bendRails;
    case 'wissel': {
        // The bend of a switch goes from the left to below: a mirrored bend
        const bend = (part) => `<g transform="scale(-1 1)">${part}</g>`;
        return TN_ART.bed + bend(TN_ART.bendBed) + TN_ART.sleepers + bend(TN_ART.bendSleepers) + TN_ART.rails + bend(TN_ART.bendRails)
            + (p.s ? '<path class="tn-way" d="M-40 0A44 44 0 0 1 0 34"/><path class="tn-way" d="M-11 25L0 37L11 25"/>' : '<path class="tn-way" d="M-40 0H34"/><path class="tn-way" d="M25 -11L37 0L25 11"/>');
    }
    case 'kruis': return TN_ACROSS + TN_STRAIGHT + '<rect x="-7" y="-7" width="14" height="14" rx="4" fill="#94a3b8"/>';
    case 'brug': return `${TN_ACROSS}<rect x="-50" y="-34" width="100" height="74" fill="#1e293b" opacity=".18"/>${tnDeck(-50, 100)}`;
    case 'station': return TN_STRAIGHT + '<rect x="-49" y="-49" width="98" height="24" rx="5" fill="#f5f5f4" stroke="#a8a29e" stroke-width="2"/><path d="M-46 -29H46" stroke="#facc15" stroke-width="4" stroke-dasharray="8 4"/>';
    case 'overweg': return `<rect x="-21" y="-50" width="42" height="100" rx="8" fill="#64748b"/><path d="M0 -48V48" stroke="#fff" stroke-width="4" stroke-dasharray="9 8"/>${TN_ART.sleepers.replace(/#8b5a2b/g, '#94a3b8')}${TN_ART.rails}`;
    case 'turbo': return `${TN_ART.bed}${TN_ART.sleepers}<rect x="-46" y="-9" width="92" height="18" rx="6" fill="#0ea5e9"/><path class="tn-zap" d="M-36 -6l8 6-8 6M-14 -6l8 6-8 6M8 -6l8 6-8 6M30 -6l8 6-8 6"/>${TN_ART.rails}`;
    default: return TN_STRAIGHT;
    }
}
function tnDeck(x, w) {
    const xs = [];
    for (let k = x + 6; k < x + w; k += 11) xs.push(`M${k} -25V25`);
    return `<rect x="${x}" y="-28" width="${w}" height="56" fill="#b45309"/><path d="${xs.join('')}" stroke="#92400e" stroke-width="3"/>
        ${tnRail(`M${x} -13h${w}`)}${tnRail(`M${x} 13h${w}`)}<path d="M${x} -29h${w}M${x} 29h${w}" stroke="#ef4444" stroke-width="7"/><path d="M${x} -31h${w}M${x} 27h${w}" stroke="#fecaca" stroke-width="2"/>`;
}
// Over the train
function tnCover(p) {
    switch (p.k) {
    case 'brug': return tnDeck(-24, 48);
    case 'tunnel': return `<rect x="-50" y="-43" width="100" height="86" rx="4" fill="#15803d"/><rect x="-50" y="-36" width="100" height="62" fill="#22c55e"/><rect x="-50" y="-26" width="100" height="30" fill="#4ade80"/>
        ${[-50, 38].map(x => `<rect x="${x}" y="-38" width="12" height="76" rx="3" fill="#a8a29e"/><path d="M${x} -24h12M${x} -8h12M${x} 8h12M${x} 24h12" stroke="#78716c" stroke-width="2.5"/>`).join('')}`;
    case 'verf': return `<g>${['#ef4444', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#a78bfa'].map((c, i) => `<rect x="${-18 + i * 6}" y="-40" width="6.5" height="80" fill="${c}"/>`).join('')}
        <rect x="-21" y="-46" width="42" height="14" rx="7" fill="#fff" stroke="#c4b5fd" stroke-width="3"/><rect x="-21" y="32" width="42" height="14" rx="7" fill="#fff" stroke="#c4b5fd" stroke-width="3"/></g>`;
    case 'overweg': return tnBarrier(-33) + tnBarrier(33);
    default: return '';
    }
}
const tnTurn = (r, x, y) => { for (let i = 0; i < r % 4; i++) [x, y] = [-y, x]; return [x, y]; };
const tnTree = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cy="15" rx="15" ry="5" fill="#14532d" opacity=".25"/><rect x="-3.5" y="2" width="7" height="14" rx="2" fill="#92400e"/><circle cy="-7" r="15" fill="#15803d"/><circle cx="-3" cy="-11" r="10" fill="#22c55e"/></g>`;

// Things that always stand upright, however the piece lies. over = above the train
function tnUpright(p, over) {
    const at = (x, y) => tnTurn(p.r, x, y);
    if (p.k === 'station' && !over) {
        const [hx, hy] = at(33, -37);
        return `<g transform="translate(${hx} ${hy})"><rect x="-12" y="-5" width="24" height="16" rx="2" fill="#fef3c7" stroke="#b45309" stroke-width="1.5"/><path d="M-16 -4L0 -17L16 -4z" fill="#dc2626"/><rect x="-4" y="1" width="8" height="10" rx="2" fill="#7c3aed"/></g>`
            + [0, 1].map(i => { const [x, y] = at(...TN_SPOTS[i]); return `<text class="tn-pax" data-spot="${i}" x="${x}" y="${y + 10}">${p.pax && p.pax[i] || ''}</text>`; }).join('');
    }
    if (p.k === 'overweg' && !over) return '<g class="tn-duck"><text y="9">🦆</text></g>';
    if (p.k === 'tunnel' && over) return (p.x + p.y) % 2 ? tnTree(-8, -8, 0.8) + tnTree(12, 6, 0.65) : `${tnTree(8, -10, 0.75)}<circle cx="-12" cy="8" r="4" fill="#fbcfe8"/><circle cx="-4" cy="14" r="3.5" fill="#fde047"/>`;
    if (p.k === 'turbo' && over) return [-1, 1].map(i => { const [x, y] = at(0, i * 36); return `<text x="${x}" y="${y + 9}" font-size="24" text-anchor="middle">⚡</text>`; }).join('');
    return '';
}
const TN_SPOTS = [[-33, -42], [0, -42]];
const tnSpin = (r) => `rotate(${r % 4 * 90})${r > 3 ? ' scale(1 -1)' : ''}`;
function tnPieceSVG(p, over) {
    return `<g transform="${tnSpin(p.r)}">${over ? tnCover(p) : tnBase(p)}</g>${tnUpright(p, over)}`;
}
const tnMid = (n) => (n + 0.5) * TN_C;

// Grass, trees and flowers; the same square always has the same thing, and track simply replaces it
function tnGrassSVG(ps) {
    const out = [];
    for (let y = 0; y < TN_H; y++) for (let x = 0; x < TN_W; x++) {
        if (tnFind(ps, x, y)) continue;
        const h = (x * 73 + y * 151 + x * y * 31) % 23;
        const flower = (fx, fy, c) => `<g transform="translate(${fx} ${fy})"><circle r="6" fill="${c}"/><circle r="2.5" fill="#f59e0b"/></g>`;
        const what = h < 5 ? tnTree(-14, -6, 1.15) + (h % 2 ? tnTree(20, 14, 0.85) : flower(24, 20, '#fff'))
            : h < 9 ? flower(-20, -12, '#f9a8d4') + flower(6, 16, '#fff') + flower(24, -16, '#fde047')
            : h === 9 || h === 10 ? '<ellipse rx="36" ry="25" fill="#7dd3fc" stroke="#e0f2fe" stroke-width="5"/><path d="M-18 -4q6 -6 12 0M4 8q6 -6 12 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'
            : h === 11 ? '<text font-size="42" text-anchor="middle" y="15">🐄</text>' : h === 12 ? '<text font-size="38" text-anchor="middle" y="13">🐑</text>'
            : h < 16 ? flower(14, 10, '#c4b5fd') + flower(-24, 18, '#fde047') : h < 19 ? tnTree(10, 0, 0.9) : '';
        if (what) out.push(`<g transform="translate(${tnMid(x)} ${tnMid(y)})">${what}</g>`);
    }
    return out.join('');
}

function tnCarSVG(i, color) {
    if (i) return `<rect x="24" y="-3" width="14" height="6" rx="3" fill="#334155"/><rect x="-26" y="-19" width="52" height="38" rx="9" fill="${color}" class="tn-paint"/><rect x="-26" y="-19" width="52" height="38" rx="9" fill="none" stroke="#1e293b" stroke-opacity=".3" stroke-width="3"/><rect x="-19" y="-13" width="38" height="26" rx="6" fill="#78350f" opacity=".75"/><rect x="-19" y="-13" width="38" height="8" rx="4" fill="#451a03" opacity=".5"/>`;
    return `<path d="M22 -16L34 -8V8L22 16z" fill="#475569"/><rect x="-28" y="-19" width="54" height="38" rx="10" fill="${color}" class="tn-paint"/><rect x="-28" y="-19" width="54" height="38" rx="10" fill="none" stroke="#1e293b" stroke-opacity=".3" stroke-width="3"/>
        <rect x="2" y="-12" width="24" height="24" rx="11" fill="#fff" opacity=".3"/><circle cx="16" r="8" fill="#334155"/><circle cx="16" r="4.5" fill="#0f172a"/><circle cx="28" cy="-10" r="3.5" fill="#fef08a"/><circle cx="28" cy="10" r="3.5" fill="#fef08a"/>`;
}

/* ─────────── De kamer ─────────── */
let tnTableNode = null;
defineRoom({
    key: 'treinkamer',
    name: 'Treinkamer',
    icon: '🛤️',
    say: 'De treinkamer! Leg zelf het spoor!',
    build(x) {
        place(el('<div class="tn-shelf"></div>'), x, 118);
        // A little train on the shelf, all along the wall
        addObj('<div class="tn-toy"><i class="w" style="--c:#22c55e"></i><i class="w" style="--c:#f59e0b"></i><i class="w" style="--c:#3b82f6"></i><i class="l"></i></div>', x + 60, 76, x + 200, (node) => {
            tnToot();
            node.classList.toggle('far');
        });
        // Her own track, on the table
        tnTableNode = addObj(`<div class="tn-table"><div class="top"><svg viewBox="0 0 ${TN_W * TN_C} ${TN_H * TN_C}"></svg></div><div class="leg l"></div><div class="leg r"></div>
            <div class="tap-hint" style="left:165px;top:-48px">👇</div></div>`, x + 220, 180, x + 600, openTrains);
        tnMini();
        addObj(`<div class="tn-sign"><div class="board">💖 <b id="tnRoomCount">${tnSave.n}</b></div><div class="post"></div></div>`, x + 70, 270, x + 130, (node) => {
            bounceEl(node, 'jump');
            [523, 659, 784].forEach((f, k) => setTimeout(() => playTone(f, 0.12, 0.07, 'triangle'), k * 90));
        });
        addObj('<div class="tn-signal"><div class="post"></div><div class="box"><i class="red"></i><i class="green"></i></div></div>', x + 640, 210, x + 660, (node) => {
            const go = node.classList.toggle('go');
            playTone(go ? 880 : 440, 0.18, 0.09, 'triangle');
        });
    }
});
function tnMini() {
    if (!tnTableNode) return;
    const at = (over) => tnSave.ps.map(p => `<g transform="translate(${tnMid(p.x)} ${tnMid(p.y)})">${tnPieceSVG(p, over)}</g>`).join('');
    const t = tnSave.ps.length && tnSeat(tnSave.ps, tnSave.ps.find(p => p.k === 'station') || tnSave.ps[0], tnSave.cars);
    const cars = t ? Array.from({ length: t.n }, (_, i) => { const c = tnCar(t, i); return `<g transform="translate(${c.x} ${c.y}) rotate(${c.a})">${tnCarSVG(i, TN_PAINT[i])}</g>`; }).join('') : '';
    tnTableNode.querySelector('svg').innerHTML = `${tnGrassSVG(tnSave.ps)}${at(false)}${cars}${at(true)}`;
}

/* ─────────── Overlay ─────────── */
const tnEl = document.getElementById('tnOv');
const tnStage = document.getElementById('tnStage');
let trainsOpen = false;
registerOverlay(() => trainsOpen, closeTrains);
/* t = the train (see treinkamer-spoor.js), cars = its carriages on screen, drag = piece or train under the finger,
   draw = squares the finger went over, last = the piece laid last (the next one goes there), undo = track before 🗑️ */
const tn = { t: null, cars: [], going: false, v: 0, wait: 0, boost: 0, raf: 0, last: 0, finger: null, drag: null, draw: null, from: null,
    newest: null, undo: null, wipe: false, round: false, chug: 0, puff: 0, beat: 0, fx: [], colors: [], pax: [], run: 0 };
const tnId = (id) => document.getElementById(id);
const tnNode = (html) => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = html; return g; };

function tnDrawBoard() {
    const w = TN_W * TN_C, h = TN_H * TN_C;
    tnStage.innerHTML = `<svg class="tn-svg" id="tnSvg" viewBox="-12 -12 ${w + 24} ${h + 24}">
        <rect x="-12" y="-12" width="${w + 24}" height="${h + 24}" rx="26" fill="#b45309"/><rect width="${w}" height="${h}" rx="16" fill="#86efac"/>
        <path d="${Array.from({ length: TN_W * TN_H }, (_, i) => (i % TN_W + Math.floor(i / TN_W)) % 2 ? '' : `M${i % TN_W * TN_C} ${Math.floor(i / TN_W) * TN_C}h100v100h-100z`).join('')}" fill="#bbf7d0" opacity=".55"/>
        <g id="tnGrass"></g><g id="tnBases"></g><g id="tnGhost"></g><g id="tnLow"></g><g id="tnCovers"></g><g id="tnHigh"></g><g id="tnFx"></g></svg>`;
    tnRender();
    tnPark();
}

function tnRender() {
    const ps = tnSave.ps;
    tnId('tnGrass').innerHTML = tnGrassSVG(ps);
    ps.forEach(p => { if (p.k === 'station' && !p.pax) p.pax = tnNewPax(); });
    [['tnBases', false], ['tnCovers', true]].forEach(([id, over]) => {
        tnId(id).innerHTML = ps.map((p, i) => {
            const svg = over && !tnCover(p) && !tnUpright(p, over) ? '' : tnPieceSVG(p, over);
            return svg && `<g transform="translate(${tnMid(p.x)} ${tnMid(p.y)})"><g class="tn-piece${p.fresh ? ' pop' : ''}" data-i="${i}">${svg}</g></g>`;
        }).join('');
    });
    ps.forEach((p, i) => {
        p.nodes = [...tnStage.querySelectorAll(`.tn-piece[data-i="${i}"]`)];
        p.fresh = false;
        if (p.k === 'overweg') tnGate(p, true);
    });
    tnGhosts();
}
function tnNewPax() { return shuffle(TN_ANIMALS.slice()).slice(0, 2); }

// The square where the next piece will click on
function tnNextSpot() {
    const ends = tnEnds(tnSave.ps).filter(e => e.free);
    return ends.filter(e => e.p === tn.newest).pop() || ends[ends.length - 1] || null;
}
function tnGhosts() {
    const g = tnId('tnGhost');
    if (!g) return;
    const d = tn.drag, e = tnNextSpot();
    const cell = (x, y, html) => `<g transform="translate(${tnMid(x)} ${tnMid(y)})">${html}</g>`;
    if (d && d.over) { g.innerHTML = cell(d.over.x, d.over.y, `<rect class="tn-over" x="-48" y="-48" width="96" height="96" rx="14"/><g opacity=".6">${tnPieceSVG({ ...d.over, pax: null })}</g>`); return; }
    if (d || tn.draw || !e) { g.innerHTML = ''; return; }
    // A hole between two ends shows which piece fits in it
    const sides = tnWaiting(tnSave.ps, e.x, e.y);
    const q = sides.length > 1 && tnFromSides(sides);
    g.innerHTML = cell(e.x, e.y, `<g class="tn-hole">${q ? `<g opacity=".38">${tnPieceSVG({ ...q, s: 0 })}</g>` : ''}<rect x="-44" y="-44" width="88" height="88" rx="16"/></g>`);
}

/* ─── De trein neerzetten en tekenen ─── */
function tnPark(p) {
    if (tn.going || !tnId('tnLow')) return;
    const ps = tnSave.ps, old = tn.t && tn.t.legs.length && tnPoint(tn.t, tn.t.s).leg.p;
    const at = p || (old && tnFind(ps, old.x, old.y)) || ps.find(q => q.k === 'station') || ps[0];
    tn.t = at ? tnSeat(ps, at, tnSave.cars) : null;
    tn.v = 0;
    tnMakeCars();
    // Closed the circle? Then a glitter runs all along it
    const round = !!at && tnRound(ps, at);
    if (round && !tn.round) tnCheerRound(at);
    tn.round = round;
    tnButtons();
}

function tnMakeCars() {
    [...tnId('tnLow').children, ...tnId('tnHigh').children].forEach(n => n.remove());
    tn.cars = Array.from({ length: tn.t ? tn.t.n : 0 }, (_, i) => {
        const c = tn.colors[i] = tn.colors[i] || TN_PAINT[i];
        const node = tnNode(`<g class="turn">${tnCarSVG(i, c)}</g>` + (i ? `<text class="tn-rider" y="11">${tn.pax[i] || ''}</text>`
            : `<circle cx="0" cy="-4" r="19" fill="#fff" stroke="#facc15" stroke-width="3" class="face"/><svg class="face" x="-19" y="-24" width="38" height="38" viewBox="20 3 60 60">${princessSVG('tnp').replace('<svg ', '<svg width="100" height="160" ')}</svg>`));
        node.setAttribute('class', 'tn-car');
        tnId('tnLow').appendChild(node);
        return { node, turn: node.firstElementChild, face: [...node.querySelectorAll('.face')], rider: node.querySelector('.tn-rider'), s: null };
    });
    applyLook();
    tnPlaceCars();
}

function tnPlaceCars() {
    tn.cars.forEach((c, i) => {
        const q = tnCar(tn.t, i);
        c.x = q.x; c.y = q.y; c.leg = q.leg;
        c.node.setAttribute('transform', `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})`);
        c.turn.setAttribute('transform', `rotate(${q.a.toFixed(1)})`);
        // Her face sits at the back of the engine, but stays upright
        if (!i) {
            const a = q.a * Math.PI / 180;
            c.face.forEach(n => n.setAttribute('transform', `translate(${(-11 * Math.cos(a)).toFixed(1)} ${(-11 * Math.sin(a)).toFixed(1)})`));
        }
        // On top of the bridge, or underneath
        const high = q.leg.p.k === 'brug' && tnRoutes(q.leg.p)[0].includes(q.leg.a);
        if (high !== !!c.high) { c.high = high; tnId(high ? 'tnHigh' : 'tnLow').appendChild(c.node); }
    });
}

/* ─── Rijden ─── */
function tnGo() {
    if (tn.going) { tnStop(); return; }
    if (!tn.t) { tnMagic(); return; }
    tn.going = true;
    Object.assign(tn, { v: 0, wait: 0.5, boost: 0, last: 0, chug: 0 });
    tnToot();
    tnButtons();
    cancelAnimationFrame(tn.raf);
    tn.raf = requestAnimationFrame(tnLoop);
}
function tnStop() {
    tn.going = false;
    cancelAnimationFrame(tn.raf);
    tn.fx.forEach(f => f.node.remove());
    tn.fx = [];
    tn.run++;
    if (tn.t) tn.t.dir = 1;
    // Someone halfway a hop? Then they are simply there
    tn.cars.forEach((c, i) => { if (i) c.rider.textContent = tn.pax[i] || ''; });
    tnSave.ps.forEach(p => { if (p.pax) tnShowPax(p); });
    tnSave.ps.forEach(p => { if (p.k === 'overweg') { p.shut = false; tnGate(p); } });
    tnStore();
    tnButtons();
}

function tnLoop(now) {
    if (!trainsOpen || !tn.going) return;
    const dt = Math.min(0.05, (now - (tn.last || now)) / 1000);
    tn.last = now;
    if (tn.wait > 0) tn.wait -= dt; else tnMove(dt);
    tnPlaceCars();
    tnSave.ps.forEach(p => { if (p.k === 'overweg') tnWatch(p); });
    tnFlights(dt);
    tn.raf = requestAnimationFrame(tnLoop);
}

const tnRoom = (t) => t.dir > 0 ? tnFinish(t) - tnNose(t) : tnTail(t) - tnBegin(t);
function tnMove(dt) {
    const { t } = tn, ps = tnSave.ps;
    tn.boost = Math.max(0, tn.boost - dt);
    let v = Math.min(tn.boost ? TN_FAST : TN_SPEED, tn.v + 260 * dt);
    if (!tn.boost && tn.v > TN_SPEED) v = Math.max(TN_SPEED, tn.v - 200 * dt);
    const brake = (d) => { v = Math.min(v, Math.sqrt(900 * Math.max(0, d)) + 14); };
    // The middle of the train stops at the platform
    const mid = t.s - (t.n - 1) * TN_GAP / 2;
    const halt = t.n > 1 && t.legs.filter(l => l.p.k === 'station' && !l.served).map(l => ({ l, d: (l.s0 + l.len / 2 - mid) * t.dir }))
        .filter(h => h.d > -4).sort((a, b) => a.d - b.d)[0];
    if (halt) brake(halt.d);
    if (tnRoom(t) < 90 && !tnAhead(ps, t, t.dir)) brake(tnRoom(t));
    let d = v * dt;
    if (halt && d >= halt.d - 1) { t.s += halt.d * t.dir; tn.v = 0; tnHalt(halt.l); return; }
    while (tnRoom(t) < d && tnGrow(ps, t, t.dir)) if (ps.some(p => p.k === 'wissel')) tnWays();
    const end = tnRoom(t) <= d;
    d = Math.max(0, Math.min(d, tnRoom(t)));
    const s0 = t.s;
    t.s += d * t.dir;
    tn.v = v;
    tnPassing(s0);
    if (end) {
        // No more track: a station here still counts, and then back the other way
        const st = t.n > 1 && t.legs.find(l => l.p.k === 'station' && !l.served);
        tn.v = 0;
        t.dir *= -1;
        if (st) tnHalt(st); else { tn.wait = 0.7; tnToot(); }
        return;
    }
    tnTrim(t);
    tn.chug -= d;
    if (tn.chug <= 0) {
        tn.chug = 34;
        tn.beat++;
        playFreqSweep(tn.beat % 2 ? 330 : 270, 150, 0.06, 0.05);
        if (tn.beat % 2) tnPuff();
    }
}

// Every carriage that passes the middle of a piece
function tnPassing(before) {
    const { t } = tn;
    tn.cars.forEach((c, i) => {
        const a = before - i * TN_GAP, b = t.s - i * TN_GAP;
        t.legs.forEach(l => {
            const m = l.s0 + l.len / 2;
            if ((a < m) === (b < m)) return;
            const k = l.p.k;
            if (k === 'verf') {
                const now = TN_PAINT.indexOf(tn.colors[i]);
                tn.colors[i] = TN_PAINT[(now + 1) % TN_PAINT.length];
                c.node.querySelector('.tn-paint').setAttribute('fill', tn.colors[i]);
                tnButtons();
                playTone([523, 587, 659, 784, 880][i % 5], 0.18, 0.09, 'sine');
                tnSpark(c.x, c.y, tn.colors[i]);
            } else if (i) return;
            else if (k === 'turbo') { tn.boost = 2.6; playFreqSweep(300, 1300, 0.45, 0.1); tnSpark(c.x, c.y, '#facc15'); tnSpark(c.x, c.y, '#38bdf8'); }
            else if (k === 'tunnel') [392, 330].forEach((f, n) => [0, 260].forEach((ms, e) => setTimeout(() => tn.going && playTone(f, 0.22, e ? 0.03 : 0.07, 'triangle'), n * 130 + ms)));
            else if (k === 'brug' || k === 'kruis') [0, 70].forEach(ms => setTimeout(() => playTone(210, 0.05, 0.07, 'square'), ms));
        });
    });
}

/* ─── Het station: uitstappen en instappen ─── */
function tnHalt(leg) {
    leg.served = true;
    const p = leg.p, run = tn.run;
    const spot = (i) => { const [x, y] = tnTurn(p.r, ...TN_SPOTS[i]); return { x: tnMid(p.x) + x, y: tnMid(p.y) + y }; };
    let ms = 200, home = 0;
    tn.cars.forEach((c, i) => {
        const a = tn.pax[i];
        if (!i || !a) return;
        tn.pax[i] = null;
        setTimeout(() => {
            if (tn.run !== run) return;
            c.rider.textContent = '';
            tnFly(a, c, spot(1), () => tnHeart(spot(1)));
        }, ms);
        ms += 420;
        home++;
    });
    if (home) { tnSave.n += home; tnStore(); tnCount(); ms += 500; }
    tn.cars.forEach((c, i) => {
        if (!i || tn.pax[i] || !p.pax) return;
        const k = p.pax.findIndex(Boolean);
        if (k < 0) return;
        const a = p.pax[k];
        p.pax[k] = null;
        tn.pax[i] = a;
        setTimeout(() => {
            if (tn.run !== run) return;
            tnShowPax(p);
            tnFly(a, spot(k), c, () => { if (c.rider.isConnected) c.rider.textContent = a; playTone(660 + k * 120, 0.1, 0.08, 'triangle'); });
        }, ms);
        ms += 480;
    });
    tn.wait = (ms + 700) / 1000;
    setTimeout(() => { if (tn.run === run && tn.going) tnToot(); }, ms + 300);
    // New ones come to the platform once the train is gone
    setTimeout(() => {
        if (!tnSave.ps.includes(p)) return;
        const fresh = tnNewPax();
        p.pax = p.pax.map((a, i) => a || fresh[i]);
        if (trainsOpen) tnShowPax(p);
    }, ms + 4000);
}
function tnShowPax(p) {
    (p.nodes || []).forEach(n => n.querySelectorAll('.tn-pax').forEach(q => { q.textContent = p.pax[q.dataset.spot] || ''; }));
}
function tnCount() {
    tnId('tnCount').textContent = `💖 ${tnSave.n}`;
    tnId('tnRoomCount').textContent = tnSave.n;
}
// Hop with an arc from a to b (points or carriages)
function tnFly(emoji, a, b, done) {
    const node = tnNode(`<text class="tn-pax" y="10">${emoji}</text>`);
    tnId('tnFx').appendChild(node);
    tn.fx.push({ node, x: a.x, y: a.y, b, k: 0, done });
    playFreqSweep(420, 760, 0.14, 0.06);
}
function tnFlights(dt) {
    tn.fx = tn.fx.filter(f => {
        f.k = Math.min(1, f.k + dt / 0.65);
        f.node.setAttribute('transform', `translate(${f.x + (f.b.x - f.x) * f.k} ${f.y + (f.b.y - f.y) * f.k - Math.sin(f.k * Math.PI) * 55}) scale(${1 + Math.sin(f.k * Math.PI) * 0.6})`);
        if (f.k < 1) return true;
        f.node.remove();
        f.done();
        return false;
    });
}
// Something small that shows itself and disappears (the CSS animation does the work)
function tnPop(html, x, y, ms) {
    const fx = tnId('tnFx');
    if (!fx) return;
    const node = tnNode(html);
    node.setAttribute('transform', `translate(${x} ${y})`);
    fx.appendChild(node);
    setTimeout(() => node.remove(), ms);
}
function tnHeart(p) {
    tnPop('<text class="tn-heart">💖</text>', p.x, p.y, 1000);
    [784, 1047].forEach((f, k) => setTimeout(() => playTone(f, 0.12, 0.08, 'triangle'), k * 80));
}
function tnSpark(x, y, color) {
    tnPop([0, 60, 120, 180, 240, 300].map(a => `<g transform="rotate(${a})"><circle class="tn-spark" r="6" fill="${color}"/></g>`).join(''), x, y, 700);
}
function tnPuff() {
    const c = tn.cars[0];
    if (!c || c.leg.p.k === 'tunnel') return;
    const a = tnCar(tn.t, 0).a * Math.PI / 180;
    tnPop('<circle class="tn-puff" r="9"/>', c.x + 16 * Math.cos(a), c.y + 16 * Math.sin(a), 1200);
}
function tnToot() { [[620, 0], [780, 0], [620, 260], [780, 260]].forEach(([f, ms]) => setTimeout(() => playTone(f, 0.2, 0.07, 'square'), ms)); }

/* ─── Overweg en wissels ─── */
function tnWatch(p) {
    const x = tnMid(p.x), y = tnMid(p.y);
    const shut = tn.cars.some(c => Math.hypot(c.x - x, c.y - y) < 185);
    if (shut) {
        const beat = Math.floor(performance.now() / 380);
        if (beat !== p.ding) { p.ding = beat; playTone(beat % 2 ? 1175 : 988, 0.09, 0.045, 'triangle'); }
    }
    if (shut === !!p.shut) return;
    p.shut = shut;
    // The train is gone: the duck walks to the other side
    if (!shut) p.duck = !p.duck;
    tnGate(p);
}
function tnGate(p, still) {
    (p.nodes || []).forEach(n => {
        n.classList.toggle('shut', !!p.shut);
        const duck = n.querySelector('.tn-duck');
        if (!duck) return;
        const [x, y] = tnTurn(p.r, 0, p.duck ? 36 : -36);
        if (still) duck.style.transition = 'none';
        duck.style.transform = `translate(${x}px, ${y}px)`;
        if (still) { void duck.getBoundingClientRect(); duck.style.transition = ''; }
    });
}
// Draw the arrows on the switches again (a train coming from the side pushes them over)
function tnWays() {
    tnSave.ps.forEach(p => { if (p.k === 'wissel' && p.nodes && p.nodes[0] && p.drawn !== p.s) { p.drawn = p.s; p.nodes[0].innerHTML = tnPieceSVG(p); } });
}

/* ─── Bouwen ─── */
const tnUnderTrain = (x, y) => tn.going && tn.t.legs.some(l => l.p.x === x && l.p.y === y);
function tnBusy() { if (!tn.going) return; tnToot(); }

// Put a piece on the board (over whatever is there)
function tnPut(q) {
    const p = { s: 0, ...q, fresh: true };
    tnSave.ps = tnSave.ps.filter(o => o.x !== p.x || o.y !== p.y).concat(p);
    tn.newest = p;
    tn.undo = null;
    return p;
}
function tnTake(p) { tnSave.ps = tnSave.ps.filter(o => o !== p); }
function tnChanged(sound) {
    tnRender();
    if (tn.going) {
        const round = tnRound(tnSave.ps, tn.t.legs[0].p);
        if (round && !tn.round) tnCheerRound(tn.t.legs[0].p);
        tn.round = round;
        tnButtons();
    } else tnPark();
    tnStore();
    if (sound === 'click') { playTone(1500, 0.03, 0.1, 'square'); setTimeout(() => playTone(900, 0.05, 0.09, 'triangle'), 35); }
    if (sound === 'away') playFreqSweep(700, 250, 0.18, 0.08);
}

// Tapped in the box: click it onto the loose end
function tnAdd(k, btn) {
    const ps = tnSave.ps;
    // Rather a hole it fits in exactly than just any loose end
    const e = tnEnds(ps).find(q => {
        if (!q.free || tnWaiting(ps, q.x, q.y).length < 2) return false;
        const p = { k, x: q.x, y: q.y, r: tnFit(ps, k, q.x, q.y) };
        return tnJoined(ps, p) === tnWaiting(ps, q.x, q.y).length && tnSides(p).length === tnJoined(ps, p);
    }) || tnNextSpot();
    if (e) {
        tnPut({ k, x: e.x, y: e.y, r: tnFit(ps, k, e.x, e.y, 0, tnWish(ps, e)) });
        tnChanged('click');
        return;
    }
    // Everything is joined: something special takes the place of a straight piece
    const plain = ps.filter(p => p.k === 'recht' && !tnUnderTrain(p.x, p.y));
    if (k !== 'recht' && k !== 'bocht' && plain.length) {
        const p = randomPick(plain);
        tnPut({ k, x: p.x, y: p.y, r: tnFit(ps, k, p.x, p.y) });
        tnChanged('click');
        return;
    }
    // Otherwise on the free square closest to the middle
    const free = [];
    for (let y = 0; y < TN_H; y++) for (let x = 0; x < TN_W; x++) if (!tnFind(ps, x, y)) free.push({ x, y, d: Math.hypot(x - 4.4, y - 3) });
    if (!free.length) { bounceEl(btn, 'nope'); playTone(170, 0.1, 0.07, 'triangle'); return; }
    const f = free.sort((a, b) => a.d - b.d)[0];
    tnPut({ k, x: f.x, y: f.y, r: tnFit(ps, k, f.x, f.y) });
    tnChanged('click');
}

// Tap on a piece: turn it to the next way that fits at least as well. A switch that is all joined up goes over
function tnTap(p) {
    const all = tnSides(p).length, now = tnJoined(tnSave.ps, p);
    if (p.k === 'wissel' && (tn.going || now === all)) {
        if (tnUnderTrain(p.x, p.y)) { tnBusy(); return; }
        p.s = p.s ? 0 : 1;
        p.drawn = p.s;
        playTone(520, 0.05, 0.1, 'square');
        setTimeout(() => playTone(780, 0.07, 0.09, 'triangle'), 60);
        tnChanged();
        return;
    }
    if (tnUnderTrain(p.x, p.y)) { tnBusy(); return; }
    const turns = TN_KINDS[p.k].turns;
    for (let i = 1; i < turns; i++) {
        const q = { ...p, r: (p.r + i) % turns };
        if (tnJoined(tnSave.ps.map(o => o === p ? q : o), q) < now) continue;
        tnPut(q);
        tnChanged();
        playFreqSweep(500, 850, 0.1, 0.07);
        return;
    }
    // It lies just right
    p.nodes.forEach(n => bounceEl(n, 'pulse'));
    playTone(660, 0.08, 0.07, 'triangle');
}

function tnCheerRound(p) {
    const run = tn.run;
    let q = p, out = tnRoutes(p)[p.k === 'wissel' ? p.s || 0 : 0][1];
    for (let i = 0; i < 40 && q; i++) {
        const { x, y } = q;
        setTimeout(() => { if (trainsOpen && tn.run === run) tnSpark(tnMid(x), tnMid(y), TN_PAINT[i % TN_PAINT.length]); }, i * 45);
        const n = tnNext(tnSave.ps, q, out);
        if (!n || n === p) break;
        out = tnOut(n, tnOpp(out));
        q = n;
    }
    [523, 659, 784, 1047].forEach((f, k) => setTimeout(() => playTone(f, 0.16, 0.09, 'triangle'), 80 + k * 110));
}

// 🪄 Finish the track, piece by piece
function tnMagic() {
    // An end against the edge or against something else can't go on: take plain pieces away until it can
    for (let i = 0; i < 12 && !tnMend(tnSave.ps); i++) {
        const stuck = tnEnds(tnSave.ps).find(e => !e.free && tnPlain(e.p) && !tnUnderTrain(e.p.x, e.p.y));
        if (!stuck) break;
        tnTake(stuck.p);
    }
    let list = tnMend(tnSave.ps);
    if (!tnSave.ps.length) list = tnSample(randomPick(TN_SAMPLES));
    if (!list) {
        // Nothing to finish: a surprise somewhere in the track
        const plain = tnSave.ps.filter(p => p.k === 'recht' && tnJoined(tnSave.ps, p) === 2 && !tnUnderTrain(p.x, p.y));
        const least = TN_SPECIAL.slice().sort((a, b) => tnSave.ps.filter(p => p.k === a).length - tnSave.ps.filter(p => p.k === b).length);
        if (plain.length) { const p = randomPick(plain); list = [{ ...p, k: least[0] }]; }
    }
    if (!list) { bounceEl(tnId('tnMagic'), 'nope'); playTone(170, 0.1, 0.07, 'triangle'); return; }
    playFreqSweep(800, 1700, 0.3, 0.07);
    list = list.filter(q => !tnUnderTrain(q.x, q.y));
    list.forEach(q => { const p = tnPut(q); p.nodes = null; });
    tnChanged();
    // They are there at once, but show themselves one after the other
    list.forEach((q, i) => {
        const p = tnFind(tnSave.ps, q.x, q.y);
        (p.nodes || []).forEach(n => { n.style.animationDelay = i * 45 + 'ms'; });
        setTimeout(() => { if (trainsOpen) tnSpark(tnMid(q.x), tnMid(q.y), '#facc15'); }, i * 45);
    });
}

/* ─── Vinger ─── */
function tnXY(e, dy = 0) {
    const r = tnId('tnSvg').getBoundingClientRect(), w = TN_W * TN_C + 24, h = TN_H * TN_C + 24;
    const k = Math.min(r.width / w, r.height / h);
    return { x: (e.clientX - r.left - (r.width - w * k) / 2) / k - 12, y: (e.clientY + dy - r.top - (r.height - h * k) / 2) / k - 12, k };
}
const tnSquare = (p) => ({ x: Math.floor(p.x / TN_C), y: Math.floor(p.y / TN_C) });

tnId('tnTray').innerHTML = TN_TRAY.map(k => `<button class="tn-tile" data-k="${k}" aria-label="${TN_KINDS[k].name}"><svg viewBox="-52 -52 104 104"><rect x="-50" y="-50" width="100" height="100" rx="12" fill="#bbf7d0"/>${[false, true].map(over => tnPieceSVG({ k, x: 0, y: 0, r: 0, s: k === 'wissel' ? 1 : 0, pax: ['🐰', '🐻'] }, over)).join('')}</svg></button>`).join('');
tnId('tnTray').addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-k]');
    if (!b || tn.finger !== null) return;
    tn.finger = e.pointerId;
    tn.from = { x: e.clientX, y: e.clientY };
    tn.drag = { k: b.dataset.k, r: 0, btn: b, node: null };
    tnWipe(false);
});

tnStage.addEventListener('pointerdown', (e) => {
    if (tn.finger !== null) return;
    const p = tnXY(e), c = tnSquare(p);
    if (!tnInside(c.x, c.y)) return;
    tn.finger = e.pointerId;
    tn.from = { x: e.clientX, y: e.clientY };
    if (tn.wipe) { tnWipeAt(c); return; }
    const piece = tnFind(tnSave.ps, c.x, c.y);
    const car = tn.cars.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 27);
    if (piece) tn.drag = { k: piece.k, r: piece.r, s: piece.s, piece, car, node: null };
    else tnDrawStart(c);
});

window.addEventListener('pointermove', (e) => {
    if (!trainsOpen || tn.finger !== e.pointerId) return;
    if (tn.wipe) { tnWipeAt(tnSquare(tnXY(e))); return; }
    if (tn.draw) { tnDrawTo(tnXY(e)); return; }
    const d = tn.drag;
    if (!d) return;
    if (!d.node) {
        if (Math.hypot(e.clientX - tn.from.x, e.clientY - tn.from.y) < 12) return;
        if (d.piece && (d.car ? tn.going : tnUnderTrain(d.piece.x, d.piece.y))) { tnBusy(); tn.drag = null; return; }
        tnLift(d, tnXY(e).k);
    }
    // A little above the finger, so she can see it
    d.node.style.left = e.clientX + 'px';
    d.node.style.top = e.clientY - 34 + 'px';
    const c = tnSquare(tnXY(e, -34));
    const id = c.x + ',' + c.y;
    if (id === d.id) return;
    d.id = id;
    const ok = tnInside(c.x, c.y) && !tnUnderTrain(c.x, c.y);
    if (d.car) { d.to = ok && tnFind(tnSave.ps, c.x, c.y) || null; return; }
    d.over = ok ? { k: d.k, s: d.s || 0, ...c, r: tnFit(tnSave.ps, d.k, c.x, c.y, d.r) } : null;
    tnGhosts();
});

// Picked up: the piece (or the whole train) hangs on the finger
function tnLift(d, k) {
    d.node = el(`<div class="tn-held"><svg viewBox="-52 -52 104 104">${d.car ? `<g transform="scale(1.4)">${tnCarSVG(0, tn.colors[0])}</g>` : [false, true].map(over => tnPieceSVG({ ...d, x: 0, y: 0, pax: d.piece && d.piece.pax }, over)).join('')}</svg></div>`);
    d.node.style.width = d.node.style.height = 104 * k + 'px';
    // On the body: inside the game "fixed" would count from the edge of the game
    document.body.appendChild(d.node);
    playPop();
    if (d.car) { tnEl.classList.add('carry'); return; }
    if (d.piece) { tnTake(d.piece); tnRender(); }
}

function tnUp(e) {
    if (tn.finger !== e.pointerId) return;
    tn.finger = null;
    const d = tn.drag, lost = e.type === 'pointercancel';
    tn.drag = null;
    if (d && d.node) d.node.remove();
    tnEl.classList.remove('carry');
    if (!trainsOpen) return;
    if (tn.draw) { tnDrawEnd(); return; }
    if (!d) return;
    if (!d.node) {
        if (lost) return;
        if (d.btn) tnAdd(d.k, d.btn);
        else if (d.car) { tnToot(); if (!tn.going) tnTap(d.piece); }
        else tnTap(d.piece);
        return;
    }
    if (d.car) { if (d.to) { tnPark(d.to); playPop(); } return; }
    // iOS took the finger away: put it back where it was
    const at = lost ? d.piece : d.over;
    if (at) { const p = tnPut(at); if (d.piece && d.piece.pax) p.pax = d.piece.pax; }
    if (at || d.piece) tnChanged(at ? 'click' : 'away'); else tnGhosts();
}
window.addEventListener('pointerup', tnUp);
window.addEventListener('pointercancel', tnUp);

/* Drawing over the grass. Every step keeps the track as it was, so going back takes the last bit away again.
   sides = where the track in this square already goes (the last one is only a guess until the finger moves on) */
function tnDrawStart(c) {
    const sides = tnWaiting(tnSave.ps, c.x, c.y).slice(0, 2);
    tn.draw = [{ ...c, sides, ps: null }];
    tnDrawLay(tn.draw[0]);
}
function tnDrawLay(n) {
    const guess = n.sides.length > 1 ? n.sides : n.sides.length ? [n.sides[0], tnOpp(n.sides[0])] : [3, 1];
    const old = tnFind(tnSave.ps, n.x, n.y);
    if (!old || !guess.every(side => tnSides(old).includes(side)) || tnSides(old).length !== guess.length) tnPut({ x: n.x, y: n.y, ...tnFromSides(guess) });
    n.ps = tnSave.ps;
    tnRender();
    playTone(1300 + tn.draw.length % 5 * 90, 0.03, 0.08, 'square');
}
// Where the track in this square goes when another track arrives at this side. A loose end bends along; if there is
// none it becomes a switch (or a crossing)
function tnArrive(q, side) {
    const sides = tnSides(q);
    if (sides.includes(side)) return sides;
    const fixed = sides.filter(s => tnNext(tnSave.ps, q, s));
    return (tnPlain(q) && fixed.length === 1 ? fixed : sides).concat(side);
}
// Finger up: do the two ends of the line look straight at another track? Then they join it
function tnDrawEnd() {
    const line = tn.draw;
    tn.draw = null;
    [line[0], line[line.length - 1]].forEach(n => {
        const p = tnFind(tnSave.ps, n.x, n.y);
        if (p && tnPlain(p)) tnSides(p).forEach(side => {
            const q = tnFind(tnSave.ps, n.x + TN_DX[side], n.y + TN_DY[side]);
            if (!q || !tnPlain(q) || tnNext(tnSave.ps, p, side) || tnUnderTrain(q.x, q.y)) return;
            tnPut({ x: q.x, y: q.y, ...tnFromSides(tnArrive(q, tnOpp(side))) });
        });
    });
    tnChanged('click');
}
function tnDrawTo(p) {
    for (let i = 0; i < 20 && tn.draw; i++) {
        const n = tn.draw[tn.draw.length - 1];
        const dx = p.x - tnMid(n.x), dy = p.y - tnMid(n.y);
        // Well into the next square before it counts
        const flat = Math.abs(dx) > Math.abs(dy);
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 64) return;
        if (!tnDrawStep(n, flat ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0))) return;
    }
}
function tnDrawStep(n, side) {
    const x = n.x + TN_DX[side], y = n.y + TN_DY[side], before = tn.draw[tn.draw.length - 2];
    if (before && before.x === x && before.y === y) {
        tn.draw.pop();
        Object.assign(before, before.was);
        tnSave.ps = before.ps;
        tn.newest = tnFind(tnSave.ps, x, y);
        tnRender();
        playTone(700, 0.04, 0.06, 'triangle');
        return true;
    }
    if (!tnInside(x, y) || tnUnderTrain(x, y) || tnUnderTrain(n.x, n.y)) return false;
    const here = tnFind(tnSave.ps, n.x, n.y), q = tnFind(tnSave.ps, x, y);
    const add = (list, s) => list.includes(s) ? list : list.concat(s);
    const mine = add(n.sides.length ? n.sides : [tnOpp(side)], side);
    // Bridges and stations stay what they are: only through where they already go
    if (here && !tnPlain(here) && !tnSides(here).includes(side) && here.k !== 'wissel') return false;
    if (q && !tnPlain(q) && !tnSides(q).includes(tnOpp(side))) return false;
    n.was = { sides: n.sides, ps: n.ps };
    n.sides = mine;
    if (mine.length > 1) tnDrawLay(n);
    const wait = tnWaiting(tnSave.ps, x, y);
    const next = { x, y, sides: q ? tnArrive(q, tnOpp(side)) : [tnOpp(side), ...wait.filter(s => s !== tnOpp(side))].slice(0, 2), ps: null };
    tn.draw.push(next);
    tnDrawLay(next);
    return true;
}

function tnWipeAt(c) {
    const p = tnFind(tnSave.ps, c.x, c.y);
    if (!p) return;
    if (tnUnderTrain(c.x, c.y)) return;
    tnTake(p);
    tn.undo = null;
    tnPop('<text class="tn-heart">💨</text>', tnMid(c.x), tnMid(c.y), 1000);
    tnChanged('away');
}
function tnWipe(on) { tn.wipe = on; tnButtons(); }

/* ─── Knoppen ─── */
function tnButtons() {
    tnId('tnPlay').innerHTML = `<svg viewBox="-20 -20 40 40"><path d="${tn.going ? 'M-11 -11H11V11H-11z' : 'M-9 -13L14 0L-9 13z'}"/></svg>`;
    tnId('tnPlay').setAttribute('aria-label', tn.going ? 'Stoppen' : 'Rijden');
    tnEl.classList.toggle('going', tn.going);
    tnEl.classList.toggle('ready', tn.round && !tn.going);
    tnId('tnWipe').classList.toggle('sel', tn.wipe);
    tnId('tnClear').textContent = tn.undo ? '↩️' : '🗑️';
    tnId('tnClear').setAttribute('aria-label', tn.undo ? 'Terug' : 'Alles weg');
    tnId('tnCars').innerHTML = '🚂' + Array.from({ length: tnSave.cars - 1 }, (_, i) => `<i style="background:${tn.colors[i + 1] || TN_PAINT[i + 1]}"></i>`).join('');
}

function openTrains() {
    trainsOpen = true;
    tnEl.classList.add('open');
    tnCount();
    tnDrawBoard();
    playMusicBox();
}
function closeTrains() {
    if (tn.draw) tn.draw = null;
    if (tn.drag && tn.drag.node) {
        tn.drag.node.remove();
        if (tn.drag.piece && !tn.drag.car) tnPut(tn.drag.piece);
    }
    Object.assign(tn, { drag: null, finger: null, undo: null, wipe: false });
    tnStop();
    trainsOpen = false;
    tnEl.classList.remove('open', 'carry');
    tnStage.innerHTML = '';
    tnMini();
    burst(state.x, 320, 30);
    playSparkleSound();
}

[['tnPlay', () => { tnWipe(false); tnGo(); }],
['tnMagic', () => { tnWipe(false); tnMagic(); }],
['tnWipe', () => { playPop(); tnWipe(!tn.wipe); }],
['tnClear', () => {
    // Cleared by accident? The same button brings everything back
    if (tn.going) tnStop();
    tnWipe(false);
    const back = tn.undo;
    tn.undo = back ? null : tnSave.ps.length ? tnSave.ps : null;
    tnSave.ps = back || [];
    tn.newest = null;
    tnChanged('away');
}],
['tnCars', () => {
    if (tn.going) tnStop();
    tnSave.cars = tnSave.cars >= TN_MAX_CARS ? 2 : tnSave.cars + 1;
    tn.pax.length = Math.min(tn.pax.length, tnSave.cars);
    tnPark();
    tnStore();
    playTone(440 + tnSave.cars * 80, 0.1, 0.09, 'triangle');
}],
['tnClose', closeTrains]].forEach(([id, fn]) => {
    tnId(id).addEventListener('pointerdown', (e) => { e.stopPropagation(); if (tn.finger === null) fn(); });
});
tnEl.addEventListener('pointerdown', (e) => e.stopPropagation());
