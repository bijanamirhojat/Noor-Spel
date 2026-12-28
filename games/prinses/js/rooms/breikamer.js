/* 🧶 Breikamer: zelf breien, steek voor steek. Veeg heen en weer (of tik) over de naalden: elke haal is één steek.
   Kies tussendoor een andere kleur wol (= streepjes) of brei er een plaatje in (hartje, ster, poesje, de N van Noor).
   Soms valt er een steek: tik erop om hem op te rapen. Is het breiwerk af, dan is het voor de prinses of voor de beer:
   de prinses draagt het echt, overal in het spel (state.look.knit, breiWornSVG vanuit applyLook in js/core.js).
   Aan de kapstok heeft elk kledingstuk een eigen plekje: tik = ophangen, nog een tik = weer aan (breiToggle).
   De beer heeft net zo'n kapstokje; bij hem kun je ook op zijn muts, sjaal of trui zelf tikken (bearOff = wat hij uit heeft).
   Tik op de kapstok zelf = alles tegelijk. Sluit ze voordat ze kiest, dan hangt het nieuwe breiwerk ook daar.
   Alles staat in noor-prinses-breien; werk dat nog niet af is blijft bewaard.

   Een breiwerk is { w, rows }: rows van onder naar boven, elk een string met één teken per steek (zie BREI_WOOL). */
const BREI_KEY = 'noor-prinses-breien';
const BREI_WOOL = {
    1: '#f472b6', 2: '#ef4444', 3: '#fb923c', 4: '#facc15', 5: '#4ade80', 6: '#38bdf8',
    7: '#4f6fe8', 8: '#a855f7', 9: '#a16207', b: '#f8fafc', k: '#475569', r: 'rainbow'
};
const BREI_RAINBOW = ['#f472b6', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#818cf8', '#c084fc'];
const BREI_ITEMS = {
    sjaal: { icon: '🧣', name: 'Sjaal', w: 9, h: 20 },
    muts: { icon: '🧢', name: 'Muts', w: 13, h: 9 },
    trui: { icon: '👕', name: 'Trui', w: 13, h: 12 }
};
// Pictures to knit in, from top to bottom
const BREI_PICS = {
    hart: { icon: '❤️', rows: ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'] },
    ster: { icon: '⭐', rows: ['...x...', '...x...', 'xxxxxxx', '.xxxxx.', '..xxx..', '.xx.xx.', '.x...x.'] },
    poes: { icon: '🐱', rows: ['x.....x', 'xx...xx', 'xxxxxxx', 'x.xxx.x', 'xxx.xxx', '.xxxxx.'] },
    noor: { icon: 'N', rows: ['x...x', 'xx..x', 'xx..x', 'x.x.x', 'x..xx', 'x..xx', 'x...x'] }
};
const BREI_NOTES = [523, 587, 659, 784, 880, 1047];

function breiValid(p, item) {
    const d = BREI_ITEMS[item];
    return !!(p && d && p.w === d.w && Array.isArray(p.rows) && p.rows.length <= d.h &&
        p.rows.every(r => typeof r === 'string' && r.length === d.w && [...r].every(c => BREI_WOOL[c])));
}
// Keep only real pieces of knitting (used for everything that comes out of localStorage)
function breiClean(set) {
    const out = {};
    Object.keys(BREI_ITEMS).forEach(k => {
        if (set && breiValid(set[k], k) && set[k].rows.length === BREI_ITEMS[k].h) out[k] = { w: set[k].w, rows: set[k].rows.slice() };
    });
    return out;
}
const breiSave = { n: 0, bear: {}, bearOff: {}, own: {}, wip: {} };
try {
    const d = JSON.parse(localStorage.getItem(BREI_KEY));
    if (d) {
        breiSave.n = Math.max(0, parseInt(d.n, 10) || 0);
        breiSave.bear = breiClean(d.bear);
        breiSave.own = breiClean(d.own);
        Object.keys(breiSave.bear).forEach(k => { if (d.bearOff && d.bearOff[k] === true) breiSave.bearOff[k] = true; });
        Object.keys(BREI_ITEMS).forEach(k => {
            const p = d.wip && d.wip[k];
            if (breiValid(p, k) && p.rows.length && p.rows.length < BREI_ITEMS[k].h) breiSave.wip[k] = { w: p.w, rows: p.rows.slice() };
        });
    }
} catch (e) {}
function breiStore() {
    try { localStorage.setItem(BREI_KEY, JSON.stringify(breiSave)); } catch (e) {}
}

/* ─────────── Breiwerk tekenen ─────────── */
function breiColor(ch, row) {
    return ch === 'r' ? BREI_RAINBOW[row % BREI_RAINBOW.length] : BREI_WOOL[ch] || '#fff';
}

// One knitted stitch: a little V
function breiStitch(g, x, y, sw, sh, color) {
    const v = (dx) => {
        g.beginPath();
        g.moveTo(x + sw * (0.2 + dx), y + sh * 0.02);
        g.lineTo(x + sw * (0.43 + dx * 0.4), y + sh * 0.9);
        g.moveTo(x + sw * (0.8 - dx), y + sh * 0.02);
        g.lineTo(x + sw * (0.57 - dx * 0.4), y + sh * 0.9);
        g.stroke();
    };
    g.lineCap = 'round';
    g.strokeStyle = color;
    g.lineWidth = sw * 0.42;
    v(0);
    g.strokeStyle = 'rgba(0,0,0,0.2)';
    g.lineWidth = sw * 0.07;
    v(0.17);
    v(-0.17);
    g.strokeStyle = 'rgba(255,255,255,0.45)';
    g.lineWidth = sw * 0.08;
    v(-0.03);
}

// A piece as a picture (cached); pads up to `h` rows with nothing
const breiImgs = new Map();
function breiImg(piece, h = piece.rows.length) {
    const key = h + ':' + piece.rows.join('/');
    if (breiImgs.has(key)) return breiImgs.get(key);
    const S = 14, R = 12;
    const cv = document.createElement('canvas');
    cv.width = piece.w * S;
    cv.height = h * R;
    const g = cv.getContext('2d');
    piece.rows.forEach((row, r) => {
        const y = (h - 1 - r) * R;
        g.fillStyle = 'rgba(0,0,0,0.28)';
        [...row].forEach((c, i) => {
            g.fillStyle = breiColor(c, r);
            g.fillRect(i * S, y, S + 1, R + 1);
        });
        g.fillStyle = 'rgba(0,0,0,0.16)';
        g.fillRect(0, y, cv.width, R);
    });
    piece.rows.forEach((row, r) => [...row].forEach((c, i) => breiStitch(g, i * S, (h - 1 - r) * R, S, R, breiColor(c, r))));
    const url = cv.toDataURL();
    if (breiImgs.size > 60) breiImgs.clear();
    breiImgs.set(key, url);
    return url;
}
function breiImage(piece, x, y, w, h, clip) {
    return `<image href="${breiImg(piece)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"${clip ? ` clip-path="url(#${clip})"` : ''}/>`;
}
// The colour you see most in a row
function breiRowColor(piece, r) {
    const row = piece.rows[Math.max(0, Math.min(piece.rows.length - 1, r))];
    const n = {};
    [...row].forEach(c => { n[c] = (n[c] || 0) + 1; });
    return breiColor(Object.keys(n).sort((a, b) => n[b] - n[a])[0], r);
}

// Round the neck from (x0, y) to (x1, y), hanging `dip` lower in the middle, with one end hanging down
function breiScarfSVG(p, x0, x1, y, dip, th, tailX, tailW, tailH) {
    const pt = t => [x0 + (x1 - x0) * t, y + dip * 4 * t * (1 - t)];
    const n = 10;
    let ring = '';
    for (let i = 0; i < n; i++) {
        const [ax, ay] = pt(i / n), [bx, by] = pt((i + 1) / n);
        ring += `<line x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="${breiRowColor(p, i * 2)}" stroke-width="${th}" stroke-linecap="round"/>`;
    }
    const ty = y + dip * 0.7;
    let fringe = '';
    for (let i = 0; i < 5; i++) {
        const fx = tailX + tailW * (0.1 + i * 0.2);
        fringe += `<line x1="${fx}" y1="${ty + tailH}" x2="${fx}" y2="${ty + tailH * 1.1}" stroke="${breiRowColor(p, 0)}" stroke-width="${tailW * 0.1}" stroke-linecap="round"/>`;
    }
    return `<g>${fringe}${breiImage(p, tailX, ty, tailW, tailH)}<path d="M${x0} ${y} Q${(x0 + x1) / 2} ${y + dip * 2} ${x1} ${y}" stroke="rgba(0,0,0,0.18)" stroke-width="${th * 1.25}" stroke-linecap="round" fill="none"/>${ring}</g>`;
}

// What the princess wears (called by applyLook for every drawing of her; `pre` keeps ids unique)
function breiWornSVG(look, pre) {
    const k = look.knit || {};
    let s = '';
    if (k.trui) {
        s += `<g class="brei-trui"><clipPath id="${pre}breiT"><path d="M37 65 Q50 59 63 65 L65 91 Q50 96 35 91 Z"/></clipPath>
            <path d="M39 69 Q32 77 30 86" stroke="${breiRowColor(k.trui, 6)}" stroke-width="9" stroke-linecap="round" fill="none"/>
            <path d="M61 69 Q67 76 72 83" stroke="${breiRowColor(k.trui, 6)}" stroke-width="9" stroke-linecap="round" fill="none"/>
            ${breiImage(k.trui, 34, 62, 32, 33, pre + 'breiT')}</g>`;
    }
    if (k.sjaal) s += breiScarfSVG(k.sjaal, 39, 61, 61, 4, 7, 40, 10, 34);
    if (k.muts && look.hat === 'knit') {
        s += `<g class="lk" data-k="hat" data-v="knit"><clipPath id="${pre}breiM"><path d="M31 32 Q30 6 50 5 Q70 6 69 32 Q50 24 31 32 Z"/></clipPath>
            ${breiImage(k.muts, 30, 4, 40, 29, pre + 'breiM')}
            <path d="M31 31 Q50 22 69 31" stroke="${breiRowColor(k.muts, 0)}" stroke-width="6" stroke-linecap="round" fill="none"/>
            <circle cx="50" cy="4" r="6" fill="${breiRowColor(k.muts, 8)}"/><circle cx="48.4" cy="2.4" r="2" fill="#fff" opacity=".5"/></g>`;
    }
    return s;
}

let breiUid = 0;
function breiBearSVG(k) {
    const id = 'breiB' + (++breiUid);
    return `<svg viewBox="0 0 200 250" class="brei-bearsvg">
        <ellipse cx="100" cy="242" rx="70" ry="7" fill="rgba(0,0,0,0.15)"/>
        <circle cx="60" cy="34" r="19" fill="#c08457"/><circle cx="140" cy="34" r="19" fill="#c08457"/>
        <circle cx="60" cy="34" r="10" fill="#fcd9b6"/><circle cx="140" cy="34" r="10" fill="#fcd9b6"/>
        <ellipse cx="66" cy="226" rx="26" ry="17" fill="#c08457"/><ellipse cx="134" cy="226" rx="26" ry="17" fill="#c08457"/>
        <ellipse cx="62" cy="228" rx="13" ry="9" fill="#fcd9b6"/><ellipse cx="138" cy="228" rx="13" ry="9" fill="#fcd9b6"/>
        <ellipse cx="100" cy="170" rx="56" ry="58" fill="#c08457"/><ellipse cx="100" cy="176" rx="36" ry="38" fill="#fcd9b6"/>
        ${k.trui ? `<clipPath id="${id}t"><path d="M58 128 Q100 108 142 128 Q162 168 152 204 Q100 222 48 204 Q38 168 58 128 Z"/></clipPath>${breiImage(k.trui, 40, 112, 120, 104, id + 't')}` : ''}
        ${[[58, 136, 26, 178], [142, 136, 174, 178]].map(([a, b, c, d]) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${k.trui ? breiRowColor(k.trui, 6) : '#c08457'}" stroke-width="28" stroke-linecap="round"/><circle cx="${c}" cy="${d}" r="14" fill="#c08457"/>`).join('')}
        <circle cx="100" cy="72" r="54" fill="#c08457"/>
        <ellipse cx="100" cy="90" rx="24" ry="19" fill="#fcd9b6"/><ellipse cx="100" cy="81" rx="9" ry="6.5" fill="#4a2c17"/>
        <path d="M100 87 V95 M88 97 Q100 108 112 97" stroke="#4a2c17" stroke-width="3" stroke-linecap="round" fill="none"/>
        <circle cx="76" cy="68" r="6.5" fill="#1f2937"/><circle cx="124" cy="68" r="6.5" fill="#1f2937"/><circle cx="78" cy="66" r="2" fill="#fff"/><circle cx="126" cy="66" r="2" fill="#fff"/>
        <circle cx="62" cy="88" r="8" fill="#fda4af" opacity=".7"/><circle cx="138" cy="88" r="8" fill="#fda4af" opacity=".7"/>
        ${k.sjaal ? breiScarfSVG(k.sjaal, 62, 138, 118, 9, 20, 66, 28, 84) : ''}
        ${k.muts ? `<clipPath id="${id}m"><path d="M50 52 Q46 -4 100 -6 Q154 -4 150 52 Q100 28 50 52 Z"/></clipPath>${breiImage(k.muts, 48, -8, 104, 60, id + 'm')}
            <path d="M51 49 Q100 26 149 49" stroke="${breiRowColor(k.muts, 0)}" stroke-width="15" stroke-linecap="round" fill="none"/>
            <circle cx="100" cy="-8" r="15" fill="${breiRowColor(k.muts, 8)}"/><circle cx="95" cy="-13" r="5" fill="#fff" opacity=".5"/>` : ''}
    </svg>`;
}

// The piece on its own, in its own shape; what is not knitted yet stays pale
function breiItemSVG(item, piece) {
    const id = 'breiI' + (++breiUid);
    const { h } = BREI_ITEMS[item];
    const shape = {
        sjaal: { vb: '0 0 60 130', d: 'M8 4 H52 V120 H8 Z', x: 8, y: 4, w: 44, h: 116 },
        muts: { vb: '0 -16 120 116', d: 'M10 88 Q6 4 60 2 Q114 4 110 88 Z', x: 8, y: 0, w: 104, h: 88 },
        trui: { vb: '0 0 140 120', d: 'M42 8 Q70 24 98 8 L134 40 L118 62 L104 52 V114 H36 V52 L22 62 L6 40 Z', x: 4, y: 6, w: 132, h: 110 }
    }[item];
    const top = piece.rows.length ? breiRowColor(piece, piece.rows.length - 1) : '#e7e5e4';
    const full = piece.rows.length === h;
    return `<svg viewBox="${shape.vb}"><clipPath id="${id}"><path d="${shape.d}"/></clipPath>
        <path d="${shape.d}" fill="#fff" fill-opacity=".7"/>
        ${piece.rows.length ? `<image href="${breiImg(piece, h)}" x="${shape.x}" y="${shape.y}" width="${shape.w}" height="${shape.h}" preserveAspectRatio="none" clip-path="url(#${id})"/>` : ''}
        <path d="${shape.d}" fill="none" stroke="#a8a29e" stroke-width="2.5" stroke-linejoin="round"${full ? '' : ' stroke-dasharray="5 5"'}/>
        ${item === 'muts' ? `<circle cx="60" cy="-2" r="12" fill="${full ? top : '#e7e5e4'}"/>` : ''}
        ${item === 'sjaal' ? [12, 21, 30, 39, 48].map(x => `<line x1="${x}" y1="120" x2="${x}" y2="129" stroke="${piece.rows.length ? breiRowColor(piece, 0) : '#d6d3d1'}" stroke-width="4" stroke-linecap="round"/>`).join('') : ''}
    </svg>`;
}

/* ─────────── De kamer ─────────── */
defineRoom({
    key: 'breikamer',
    name: 'Breikamer',
    icon: '🧶',
    say: 'De breikamer! Lekker breien!',
    // The room is built before her look is loaded, and her hat can change in the speelkamer
    onEnter() { breiRenderRoom(); },
    build(x) {
        const ball = (cls, c) => `<div class="brei-ball ${cls}" style="--c:${c}"></div>`;
        // A cupboard full of wool on the wall
        addObj(`<div class="brei-shelf">${['#f472b6', '#facc15', '#38bdf8', '#a855f7', '#4ade80', '#fb923c', '#f8fafc', '#ef4444', '#818cf8', '#2dd4bf']
            .map(c => ball('', c)).join('')}</div>`, x + 60, 100, x + 170, (node) => {
            bounceEl(node, 'wobble');
            [523, 659, 784].forEach((f, i) => setTimeout(() => playTone(f, 0.1, 0.06, 'sine'), i * 80));
        });
        addObj(`<div class="brei-chair">
            <div class="back"></div><div class="seat"></div><div class="arm l"></div><div class="arm r"></div><div class="runner"></div>
            <div class="work"><svg viewBox="0 0 120 100"><path d="M20 34 H100 V84 Q60 94 20 84 Z" fill="#f472b6"/><path d="M20 48 H100 M20 70 H100" stroke="#fde047" stroke-width="8"/>
                <path d="M6 14 L104 38 M114 14 L16 38" stroke="#b45309" stroke-width="5" stroke-linecap="round"/><circle cx="6" cy="14" r="6" fill="#fbbf24"/><circle cx="114" cy="14" r="6" fill="#fbbf24"/></svg></div>
            ${ball('big', '#f472b6')}
            <div class="tap-hint" style="left:90px;top:-40px">👇</div>
        </div>`, x + 290, 190, x + 400, openKnit);
        addObj('<div class="brei-rack bear"><div class="pole"></div><div class="foot"></div><div class="hook"></div></div>', x + 28, 276, x + 350, (node) => breiRackTap(node, 'bear'));
        [['muts', 60, 235], ['trui', 24, 302], ['sjaal', 100, 300]].forEach(([k, ox, oy]) => {
            addObj(`<div class="brei-spot small ${k}" id="breiBearSpot-${k}"></div>`, x + ox, oy, x + 350, () => breiToggle([k], 'bear'));
        });
        // Tap what he wears (or where it belongs) to take it off and put it on again
        let part = 'trui';
        addObj('<div class="brei-bear" id="breiRoomBear"></div>', x + 160, 262, x + 350, (node) => {
            const has = Object.keys(breiSave.bear);
            if (has.length) breiToggle(breiSave.bear[part] ? [part] : has, 'bear');
            else {
                bounceEl(node, 'jump');
                playFreqSweep(300, 500, 0.2, 0.08);
            }
        }).addEventListener('pointerdown', (e) => { if (!state.busy) part = breiBearPart(e); }, true);
        addObj('<div class="brei-rack"><div class="pole"></div><div class="foot"></div><div class="hook"></div></div>', x + 575, 170, x + 520, breiRackTap);
        // Every piece has its own place on the rack
        [['muts', 632, 98], ['trui', 566, 212], ['sjaal', 690, 206]].forEach(([k, ox, oy]) => {
            addObj(`<div class="brei-spot ${k}" id="breiSpot-${k}"></div>`, x + ox, oy, x + 520, () => breiToggle([k]));
        });
        breiRenderRoom();
    }
});

function breiRenderRoom() {
    const b = document.getElementById('breiRoomBear');
    if (b) b.innerHTML = breiBearSVG(breiBearWorn());
    // On the racks hangs what she made; a dashed shape while it is being worn
    ['girl', 'bear'].forEach(who => Object.keys(BREI_ITEMS).forEach(k => {
        const n = breiSpot(k, who);
        if (!n) return;
        const own = breiOwn(who)[k];
        const worn = !!own && breiWears(k, who);
        n.classList.toggle('empty', !own);
        n.classList.toggle('worn', worn);
        n.innerHTML = own ? breiItemSVG(k, worn ? { w: own.w, rows: [] } : own) : '';
    }));
}
function breiSpot(k, who) { return document.getElementById((who === 'bear' ? 'breiBearSpot-' : 'breiSpot-') + k); }
function breiOwn(who) { return who === 'bear' ? breiSave.bear : breiSave.own; }
function breiBearWorn() {
    return Object.fromEntries(Object.entries(breiSave.bear).filter(([k]) => !breiSave.bearOff[k]));
}
// Which piece belongs where you tap on the bear: his head, his neck and the end of the scarf, or his tummy
function breiBearPart(e) {
    const r = document.getElementById('breiRoomBear').getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width * 200, py = (e.clientY - r.top) / r.height * 250;
    if (py < 100) return 'muts';
    return py < 140 || (px > 60 && px < 100 && py < 215) ? 'sjaal' : 'trui';
}
function breiWears(k, who) {
    if (who === 'bear') return !!breiSave.bear[k] && !breiSave.bearOff[k];
    const knit = state.look.knit || {};
    return !!knit[k] && (k !== 'muts' || state.look.hat === 'knit');
}
function breiWear(k, on) {
    const knit = { ...(state.look.knit || {}) };
    if (on) knit[k] = breiSave.own[k]; else delete knit[k];
    state.look.knit = knit;
    if (k === 'muts') state.look.hat = on ? 'knit' : 'crown';
}
// Tap on the rack itself: everything off, or everything on again
function breiRackTap(node, who = 'girl') {
    const own = Object.keys(breiOwn(who));
    if (!own.length) { bounceEl(node, 'wobble'); return; }
    const worn = own.filter(k => breiWears(k, who));
    breiToggle(worn.length ? worn : own, who);
}

// Off = it flies to the rack, on = it flies to the princess or the bear
function breiToggle(keys, who = 'girl') {
    const bear = who === 'bear';
    const wearer = bear ? document.getElementById('breiRoomBear') : princessEl();
    keys.filter(k => breiOwn(who)[k]).forEach(k => {
        const on = !breiWears(k, who);
        const spot = breiSpot(k, who);
        const html = `<div class="brei-flyitem small">${breiItemSVG(k, breiOwn(who)[k])}</div>`;
        if (!bear) breiWear(k, on);
        else if (on) delete breiSave.bearOff[k];
        else breiSave.bearOff[k] = true;
        // It leaves right away, and shows up in the new place when it has landed
        if (on) spot.innerHTML = breiItemSVG(k, { w: BREI_ITEMS[k].w, rows: [] });
        else if (bear) wearer.innerHTML = breiBearSVG(breiBearWorn());
        else applyLook();
        playFreqSweep(on ? 400 : 900, on ? 900 : 400, 0.25, 0.08);
        ovFly(playfield, on ? spot : wearer, on ? wearer : spot, html, 450).then(() => {
            applyLook();
            breiRenderRoom();
            bounceEl(spot, 'wobble');
            if (!on) return;
            if (bear) bounceEl(wearer, 'jump'); else burst(state.x, 300, 24);
        });
    });
    if (bear) breiStore(); else saveLook();
}

/* ─────────── Breien (overlay) ─────────── */
const breiEl = document.getElementById('breiOv');
const breiStage = document.getElementById('breiStage');
let knitOpen = false;
registerOverlay(() => knitOpen, closeKnit);
// cur = the row on the needles (one char per stitch, '.' = not knitted yet), k = stitches done in it
const brei = { item: 'sjaal', wool: '1', rows: [], cur: [], k: 0, pic: null, drop: null, sinceDrop: 0, done: false,
    finger: null, ax: 0, ay: 0, axis: '', dir: 0, swung: false, geo: null, poke: 0 };

const breiDef = () => BREI_ITEMS[brei.item];
// Rows go to and fro, so the needles never have to jump
const breiCol = (k) => (brei.rows.length % 2 ? k : breiDef().w - 1 - k);

function breiLoad(item) {
    const { w } = BREI_ITEMS[item];
    const p = breiSave.wip[item];
    Object.assign(brei, { item, rows: p ? p.rows.slice() : [brei.wool.repeat(w)], cur: Array(w).fill('.'), k: 0, pic: null, drop: null, sinceDrop: 0, done: false, piece: null });
    breiEl.classList.remove('fin', 'given');
    breiRenderPanel();
    breiLayout();
}

function breiKeep() {
    breiSave.wip[brei.item] = { w: breiDef().w, rows: brei.rows.slice() };
    breiStore();
}

function breiLayout() {
    const W = breiStage.clientWidth, H = breiStage.clientHeight;
    if (!W || !H) return;
    const { w } = breiDef();
    const sw = Math.min(48, (W - 130) / w);
    brei.geo = { W, H, sw, sh: sw * 0.8, x0: (W - sw * w) / 2, y0: H * 0.3 };
    const cv = document.getElementById('breiFab');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    cv.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    document.getElementById('breiTools').setAttribute('viewBox', `0 0 ${W} ${H}`);
    breiDraw();
}

function breiDraw() {
    if (!brei.geo) return;
    const { W, H, sw, sh, x0, y0 } = brei.geo;
    const { w } = breiDef();
    const g = document.getElementById('breiFab').getContext('2d');
    g.clearRect(0, 0, W, H);
    const top = brei.rows.length - 1;
    const loop = (c, y, color) => {
        g.strokeStyle = color;
        g.lineWidth = sw * 0.2;
        g.beginPath();
        g.ellipse(x0 + (c + 0.5) * sw, y, sw * 0.24, sh * 0.5, 0, 0, Math.PI * 2);
        g.stroke();
    };
    for (let r = top; r >= 0; r--) {
        const y = y0 + sh * (1 + top - r);
        if (y > H) break;
        [...brei.rows[r]].forEach((ch, c) => {
            const color = breiColor(ch, r);
            const x = x0 + c * sw;
            if (brei.drop && brei.drop.r === r && brei.drop.c === c) {
                g.fillStyle = 'rgba(120,53,15,0.35)';
                g.beginPath();
                g.ellipse(x + sw / 2, y + sh / 2, sw * 0.4, sh * 0.5, 0, 0, Math.PI * 2);
                g.fill();
                return;
            }
            g.fillStyle = color;
            g.fillRect(x - 0.5, y - 0.5, sw + 1, sh + 1);
            g.fillStyle = 'rgba(0,0,0,0.16)';
            g.fillRect(x - 0.5, y - 0.5, sw + 1, sh + 1);
            breiStitch(g, x, y, sw, sh, color);
        });
    }
    // Loops: old ones still waiting, new ones on the other needle
    for (let c = 0; c < w; c++) {
        const ch = brei.cur[c];
        if (ch === '.') loop(c, y0 + sh * 0.7, breiColor(brei.rows[top][c], top));
        else {
            const color = breiColor(ch, top + 1);
            breiStitch(g, x0 + c * sw, y0, sw, sh, color);
            loop(c, y0 - sh * 0.3, color);
        }
    }
    breiDrawNeedles();
    const d = document.getElementById('breiDrop');
    d.classList.toggle('show', !!brei.drop);
    if (brei.drop) {
        d.style.left = x0 + (brei.drop.c + 0.5) * sw + 'px';
        d.style.top = y0 + sh * (1.5 + top - brei.drop.r) + 'px';
        d.style.setProperty('--c', breiColor(brei.rows[brei.drop.r][brei.drop.c], brei.drop.r));
    }
}

function breiDrawNeedles() {
    const { W, H, sw, sh, x0, y0 } = brei.geo;
    const { w } = breiDef();
    const right = brei.rows.length % 2 === 1;       // knitting from left to right
    const c = breiCol(Math.min(brei.k, w - 1));
    const x = x0 + (c + 0.5) * sw;
    // The old needle holds the waiting loops (ahead), the new one the finished loops (behind)
    const old = document.getElementById('breiN1'), neu = document.getElementById('breiN2');
    const dir = right ? 1 : -1;
    const poke = brei.poke % 2 ? 6 : -6;
    old.style.transform = `translate(${x - dir * 16}px, ${y0 + sh * 0.62}px) rotate(${right ? -3 : 183}deg)`;
    neu.style.transform = `translate(${x + dir * 26}px, ${y0 - sh * 0.1 + poke}px) rotate(${right ? 180 + 12 + poke : -12 - poke}deg)`;
    // The wool runs from the needles to the ball
    const color = breiColor(brei.wool, brei.rows.length);
    const bx = W - 62, by = H - 56;
    const yarn = document.getElementById('breiYarn');
    yarn.setAttribute('d', `M${x} ${y0} C${x + 60} ${y0 - 90} ${W - 20} ${y0 - 60} ${W - 40} ${H * 0.55} S${bx + 30} ${by - 60} ${bx} ${by - 20}`);
    yarn.setAttribute('stroke', color);
    const ball = document.getElementById('breiBall');
    ball.style.setProperty('--c', color);
    ball.style.rotate = brei.poke * 14 + 'deg';
}

// The colour of the next stitch: the wool, or the picture that is being knitted in
function breiNext(c) {
    if (!brei.pic) return brei.wool;
    const rows = BREI_PICS[brei.pic.id].rows;
    const r = rows.length - 1 - (brei.rows.length - brei.pic.from);
    const off = Math.floor((breiDef().w - rows[0].length) / 2);
    if (r < 0 || r >= rows.length || rows[r][c - off] !== 'x') return brei.wool;
    return brei.pic.color;
}

function breiKnit() {
    if (brei.done || !brei.geo) return;
    const { w, h } = breiDef();
    const c = breiCol(brei.k);
    brei.cur[c] = breiNext(c);
    brei.k++;
    brei.poke++;
    brei.sinceDrop++;
    // Tick, tick: wooden needles
    playTone(brei.poke % 2 ? 1500 : 1150, 0.03, 0.07, 'triangle');
    if (brei.k === w) breiRowDone(h);
    else if (!brei.drop && brei.sinceDrop > 25 && brei.rows.length > 2 && Math.random() < 0.06) {
        // Oops, a stitch fell off, a bit below the needles
        brei.sinceDrop = 0;
        brei.drop = { r: brei.rows.length - 1 - Math.floor(Math.random() * 2), c: 1 + Math.floor(Math.random() * (w - 2)) };
        playFreqSweep(700, 250, 0.25, 0.07);
    }
    breiDraw();
}

function breiRowDone(h) {
    brei.rows.push(brei.cur.join(''));
    brei.cur = Array(breiDef().w).fill('.');
    brei.k = 0;
    if (brei.pic && brei.rows.length >= brei.pic.from + BREI_PICS[brei.pic.id].rows.length) {
        brei.pic = null;
        ovCheer(breiEl, breiStage, ['✨', '💖']);
    }
    playTone(BREI_NOTES[brei.rows.length % BREI_NOTES.length], 0.16, 0.08, 'sine');
    // The knitting slides down one row
    const cv = document.getElementById('breiFab');
    cv.classList.remove('row');
    void cv.offsetWidth;
    cv.style.setProperty('--sh', -brei.geo.sh + 'px');
    cv.classList.add('row');
    if (brei.rows.length >= h) { breiFinish(); return; }
    breiKeep();
    breiRenderPanel();
}

function breiUnravel() {
    if (brei.done) return;
    // First the stitches of this row, then a whole row
    if (brei.k) {
        brei.cur.fill('.');
        brei.k = 0;
    } else if (brei.rows.length > 1) brei.rows.pop();
    else return;
    if (brei.pic) brei.pic = null;
    brei.drop = null;
    playFreqSweep(900, 300, 0.3, 0.07);
    breiKeep();
    breiRenderPanel();
    breiDraw();
}

function breiPickPic(id) {
    if (brei.done) return;
    if (brei.pic && brei.pic.id === id) brei.pic = null;
    else {
        const from = brei.rows.length + (brei.k ? 1 : 0);
        if (from + BREI_PICS[id].rows.length > breiDef().h) {
            // Not enough rows left for it
            bounceEl(breiEl.querySelector(`[data-pic="${id}"]`), 'nope');
            playTone(200, 0.1, 0.07, 'triangle');
            return;
        }
        brei.pic = { id, from, color: brei.wool === 'b' ? '1' : 'b' };
    }
    playPop();
    breiRenderPanel();
}

function breiRenderPanel() {
    document.getElementById('breiCount').textContent = `🧶 ${breiSave.n}`;
    document.getElementById('breiWool').innerHTML = Object.entries(BREI_WOOL).map(([k, c]) =>
        `<button class="brei-ball${k === 'r' ? ' rainbow' : ''}${k === brei.wool ? ' sel' : ''}" data-wool="${k}" style="--c:${c === 'rainbow' ? '#f472b6' : c}" aria-label="Wol"></button>`).join('');
    document.getElementById('breiItems').innerHTML = Object.entries(BREI_ITEMS).map(([k, d]) =>
        `<button class="tool-btn${k === brei.item ? ' sel' : ''}" data-item="${k}" aria-label="${d.name}">${d.icon}</button>`).join('');
    document.getElementById('breiPics').innerHTML = Object.entries(BREI_PICS).map(([k, d]) =>
        `<button class="tool-btn${brei.pic && brei.pic.id === k ? ' sel' : ''}" data-pic="${k}">${d.icon}</button>`).join('');
    document.getElementById('breiPreview').innerHTML = breiItemSVG(brei.item, { w: breiDef().w, rows: brei.rows });
}

/* Klaar! Voor wie is het? */
function breiFinish() {
    brei.done = true;
    brei.finger = null;
    brei.drop = null;
    brei.piece = { w: breiDef().w, rows: brei.rows.slice() };
    delete breiSave.wip[brei.item];
    breiSave.n++;
    breiStore();
    breiRenderPanel();
    document.getElementById('breiFinItem').innerHTML = breiItemSVG(brei.item, brei.piece);
    document.getElementById('breiGirl').innerHTML = princessSVG('brg');
    document.getElementById('breiBear').innerHTML = breiBearSVG(breiBearWorn());
    applyLook();
    playWin();
    const piece = brei.piece;
    setTimeout(() => {
        if (!knitOpen || brei.piece !== piece) return;
        breiEl.classList.add('fin');
        ovCheer(breiEl, document.getElementById('breiFinItem'), ['🧶', '✨', '⭐', '💖']);
    }, 500);
}

function breiGive(who) {
    if (!breiEl.classList.contains('fin') || breiEl.classList.contains('given')) return;
    breiEl.classList.add('given');
    const { item, piece } = brei;
    const node = document.getElementById(who === 'bear' ? 'breiBear' : 'breiGirl');
    // Saved right away, also when she closes the room while it is still flying
    if (who === 'bear') {
        breiSave.bear[item] = piece;
        delete breiSave.bearOff[item];
    } else {
        breiSave.own[item] = piece;
        breiWear(item, true);
        saveLook();
    }
    breiStore();
    playFreqSweep(500, 1200, 0.4, 0.08);
    ovFly(breiEl, document.getElementById('breiFinItem'), node, `<div class="brei-flyitem">${breiItemSVG(item, piece)}</div>`, 700).then(() => {
        applyLook();
        breiRenderRoom();
        if (!knitOpen || brei.piece !== piece) return;
        if (who === 'bear') node.innerHTML = breiBearSVG(breiBearWorn());
        bounceEl(node, 'jump');
        ovCheer(breiEl, node);
        playCorrect();
    });
}

/* Vegen: elke keer dat je vinger omkeert is een steek; een tik ook */
breiStage.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (brei.done || brei.finger !== null) return;
    breiTouch(e, false);
});
function breiTouch(e, swung) {
    Object.assign(brei, { finger: e.pointerId, ax: e.clientX, ay: e.clientY, axis: '', dir: 0, swung });
}
window.addEventListener('pointermove', (e) => {
    if (!knitOpen || brei.finger !== e.pointerId || brei.done) return;
    const dx = e.clientX - brei.ax, dy = e.clientY - brei.ay;
    if (!brei.axis) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
        brei.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
    }
    const d = brei.axis === 'x' ? dx : dy;
    if (brei.dir && Math.sign(d) === brei.dir) {
        brei.ax = e.clientX;
        brei.ay = e.clientY;
    } else if (Math.abs(d) >= 26) {
        brei.dir = Math.sign(d);
        brei.ax = e.clientX;
        brei.ay = e.clientY;
        brei.swung = true;
        breiKnit();
    }
});
function breiLift(e) {
    if (brei.finger !== e.pointerId) return;
    brei.finger = null;
    if (knitOpen && !brei.swung && e.type === 'pointerup') breiKnit();
}
window.addEventListener('pointerup', breiLift);
window.addEventListener('pointercancel', breiLift);

document.getElementById('breiDrop').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (!brei.drop) return;
    ovCheer(breiEl, e.currentTarget, ['✨', '⭐']);
    brei.drop = null;
    playFreqSweep(500, 1300, 0.2, 0.08);
    breiDraw();
    // The same finger can go on knitting without lifting (but the tap itself is not a stitch)
    if (!brei.done && brei.finger === null) breiTouch(e, true);
});

breiEl.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    const b = e.target.closest('[data-wool], [data-item], [data-pic]');
    if (!b) return;
    if (b.dataset.pic) { breiPickPic(b.dataset.pic); return; }
    playPop();
    if (b.dataset.item) { breiLoad(b.dataset.item); return; }
    brei.wool = b.dataset.wool;
    if (brei.pic) brei.pic.color = brei.wool === 'b' ? '1' : 'b';
    // Nothing knitted yet: the first row gets the new colour too
    if (!brei.done && brei.rows.length === 1 && !brei.k) brei.rows = [brei.wool.repeat(breiDef().w)];
    breiRenderPanel();
    if (!brei.done) breiDraw();
});

function openKnit() {
    knitOpen = true;
    breiEl.classList.add('open');
    breiLoad(brei.item);
    dragHint(breiStage);
    playMusicBox();
}

function closeKnit() {
    knitOpen = false;
    if (brei.piece && !breiEl.classList.contains('given')) {
        // Finished, but not given to anyone yet: it goes on the rack
        if (breiWears(brei.item)) { breiWear(brei.item, false); applyLook(); saveLook(); }
        breiSave.own[brei.item] = brei.piece;
        breiStore();
    }
    brei.finger = null;
    brei.piece = null;
    breiEl.classList.remove('open');
    breiRenderRoom();
    burst(state.x, 320, 30);
    playSparkleSound();
}

[['breiUndo', breiUnravel], ['breiClose', closeKnit],
    ['breiGirl', () => breiGive('girl')], ['breiBear', () => breiGive('bear')],
    ['breiAgain', () => { playPop(); breiLoad(brei.item); }]].forEach(([id, fn]) => {
    document.getElementById(id).addEventListener('pointerdown', (e) => { e.stopPropagation(); fn(); });
});
window.addEventListener('resize', () => { if (knitOpen && !brei.done) breiLayout(); });
