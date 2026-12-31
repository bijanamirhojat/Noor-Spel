/* 🛤️ Treinkamer: trek met je vinger een lijn over het gras en het spoor klikt er stukje voor stukje onder. Laat je
   los, dan maakt het spoor zichzelf rond en rijdt de trein weg. Gemaakt voor een vierjarige: er is maar één ding om te
   doen, elke krabbel wordt een goed spoor en niets kan kapot. Een nieuwe lijn is een nieuw spoor; over jezelf heen
   tekenen wordt een brug. Het rekenwerk staat in treinkamer-spoor.js.
   Uit de bak zet je leuke dingen op het spoor (slepen, of tikken: dan springt het er zelf op): een station waar dieren
   in- en uitstappen (💖), een tunnel, een overweg, een regenboogpoort en turbo. Ze blijven bij een nieuw spoor bestaan.
   Van het spoor af slepen = weg. Tik op de trein = toeteren.
   Spoor, dingen, wagons en weggebrachte dieren staan in noor-prinses-trein. */
const TN_KEY = 'noor-prinses-trein';
const TN_PAINT = ['#ef4444', '#3b82f6', '#f59e0b', '#22c55e', '#ec4899', '#8b5cf6', '#14b8a6'];
const TN_ANIMALS = ['🐰', '🐻', '🦊', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐶', '🐱', '🐹'];
const TN_SPEED = 135;
const TN_FAST = 270;
const TN_MAX_THINGS = 8;
// line = the circle, square by square; things = [kind, number of the square in the line]
const tnSave = { n: 0, cars: 4, drawn: false, line: [], things: [] };

(function tnLoad() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(TN_KEY)); } catch (e) {}
    d = d || {};
    tnSave.n = Math.max(0, parseInt(d.n, 10) || 0);
    tnSave.cars = Math.min(TN_MAX_CARS, Math.max(2, parseInt(d.cars, 10) || 4));
    tnSave.drawn = d.drawn === true;
    const line = Array.isArray(d.line) && d.line.every(c => Array.isArray(c) && c.every(Number.isInteger) && tnInside(c[0], c[1])) ? d.line.map(([x, y]) => ({ x, y })) : [];
    const round = line.length > 3 && line.every((c, i) => tnDir(c, line[(i + 1) % line.length]) !== undefined);
    const ps = round ? tnTrack(line, true) : [];
    // Whatever is wrong with it (or from an older version): start with a circle that is ready to go
    if (round && ps.every(p => tnSides(p).every(side => tnNext(ps, p, side)))) {
        tnSave.line = line;
        tnSave.things = (Array.isArray(d.things) ? d.things : []).filter(q => Array.isArray(q) && TN_THINGS.includes(q[0]) && Number.isInteger(q[1])).slice(0, TN_MAX_THINGS);
    } else {
        tnSave.line = tnClose([[1, 1], [2, 1], [3, 1], [4, 1], [4, 2], [4, 3]].map(([x, y]) => ({ x, y })));
        tnSave.things = [['station', 1], ['tunnel', 7]];
    }
})();
function tnStore() {
    try { localStorage.setItem(TN_KEY, JSON.stringify({ n: tnSave.n, cars: tnSave.cars, drawn: tnSave.drawn, line: tnSave.line.map(c => [c.x, c.y]), things: tnSave.things })); } catch (e) {}
}

// The track with everything on it. A thing whose square is no longer straight looks for another one
let tnPieces = [];
function tnLay() {
    const ps = tnTrack(tnSave.line, true);
    // The station first: that is where the animals are
    tnSave.things.sort((a, b) => (b[0] === 'station') - (a[0] === 'station')).forEach(q => {
        const c = tnSave.line[q[1]];
        let p = c && tnFind(ps, c.x, c.y);
        if (!p || p.k !== 'recht') {
            const free = ps.filter(o => o.k === 'recht');
            if (!free.length) return;
            // Not right next to another thing, if possible
            const alone = free.filter(o => tnSides(o).every(side => !TN_THINGS.includes(tnNext(ps, o, side).k)));
            p = randomPick(alone.length ? alone : free);
            q[1] = tnSave.line.findIndex(o => tnSame(o, p));
        }
        const old = tnFind(tnPieces, p.x, p.y);
        p.k = q[0];
        p.thing = q;
        if (p.k === 'station') p.pax = old && old.pax || tnNewPax();
        if (old && old.k === p.k) Object.assign(p, { duck: old.duck, shut: old.shut });
    });
    tnPieces = ps;
}
function tnNewPax() { return shuffle(TN_ANIMALS.slice()).slice(0, 2); }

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
function tnPieceSVG(p, over) {
    return `<g transform="rotate(${p.r * 90})">${over ? tnCover(p) : tnBase(p)}</g>${tnUpright(p, over)}`;
}
const tnMid = (n) => (n + 0.5) * TN_C;

// Grass, trees and flowers; the same square always has the same thing, and track simply replaces it
function tnGrassSVG(ps) {
    const flower = (fx, fy, c) => `<g transform="translate(${fx} ${fy})"><circle r="6" fill="${c}"/><circle r="2.5" fill="#f59e0b"/></g>`;
    const pond = '<ellipse rx="37" ry="26" fill="#7dd3fc" stroke="#e0f2fe" stroke-width="5"/><path d="M-18 -4q6 -6 12 0M4 8q6 -6 12 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>';
    const animal = (e) => `<text font-size="46" text-anchor="middle" y="16">${e}</text>`;
    const things = [
        tnTree(-14, -6, 1.15) + tnTree(20, 14, 0.85), flower(-20, -12, '#f9a8d4') + flower(6, 16, '#fff') + flower(24, -16, '#fde047'),
        animal('🐄'), tnTree(8, 0, 1.2) + flower(-26, 20, '#fff'), pond, flower(14, 10, '#c4b5fd') + flower(-24, 18, '#fde047') + flower(-6, -20, '#f9a8d4'), animal('🐑')
    ];
    const out = [];
    for (let y = 0; y < TN_H; y++) for (let x = 0; x < TN_W; x++) {
        if (!tnFind(ps, x, y)) out.push(`<g transform="translate(${tnMid(x)} ${tnMid(y)})">${things[(x * 3 + y * 5 + (x * y) % 3) % 7]}</g>`);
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
    say: 'De treinkamer! Teken zelf het spoor!',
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
        tnLay();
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
const tnStart = () => tnPieces.find(p => p.k === 'station') || tnPieces[0];
function tnMini() {
    const at = (over) => tnPieces.map(p => `<g transform="translate(${tnMid(p.x)} ${tnMid(p.y)})">${tnPieceSVG(p, over)}</g>`).join('');
    const t = tnSeat(tnPieces, tnStart(), tnSave.cars);
    const cars = Array.from({ length: t.n }, (_, i) => { const c = tnCar(t, i); return `<g transform="translate(${c.x} ${c.y}) rotate(${c.a})">${tnCarSVG(i, TN_PAINT[i])}</g>`; }).join('');
    tnTableNode.querySelector('svg').innerHTML = `${tnGrassSVG(tnPieces)}${at(false)}${cars}${at(true)}`;
}

/* ─────────── Overlay ─────────── */
const tnEl = document.getElementById('tnOv');
const tnStage = document.getElementById('tnStage');
let trainsOpen = false;
registerOverlay(() => trainsOpen, closeTrains);
/* t = the train (see treinkamer-spoor.js), cars = its carriages on screen, line = the line being drawn,
   drag = the thing under the finger, home = the circle is closing itself */
const tn = { t: null, cars: [], going: false, v: 0, wait: 0, boost: 0, raf: 0, last: 0, finger: null, drag: null, line: null, from: null,
    home: false, chug: 0, beat: 0, fx: [], colors: [], pax: [], run: 0 };
const tnId = (id) => document.getElementById(id);
const tnNode = (html) => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = html; return g; };

function tnDrawBoard() {
    const w = TN_W * TN_C, h = TN_H * TN_C;
    tnStage.innerHTML = `<svg class="tn-svg" id="tnSvg" viewBox="-10 -10 ${w + 20} ${h + 20}">
        <rect x="-10" y="-10" width="${w + 20}" height="${h + 20}" rx="22" fill="#b45309"/><rect width="${w}" height="${h}" rx="14" fill="#86efac"/>
        <path d="${Array.from({ length: TN_W * TN_H }, (_, i) => (i % TN_W + Math.floor(i / TN_W)) % 2 ? '' : `M${i % TN_W * TN_C} ${Math.floor(i / TN_W) * TN_C}h100v100h-100z`).join('')}" fill="#bbf7d0" opacity=".55"/>
        <g id="tnGrass"></g><g id="tnBases"></g><g id="tnGhost"></g><g id="tnLow"></g><g id="tnCovers"></g><g id="tnHigh"></g><g id="tnFx"></g></svg>`;
    tnRender(tnPieces);
    tnPark();
}

// fresh = the pieces that pop up
function tnRender(ps, fresh = []) {
    tnId('tnGrass').innerHTML = tnGrassSVG(ps);
    [['tnBases', false], ['tnCovers', true]].forEach(([id, over]) => {
        tnId(id).innerHTML = ps.map((p, i) => {
            const svg = over && !tnCover(p) && !tnUpright(p, over) ? '' : tnPieceSVG(p, over);
            return svg && `<g transform="translate(${tnMid(p.x)} ${tnMid(p.y)})"><g class="tn-piece${fresh.some(c => tnSame(c, p)) ? ' pop' : ''}" data-i="${i}">${svg}</g></g>`;
        }).join('');
    });
    ps.forEach((p, i) => {
        p.nodes = [...tnStage.querySelectorAll(`.tn-piece[data-i="${i}"]`)];
        if (p.k === 'overweg') tnGate(p, true);
    });
}

/* ─── De trein neerzetten en tekenen ─── */
function tnPark() {
    tn.t = tnSeat(tnPieces, tnStart(), tnSave.cars);
    tn.v = 0;
    tnMakeCars();
    tnButtons();
}
function tnClearCars() {
    [...tnId('tnLow').children, ...tnId('tnHigh').children].forEach(n => n.remove());
    tn.cars = [];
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
    if (tn.going) return;
    tn.going = true;
    Object.assign(tn, { v: 0, wait: 0.4, boost: 0, last: 0, chug: 0 });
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
    // Someone halfway a hop? Then they are simply there
    tn.cars.forEach((c, i) => { if (i) c.rider.textContent = tn.pax[i] || ''; });
    tnPieces.forEach(p => {
        if (p.pax) tnShowPax(p);
        if (p.k === 'overweg') { p.shut = false; tnGate(p); }
    });
    tnButtons();
}

function tnLoop(now) {
    if (!trainsOpen || !tn.going) return;
    const dt = Math.min(0.05, (now - (tn.last || now)) / 1000);
    tn.last = now;
    if (tn.wait > 0) tn.wait -= dt; else tnMove(dt);
    tnPlaceCars();
    tnPieces.forEach(p => { if (p.k === 'overweg') tnWatch(p); });
    tnFlights(dt);
    tn.raf = requestAnimationFrame(tnLoop);
}

function tnMove(dt) {
    const { t } = tn;
    tn.boost = Math.max(0, tn.boost - dt);
    let v = Math.min(tn.boost ? TN_FAST : TN_SPEED, tn.v + 220 * dt);
    if (!tn.boost && tn.v > TN_SPEED) v = Math.max(TN_SPEED, tn.v - 160 * dt);
    // The middle of the train stops at the platform
    const mid = t.s - (t.n - 1) * TN_GAP / 2;
    const halt = t.legs.filter(l => l.p.k === 'station' && !l.served).map(l => ({ l, d: l.s0 + l.len / 2 - mid })).filter(h => h.d > -4)[0];
    if (halt) v = Math.min(v, Math.sqrt(700 * Math.max(0, halt.d)) + 12);
    const d = v * dt;
    if (halt && d >= halt.d - 1) { t.s += halt.d; tn.v = 0; tnHalt(halt.l); return; }
    while (tnFinish(t) - tnNose(t) < d) tnGrow(tnPieces, t);
    const before = t.s;
    t.s += d;
    tn.v = v;
    tnPassing(before);
    tnTrim(t);
    tn.chug -= d;
    if (tn.chug <= 0) {
        tn.chug = 30;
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
            else if (k === 'brug') [0, 70].forEach(ms => setTimeout(() => playTone(210, 0.05, 0.07, 'square'), ms));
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
            tnShowPax(tnFind(tnPieces, p.x, p.y) || p);
            tnFly(a, spot(k), c, () => { if (c.rider.isConnected) c.rider.textContent = a; playTone(660 + k * 120, 0.1, 0.08, 'triangle'); });
        }, ms);
        ms += 480;
    });
    tn.wait = (ms + 700) / 1000;
    setTimeout(() => { if (tn.run === run && tn.going) tnToot(); }, ms + 300);
    // New ones come to the platform once the train is gone
    setTimeout(() => {
        const q = tnFind(tnPieces, p.x, p.y);
        if (!q || !q.pax) return;
        const fresh = tnNewPax();
        q.pax = q.pax.map((a, i) => a || fresh[i]);
        if (trainsOpen && !tn.line && !tn.home) tnShowPax(q);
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

/* ─── Overweg ─── */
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
/* ─── Een lijn trekken ─── */
function tnDrawTo(p) {
    for (let i = 0; i < 20; i++) {
        const last = tn.line[tn.line.length - 1];
        const dx = p.x - tnMid(last.x), dy = p.y - tnMid(last.y);
        // Well into the next square before it counts; the longest way first, and else the other one
        const ways = [[Math.abs(dx), dx > 0 ? 1 : 3], [Math.abs(dy), dy > 0 ? 2 : 0]].sort((a, b) => b[0] - a[0]);
        if (!ways.some(([far, side]) => far > 62 && tnDrawStep(side))) return;
        if (tn.home) return;
    }
}
function tnDrawStep(side) {
    const { line } = tn, n = line.length, last = line[n - 1];
    const to = { x: last.x + TN_DX[side], y: last.y + TN_DY[side] };
    // Back over the last bit: it goes away again (over a bridge: both squares)
    if (n > 1 && tnSame(line[n - 2], to)) {
        line.pop();
        while (line.length > 2 && line.filter(c => tnSame(c, line[line.length - 1])).length > 1) line.pop();
        tnShowLine([]);
        playTone(700, 0.04, 0.06, 'triangle');
        return true;
    }
    // Back at the beginning
    if (n > 3 && tnSame(line[0], to)) { tnLineDone(); return true; }
    const add = tnStep(line, side);
    if (!add) return false;
    if (n === 1) { tnStop(); tnClearCars(); }
    line.push(...add);
    tnShowLine(n === 1 ? line : add);
    playTone(1300 + n % 5 * 90, 0.03, 0.09, 'square');
    return true;
}
function tnShowLine(fresh) {
    if (tn.line.length > 1) tnRender(tnTrack(tn.line), fresh); else { tnRender(tnPieces); tnMakeCars(); }
}

// Finger up: the track finds its own way back to the beginning, and off goes the train
function tnLineDone() {
    const mine = tn.line, all = mine.length > 2 && tnClose(mine);
    tn.line = null;
    if (!all) {
        // Just a tap or a tiny wipe: a flower, and the old track is still there
        if (mine.length > 1) { tnRender(tnPieces); tnMakeCars(); tnButtons(); }
        tnPop(`<text class="tn-heart">${randomPick(['🌸', '🌼', '🌷', '🦋'])}</text>`, tnMid(mine[0].x), tnMid(mine[0].y), 1000);
        playTone(880, 0.1, 0.07, 'triangle');
        return;
    }
    tn.home = true;
    tnSave.line = all;
    tnSave.drawn = true;
    tn.pax = [];
    let same = 0;
    while (same < mine.length && all[same] && tnSame(mine[same], all[same])) same++;
    const run = ++tn.run, more = all.slice(same);
    tnRender(tnTrack(all.slice(0, same)));
    more.forEach((c, i) => setTimeout(() => {
        if (!trainsOpen || tn.run !== run) return;
        tnRender(tnTrack(all.slice(0, same + i + 1)), [c]);
        playTone(1300 + i % 5 * 90, 0.03, 0.08, 'square');
    }, 120 + i * 110));
    setTimeout(() => { if (trainsOpen && tn.run === run) tnReady(true); }, 220 + more.length * 110);
}
// The circle is round: everything back on it, a glitter all along, and go
function tnReady(cheer) {
    tn.home = false;
    // New track: the things look for a new place
    tnSave.things.forEach(q => { q[1] = -1; });
    tnLay();
    tnStore();
    tnRender(tnPieces, tnPieces.filter(p => p.thing));
    tnPark();
    if (!cheer) return;
    const run = tn.run;
    tnSave.line.forEach((c, i) => setTimeout(() => { if (trainsOpen && tn.run === run) tnSpark(tnMid(c.x), tnMid(c.y), TN_PAINT[i % TN_PAINT.length]); }, i * 40));
    [523, 659, 784, 1047].forEach((f, k) => setTimeout(() => playTone(f, 0.16, 0.09, 'triangle'), k * 110));
    setTimeout(() => { if (trainsOpen && tn.run === run && !tn.line) tnGo(); }, 900);
}

/* ─── Dingen op het spoor ─── */
const tnUnderTrain = (p) => !!tn.t && tn.cars.length > 0 && tn.going && tn.t.legs.some(l => tnSame(l.p, p));

// The things changed while the circle stays the same: the train just rides on over the new pieces
function tnRefresh(fresh) {
    tnLay();
    if (tn.t) tn.t.legs.forEach(l => { l.p = tnFind(tnPieces, l.p.x, l.p.y); });
    tnRender(tnPieces, fresh);
    if (!tn.going) tnPark();
    tnStore();
}
function tnPutThing(k, p, sound = true) {
    if (p.thing) tnSave.things = tnSave.things.filter(q => q !== p.thing);
    tnSave.things.push([k, tnSave.line.findIndex(c => tnSame(c, p))]);
    tnRefresh([p]);
    tnSpark(tnMid(p.x), tnMid(p.y), '#facc15');
    if (sound) { playTone(1500, 0.03, 0.1, 'square'); setTimeout(() => playTone(900, 0.05, 0.09, 'triangle'), 35); }
}
// The straight piece closest to a point. A thing already there makes room
function tnNearest(pt) {
    return tnPieces.filter(p => (p.k === 'recht' || p.thing) && !tnUnderTrain(p))
        .map(p => ({ p, d: Math.hypot(tnMid(p.x) - pt.x, tnMid(p.y) - pt.y) })).filter(o => o.d < 170).sort((a, b) => a.d - b.d).map(o => o.p)[0] || null;
}

// Tapped in the box: it hops onto the track by itself
function tnTapThing(k, btn) {
    const free = tnPieces.filter(p => p.k === 'recht' && !tnUnderTrain(p));
    if (!free.length || tnSave.things.length >= TN_MAX_THINGS) { bounceEl(btn, 'nope'); playTone(170, 0.1, 0.07, 'triangle'); return; }
    const alone = free.filter(p => tnSides(p).every(side => !tnNext(tnPieces, p, side).thing));
    tnPutThing(k, randomPick(alone.length ? alone : free));
}

/* ─── Vinger ─── */
function tnXY(e, dy = 0) {
    const r = tnId('tnSvg').getBoundingClientRect(), w = TN_W * TN_C + 20, h = TN_H * TN_C + 20;
    const k = Math.min(r.width / w, r.height / h);
    return { x: (e.clientX - r.left - (r.width - w * k) / 2) / k - 10, y: (e.clientY + dy - r.top - (r.height - h * k) / 2) / k - 10, k };
}

tnId('tnTray').innerHTML = TN_THINGS.map(k => `<button class="tn-tile" data-k="${k}" aria-label="${TN_KINDS[k].name}"><svg viewBox="-52 -52 104 104"><rect x="-50" y="-50" width="100" height="100" rx="14" fill="#bbf7d0"/>${[false, true].map(over => tnPieceSVG({ k, x: 0, y: 0, r: 0, pax: ['🐰', '🐻'] }, over)).join('')}</svg></button>`).join('');
tnId('tnTray').addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-k]');
    if (!b || tn.finger !== null || tn.home) return;
    tn.finger = e.pointerId;
    tn.from = { x: e.clientX, y: e.clientY };
    tn.drag = { k: b.dataset.k, btn: b, node: null, to: null };
});

tnStage.addEventListener('pointerdown', (e) => {
    if (tn.finger !== null || tn.home) return;
    const p = tnXY(e), c = { x: Math.floor(p.x / TN_C), y: Math.floor(p.y / TN_C) };
    if (tn.cars.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 34)) { tnToot(); return; }
    if (!tnInside(c.x, c.y)) return;
    tn.finger = e.pointerId;
    tn.from = { x: e.clientX, y: e.clientY };
    const piece = tnFind(tnPieces, c.x, c.y);
    if (piece && piece.thing) tn.drag = { k: piece.k, piece, node: null, to: null };
    else tn.line = [c];
});

window.addEventListener('pointermove', (e) => {
    if (!trainsOpen || tn.finger !== e.pointerId) return;
    if (tn.line) { tnDrawTo(tnXY(e)); return; }
    const d = tn.drag;
    if (!d) return;
    if (!d.node) {
        if (Math.hypot(e.clientX - tn.from.x, e.clientY - tn.from.y) < 14) return;
        if (d.piece && tnUnderTrain(d.piece)) { tnToot(); tn.drag = null; return; }
        tnLift(d, tnXY(e).k);
    }
    // A little above the finger, so she can see it
    d.node.style.left = e.clientX + 'px';
    d.node.style.top = e.clientY - 34 + 'px';
    const to = tnNearest(tnXY(e, -34));
    if (to === d.to) return;
    d.to = to;
    tnId('tnGhost').innerHTML = to ? `<rect class="tn-over" x="${to.x * TN_C + 3}" y="${to.y * TN_C + 3}" width="94" height="94" rx="14"/>` : '';
});

function tnLift(d, k) {
    d.node = el(`<div class="tn-held"><svg viewBox="-52 -52 104 104">${[false, true].map(over => tnPieceSVG({ k: d.k, x: 0, y: 0, r: d.piece ? d.piece.r : 0, pax: d.piece ? d.piece.pax : ['🐰', '🐻'] }, over)).join('')}</svg></div>`);
    d.node.style.width = d.node.style.height = 104 * k + 'px';
    // On the body: inside the game "fixed" would count from the edge of the game
    document.body.appendChild(d.node);
    playPop();
    if (!d.piece) return;
    // Plain track again where it was
    d.back = d.piece.thing;
    tnSave.things = tnSave.things.filter(q => q !== d.back);
    tnRefresh([]);
}

function tnUp(e) {
    if (tn.finger !== e.pointerId) return;
    tn.finger = null;
    const d = tn.drag;
    tn.drag = null;
    if (!trainsOpen) return;
    if (tn.line) { tnLineDone(); return; }
    if (!d) return;
    if (!d.node) {
        if (e.type === 'pointercancel') return;
        if (d.btn) tnTapThing(d.k, d.btn);
        else { d.piece.nodes.forEach(n => bounceEl(n, 'pulse')); tnToot(); }
        return;
    }
    d.node.remove();
    tnId('tnGhost').innerHTML = '';
    if (e.type === 'pointercancel') { if (d.back) { tnSave.things.push(d.back); tnRefresh([]); } return; }
    // The train may have come by in the meantime
    const to = d.to && tnFind(tnPieces, d.to.x, d.to.y);
    if (to && !tnUnderTrain(to) && (to.thing || tnSave.things.length < TN_MAX_THINGS)) tnPutThing(d.k, to);
    else playFreqSweep(700, 250, 0.18, 0.08);
}
window.addEventListener('pointerup', tnUp);
window.addEventListener('pointercancel', tnUp);

/* ─── Knoppen ─── */
function tnButtons() {
    tnId('tnPlay').innerHTML = `<svg viewBox="-20 -20 40 40"><path d="${tn.going ? 'M-11 -11H11V11H-11z' : 'M-9 -13L14 0L-9 13z'}"/></svg>`;
    tnId('tnPlay').setAttribute('aria-label', tn.going ? 'Stoppen' : 'Rijden');
    tnEl.classList.toggle('going', tn.going);
    tnId('tnCars').innerHTML = '🚂' + Array.from({ length: tnSave.cars - 1 }, (_, i) => `<i style="background:${tn.colors[i + 1] || TN_PAINT[i + 1]}"></i>`).join('');
}

function openTrains() {
    trainsOpen = true;
    tnEl.classList.add('open');
    tnCount();
    tnDrawBoard();
    // Shows how to draw, until she has done it once
    if (!tnSave.drawn) dragHint(tnStage, { dx: 260, dy: 0, delay: 1200 });
    playMusicBox();
}
function closeTrains() {
    const d = tn.drag;
    if (d && d.node) {
        d.node.remove();
        if (d.back) tnSave.things.push(d.back);
    }
    // Closed while the circle was closing itself: then it is round at once
    if (tn.home) tnReady(false);
    Object.assign(tn, { drag: null, finger: null, line: null });
    tnStop();
    tnLay();
    tnStore();
    trainsOpen = false;
    tnEl.classList.remove('open');
    tnStage.innerHTML = '';
    tnMini();
    burst(state.x, 320, 30);
    playSparkleSound();
}

[['tnPlay', () => { if (tn.home) return; if (tn.going) tnStop(); else tnGo(); }],
['tnCars', () => {
    if (tn.home) return;
    const going = tn.going;
    tnStop();
    tnSave.cars = tnSave.cars >= TN_MAX_CARS ? 2 : tnSave.cars + 1;
    tn.pax.length = Math.min(tn.pax.length, tnSave.cars);
    tnPark();
    tnStore();
    playTone(440 + tnSave.cars * 80, 0.1, 0.09, 'triangle');
    if (going) tnGo();
}],
['tnClose', closeTrains]].forEach(([id, fn]) => {
    tnId(id).addEventListener('pointerdown', (e) => { e.stopPropagation(); if (tn.finger === null || id === 'tnClose') fn(); });
});
tnEl.addEventListener('pointerdown', (e) => e.stopPropagation());
