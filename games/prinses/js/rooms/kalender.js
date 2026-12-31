/* 📅 Noors eigen kalender aan de muur van de slaapkamer: de echte datum in een maandweergave, met stickers om op
   dagen te plakken. Tik een sticker aan en tik dan op een dag (of sleep hem erheen); de sticker blijft gekozen,
   dus "school" zit zo op een hele rij dagen. Weghalen: sleep hem van het blad af, of tik nog eens met dezelfde sticker.
   Op feestdagen (Sinterklaas, Kerst, Oud en Nieuw, Pasen) staat de sticker al heel licht voorgedrukt (kalPrinted).
   Wat waar plakt staat per dag in noor-prinses-kalender: { "2026-12-31": ["nieuwjaar"] }. */
const KAL_KEY = 'noor-prinses-kalender';
const KAL_MAX = 4;                // stickers on one day; one more and the oldest makes room
const KAL_RANGE = 12;             // months you can turn back or ahead from today
const KAL_DAYS = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];
// Per month: name, picture, colour of the page
const KAL_MONTHS = [
    ['januari', '⛄', '#3b82f6'], ['februari', '❄️', '#0891b2'], ['maart', '🌷', '#db2777'], ['april', '🐥', '#ca8a04'],
    ['mei', '🌼', '#16a34a'], ['juni', '🍓', '#e11d48'], ['juli', '🍉', '#059669'], ['augustus', '🌻', '#d97706'],
    ['september', '🍎', '#dc2626'], ['oktober', '🍂', '#c2410c'], ['november', '🍄', '#9333ea'], ['december', '⭐', '#b91c1c']
];

const kalPair = (a, b) => `<svg viewBox="0 0 40 40"><text x="13" y="27" font-size="21" text-anchor="middle">${a}</text><text x="27.5" y="33" font-size="21" text-anchor="middle">${b}</text></svg>`;
const KAL_MITRE = `<svg viewBox="0 0 40 40"><path d="M8 34 Q6 18 20 4 Q34 18 32 34 Z" fill="#dc2626" stroke="#991b1b" stroke-width="1"/>
    <path d="M20 9 V28 M14 18 H26" stroke="#fcd34d" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M7.6 30 Q20 35 32.4 30 L32 36 Q20 40 8 36 Z" fill="#fcd34d" stroke="#d97706" stroke-width="0.8"/></svg>`;
const KAL_BLOCKS = `<svg viewBox="0 0 40 40">${[['B', 12, 4, '#ef4444'], ['S', 3, 21, '#3b82f6'], ['O', 21, 21, '#22c55e']].map(([l, x, y, c]) =>
    `<rect x="${x}" y="${y}" width="16" height="16" rx="3" fill="${c}"/><rect x="${x + 1.5}" y="${y + 1.5}" width="13" height="4" rx="2" fill="#fff" opacity=".35"/>
    <text x="${x + 8}" y="${y + 12.8}" font-size="12.5" text-anchor="middle" fill="#fff" font-family="'Fredoka One', sans-serif">${l}</text>`).join('')}</svg>`;
// key: [picture, name, colour of the sticker]
const KAL_STICKERS = {
    verjaardag: ['🎂', 'Verjaardag', '#fbcfe8'], feestje: ['🎈', 'Feestje', '#fecaca'], sinterklaas: [KAL_MITRE, 'Sinterklaas', '#fef3c7'],
    kerst: ['🎄', 'Kerst', '#fee2e2'], nieuwjaar: ['🎆', 'Oud en Nieuw', '#c7d2fe'], pasen: ['🐣', 'Pasen', '#fef08a'],
    school: ['🏫', 'School', '#bae6fd'], bso: [KAL_BLOCKS, 'BSO', '#ffedd5'], opaoma: [kalPair('👵', '👴'), 'Opa en oma', '#ddd6fe'],
    papamama: [kalPair('👩', '👨'), 'Mama en papa', '#fbcfe8'], spelen: ['👧', 'Samen spelen', '#bbf7d0'], logeren: ['🛏️', 'Logeren', '#c7d2fe'],
    zwemmen: ['🏊‍♀️', 'Zwemmen', '#a5f3fc'], uitje: ['🦁', 'Uitje', '#fed7aa'], vakantie: ['⛱️', 'Vakantie', '#fef08a'],
    dokter: ['🩺', 'Dokter', '#d1fae5'], thuis: ['🏠', 'Thuis', '#fde68a'], hartje: ['💖', 'Leuk!', '#fce7f3']
};

let kalStuck = {};                // "2026-12-31" -> [sticker keys], oldest first
try {
    const d = JSON.parse(localStorage.getItem(KAL_KEY));
    if (d && typeof d === 'object') Object.keys(d).forEach(k => {
        const list = /^\d{4}-\d\d-\d\d$/.test(k) && Array.isArray(d[k]) ? d[k].filter(s => Object.hasOwn(KAL_STICKERS, s)).slice(-KAL_MAX) : [];
        if (list.length) kalStuck[k] = list;
    });
} catch (e) {}

function saveKal() {
    try { localStorage.setItem(KAL_KEY, JSON.stringify(kalStuck)); } catch (e) {}
}

/* ─────────── Datums (altijd de echte, plaatselijke tijd) ─────────── */
function kalDate(y, m, d) { return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`; }
function kalToday() {
    const n = new Date();
    return { y: n.getFullYear(), m: n.getMonth(), d: n.getDate(), wd: (n.getDay() + 6) % 7, key: kalDate(n.getFullYear(), n.getMonth(), n.getDate()) };
}
// Weekday of the 1st (0 = Monday) and number of days
function kalMonth(y, m) { return { first: (new Date(y, m, 1).getDay() + 6) % 7, days: new Date(y, m + 1, 0).getDate() }; }

function kalEaster(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100;
    const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
    const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7;
    const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
    return new Date(y, Math.floor(n / 31) - 1, n % 31 + 1);
}
// Holidays of a year that are printed on the page: date -> sticker
function kalPrinted(y) {
    const e = kalEaster(y);
    const e2 = new Date(y, e.getMonth(), e.getDate() + 1);
    return {
        [kalDate(y, 0, 1)]: 'nieuwjaar', [kalDate(y, 11, 31)]: 'nieuwjaar', [kalDate(y, 11, 5)]: 'sinterklaas',
        [kalDate(y, 11, 25)]: 'kerst', [kalDate(y, 11, 26)]: 'kerst',
        [kalDate(y, e.getMonth(), e.getDate())]: 'pasen', [kalDate(y, e2.getMonth(), e2.getDate())]: 'pasen'
    };
}

function kalSticker(key, cls = '') {
    const [pic, , color] = KAL_STICKERS[key];
    return `<span class="kal-st ${cls}" data-s="${key}" style="--c:${color}"><i>${pic}</i></span>`;
}

/* ─────────── Aan de muur ─────────── */
function buildWallCalendar(x) {
    addObj(`<div class="kal-wall"><div class="kw-nail"></div><div class="kw-page" id="kalWall"></div>
        <div class="tap-hint" style="top:36px;left:-26px;rotate:-90deg">👇</div></div>`, x + 206, 66, x + 300, openCalendar);
    renderWallCalendar();
}

function renderWallCalendar() {
    const node = document.getElementById('kalWall');
    if (!node) return;
    const t = kalToday();
    const { first, days } = kalMonth(t.y, t.m);
    // What is on today shows big under the number
    const now = (kalStuck[t.key] || []).slice(-2).map(s => kalSticker(s)).join('');
    let cells = '';
    for (let i = 0; i < first; i++) cells += '<span></span>';
    for (let d = 1; d <= days; d++) {
        const st = kalStuck[kalDate(t.y, t.m, d)];
        cells += `<span class="d${d === t.d ? ' now' : ''}">${st ? kalSticker(st[st.length - 1]) : d}</span>`;
    }
    node.style.setProperty('--m', KAL_MONTHS[t.m][2]);
    node.innerHTML = `<div class="kw-today"><b>${KAL_DAYS[t.wd]}</b><strong>${t.d}</strong>${now ? `<div class="kw-now">${now}</div>` : ''}</div>
        <div class="kw-month"><b>${KAL_MONTHS[t.m][0]}</b><div class="kw-grid">${cells}</div></div>`;
}

/* ─────────── Kalender (overlay) ─────────── */
const kalEl = document.getElementById('kalOv');
const kalPage = document.getElementById('kalPage');
const kalGrid = document.getElementById('kalGrid');
const kalTray = document.getElementById('kalTray');
let kalOpen = false;
registerOverlay(() => kalOpen, closeCalendar);
const kal = { y: 0, m: 0, today: '', sel: null, drag: null, lastTap: { key: '', t: 0 } };

kalTray.innerHTML = Object.keys(KAL_STICKERS).map(k =>
    `<button class="kal-pick" data-k="${k}">${kalSticker(k)}<small>${KAL_STICKERS[k][1]}</small></button>`).join('');

// How many months the open page is from this month
function kalOffset() {
    const t = kalToday();
    return (kal.y - t.y) * 12 + kal.m - t.m;
}

function kalDayInner(key, d, printed) {
    const st = kalStuck[key] || [];
    const ghost = printed[key] && !st.includes(printed[key]) && !st.length ? kalSticker(printed[key], 'ghost') : '';
    return `<b>${d}</b><div class="kal-sts n${st.length || 1}">${st.map(s => kalSticker(s)).join('') || ghost}</div>`;
}

function renderCalendar() {
    const t = kalToday();
    kal.today = t.key;
    const { first, days } = kalMonth(kal.y, kal.m);
    const printed = kalPrinted(kal.y);
    const [name, pic, color] = KAL_MONTHS[kal.m];
    kalPage.style.setProperty('--m', color);
    document.getElementById('kalTitle').innerHTML = `<span>${pic}</span> ${name} <small>${kal.y}</small> <span>${pic}</span>`;
    let html = KAL_DAYS.map((d, i) => `<div class="kal-wd${i > 4 ? ' we' : ''}">${d.slice(0, 2)}</div>`).join('');
    for (let i = 0; i < first; i++) html += '<div class="kal-blank"></div>';
    for (let d = 1; d <= days; d++) {
        const key = kalDate(kal.y, kal.m, d);
        const cls = (key === t.key ? ' now' : key < t.key ? ' past' : '') + ((first + d - 1) % 7 > 4 ? ' we' : '');
        html += `<div class="kal-day${cls}" data-key="${key}" data-d="${d}">${kalDayInner(key, d, printed)}</div>`;
    }
    const rows = Math.ceil((first + days) / 7);
    for (let i = first + days; i < rows * 7; i++) html += '<div class="kal-blank"></div>';
    kalGrid.style.setProperty('--rows', rows);
    kalGrid.innerHTML = html;
    const off = kalOffset();
    document.getElementById('kalPrev').classList.toggle('off', off <= -KAL_RANGE);
    document.getElementById('kalNext').classList.toggle('off', off >= KAL_RANGE);
    const leaf = document.getElementById('kalLeaf');
    leaf.innerHTML = `<b>${KAL_DAYS[t.wd]}</b><strong>${t.d}</strong><small>${KAL_MONTHS[t.m][0]}</small>`;
    leaf.classList.toggle('away', off !== 0);
}

function kalCell(key) { return kalGrid.querySelector(`[data-key="${key}"]`); }

function kalRedrawDay(key) {
    const cell = kalCell(key);
    if (cell) cell.innerHTML = kalDayInner(key, +cell.dataset.d, kalPrinted(+key.slice(0, 4)));
    renderWallCalendar();
}

function kalTurn(step) {
    const off = kalOffset() + step;
    if (!step || Math.abs(off) > KAL_RANGE) { bounceEl(kalPage, 'nope'); return; }
    const d = new Date(kal.y, kal.m + step, 1);
    kal.y = d.getFullYear();
    kal.m = d.getMonth();
    renderCalendar();
    kalPage.classList.remove('turn-n', 'turn-p');
    void kalPage.offsetWidth;
    kalPage.classList.add(step > 0 ? 'turn-n' : 'turn-p');
    playFreqSweep(900, 1300, 0.12, 0.08);
}

// Greet today: whatever is stuck there gets a little party
function kalShowToday() {
    const cell = kalCell(kal.today);
    if (!cell) return;
    bounceEl(cell, 'pulse');
    const st = kalStuck[kal.today];
    if (st) ovCheer(kalEl, cell, [...st.map(s => KAL_STICKERS[s][0]).filter(p => !p.startsWith('<')), '✨', '💖']);
}

function kalSelect(key) {
    kal.sel = key;
    kalTray.querySelectorAll('.kal-pick').forEach(b => b.classList.toggle('sel', b.dataset.k === key));
}

function kalStick(key, s) {
    const list = (kalStuck[key] || []).filter(k => k !== s);
    list.push(s);
    kalStuck[key] = list.slice(-KAL_MAX);
    saveKal();
    kalRedrawDay(key);
    const cell = kalCell(key);
    const node = cell.querySelector(`.kal-st[data-s="${s}"]`);
    node.classList.add('fresh');
    ovCheer(kalEl, cell, ['✨', '⭐', '💖']);
    playPop();
    const n = Object.keys(KAL_STICKERS).indexOf(s);
    [0, 4, 7].forEach((h, i) => setTimeout(() => playTone(440 * 2 ** (((n % 6) * 2 + h) / 12), 0.16, 0.09, 'triangle'), 60 + i * 80));
}

function kalPeel(key, s) {
    const list = (kalStuck[key] || []).filter(k => k !== s);
    if (list.length) kalStuck[key] = list; else delete kalStuck[key];
    saveKal();
    kalRedrawDay(key);
    playFreqSweep(700, 300, 0.18, 0.1);
}

// A loose sticker tumbles off the page
function kalFall(s, x, y) {
    const o = kalEl.getBoundingClientRect();
    const f = el(kalSticker(s, 'kal-fall'));
    f.style.left = x - o.left + 'px';
    f.style.top = y - o.top + 'px';
    kalEl.appendChild(f);
    setTimeout(() => f.remove(), 700);
}

function kalTapDay(cell) {
    const key = cell.dataset.key;
    const now = performance.now();
    // Little fingers tap twice: the second tap must not take the sticker off again
    if (kal.lastTap.key === key && now - kal.lastTap.t < 700) return;
    kal.lastTap = { key, t: now };
    if (!kal.sel) {
        bounceEl(cell, 'jump');
        bounceEl(kalTray, 'pulse');
        playTone(660, 0.1, 0.08, 'sine');
        return;
    }
    if ((kalStuck[key] || []).includes(kal.sel)) {
        const r = cell.getBoundingClientRect();
        kalPeel(key, kal.sel);
        kalFall(kal.sel, r.left + r.width / 2, r.top + r.height / 2);
    } else kalStick(key, kal.sel);
}

/* Dragging: from the tray to a day, from day to day, or off the page. Without moving it is just a tap. */
function kalUnder(e) {
    const n = document.elementFromPoint(e.clientX, e.clientY);
    return { day: n && n.closest('.kal-day'), page: !!(n && n.closest('.kal-page')) };
}

function kalMoveGhost(e) {
    const g = kal.drag;
    const o = kalEl.getBoundingClientRect();
    g.ghost.style.left = e.clientX - o.left + 'px';
    g.ghost.style.top = e.clientY - o.top + 'px';
    const { day } = kalUnder(e);
    if (day === g.over) return;
    if (g.over) g.over.classList.remove('over');
    if (day) day.classList.add('over');
    g.over = day;
}

function kalDragEnd() {
    const g = kal.drag;
    kal.drag = null;
    if (!g) return null;
    if (g.ghost) g.ghost.remove();
    if (g.over) g.over.classList.remove('over');
    if (g.node) g.node.classList.remove('lifted');
    return g;
}

kalEl.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (kal.drag) return;
    const pick = e.target.closest('.kal-pick');
    const day = e.target.closest('.kal-day');
    if (!pick && !day) return;
    const node = day && e.target.closest('.kal-st:not(.ghost)');
    if (pick) {
        kalSelect(pick.dataset.k);
        bounceEl(pick, 'jump');
        playTone(900, 0.06, 0.08, 'sine');
    }
    kal.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, s: pick ? pick.dataset.k : node && node.dataset.s, from: day && day.dataset.key, day, node, ghost: null, over: null };
});
window.addEventListener('pointermove', (e) => {
    const g = kal.drag;
    if (!g || g.id !== e.pointerId || !g.s) return;
    if (!g.ghost) {
        if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 14) return;
        g.ghost = el(kalSticker(g.s, 'kal-ghost'));
        kalEl.appendChild(g.ghost);
        if (g.node) g.node.classList.add('lifted');
    }
    kalMoveGhost(e);
});
window.addEventListener('pointerup', (e) => {
    if (!kal.drag || kal.drag.id !== e.pointerId) return;
    const g = kalDragEnd();
    if (!g.ghost) {
        if (g.day) kalTapDay(g.day);
        return;
    }
    const { day, page } = kalUnder(e);
    if (day) {
        if (g.from === day.dataset.key) return;
        if (g.from) kalPeel(g.from, g.s);
        kalStick(day.dataset.key, g.s);
    } else if (g.from && !page) {
        kalPeel(g.from, g.s);
        kalFall(g.s, e.clientX, e.clientY);
    }
});
window.addEventListener('pointercancel', (e) => { if (kal.drag && kal.drag.id === e.pointerId) kalDragEnd(); });

document.getElementById('kalPrev').addEventListener('pointerdown', () => kalTurn(-1));
document.getElementById('kalNext').addEventListener('pointerdown', () => kalTurn(1));
// The tear-off leaf brings you back to today
document.getElementById('kalLeaf').addEventListener('pointerdown', () => {
    const off = kalOffset();
    if (off) kalTurn(-off);
    kalShowToday();
    playSparkleSound();
});
document.getElementById('kalClose').addEventListener('pointerdown', (e) => { e.stopPropagation(); closeCalendar(); });

function openCalendar() {
    const t = kalToday();
    kal.y = t.y;
    kal.m = t.m;
    kalOpen = true;
    kalSelect(null);
    kalEl.classList.add('open');
    renderCalendar();
    playMusicBox();
    setTimeout(() => { if (kalOpen) kalShowToday(); }, 500);
}

function closeCalendar() {
    kalDragEnd();
    kalOpen = false;
    kalEl.classList.remove('open');
    twirl();
    _playWhoosh();
}

// A new day: past midnight, or the iPad wakes up with the game still open
let kalSeen = kalToday().key;
function kalCheckDay() {
    const now = kalToday().key;
    if (now === kalSeen || kal.drag) return;
    kalSeen = now;
    renderWallCalendar();
    if (kalOpen) renderCalendar();
}
setInterval(kalCheckDay, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) kalCheckDay(); });
