/* 🎁 Sinterklaaskamer: schoen zetten bij de open haard (iets lekkers voor het paard erin, liedje zingen,
   gaan slapen; 's nachts loopt het paard over het dak en valt er een cadeautje door de schoorsteen;
   's ochtends uitpakken). Verder: pepernoten strooien, de stoomboot in het raam laten toeteren,
   de zak van Sinterklaas en een schilderij van de Sint. Aantal keer en de laatste cadeautjes (op de
   schoorsteenmantel) in noor-prinses-sinterklaas. */
const SK_KEY = 'noor-prinses-sinterklaas';
const SK_KEEP = 5;
const SK_TREATS = [
    { k: 'wortel', icon: '🥕' },
    { k: 'hooi', icon: '🌾' },
    { k: 'appel', icon: '🍏' },
    { k: 'tekening', icon: '🎨' }
];
// The first gift is always the chocolate letter N (for Noor)
const SK_GIFTS = [
    { k: 'letter', name: 'Een chocoladeletter!', html: '<span class="sk-letter">N</span>' },
    { k: 'marsepein', name: 'Een marsepeinen varkentje!', html: '<span class="sk-gift-emoji sk-marzipan">🐷</span>' },
    { k: 'knuffel', name: 'Een knuffel!', html: '<span class="sk-gift-emoji">🧸</span>' },
    { k: 'pepernoten', name: 'Pepernoten!', html: '<span class="sk-gift-emoji">🍪</span>' },
    { k: 'potloden', name: 'Kleurpotloden!', html: '<span class="sk-gift-emoji">🖍️</span>' },
    { k: 'boek', name: 'Een boekje!', html: '<span class="sk-gift-emoji">📚</span>' },
    { k: 'paardje', name: 'Een speelgoedpaardje!', html: '<span class="sk-gift-emoji">🐴</span>' },
    { k: 'jojo', name: 'Een jojo!', html: '<span class="sk-gift-emoji">🪀</span>' },
    { k: 'toeter', name: 'Een toeter!', html: '<span class="sk-gift-emoji">🎺</span>' },
    { k: 'chocomunt', name: 'Chocolademuntjes!', html: '<span class="sk-gift-emoji">🪙</span>' }
];
const skGift = (k) => SK_GIFTS.find(g => g.k === k) || SK_GIFTS[0];

let skSaved = { n: 0, gifts: [] };
try {
    const s = JSON.parse(localStorage.getItem(SK_KEY));
    if (s && typeof s === 'object') {
        skSaved.n = Number.isFinite(s.n) ? s.n : 0;
        if (Array.isArray(s.gifts)) skSaved.gifts = s.gifts.filter(g => typeof g === 'string').slice(-SK_KEEP);
    }
} catch (e) {}

function skMantelHTML() {
    return skSaved.gifts.map(k => `<span class="g">${skGift(k).html}</span>`).join('');
}

function skSintSVG() {
    return `<svg viewBox="0 0 120 150" class="sk-sint">
        <rect width="120" height="150" fill="#fde68a"/>
        <path d="M10 150 Q14 112 60 104 Q106 112 110 150Z" fill="#dc2626"/>
        <path d="M54 108 h12 v42 h-12z" fill="#fbbf24"/>
        <path d="M36 28 Q60 -6 84 28 L80 56 L40 56Z" fill="#dc2626"/>
        <path d="M38 52 h44 v8 h-44z" fill="#fbbf24"/>
        <path d="M57 22 h6 v26 h-6z M50 31 h20 v6 h-20z" fill="#fbbf24"/>
        <ellipse cx="60" cy="72" rx="20" ry="18" fill="#fcd9b6"/>
        <path d="M36 70 Q34 112 60 122 Q86 112 84 70 Q76 90 60 90 Q44 90 36 70Z" fill="#fff"/>
        <path d="M48 86 Q54 80 60 86 Q66 80 72 86 Q66 92 60 88 Q54 92 48 86Z" fill="#f1f5f9"/>
        <circle cx="52" cy="70" r="2.6" fill="#1e293b"/>
        <circle cx="68" cy="70" r="2.6" fill="#1e293b" class="eye-r"/>
        <circle cx="60" cy="78" r="3.2" fill="#fca5a5"/>
        <path d="M44 63 q8 -5 14 0 M62 63 q8 -5 14 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>
    </svg>`;
}

function skBoatSVG() {
    return `<svg viewBox="0 0 120 70" class="sk-boat-svg">
        <rect x="70" y="8" width="12" height="24" fill="#dc2626"/>
        <rect x="70" y="8" width="12" height="5" fill="#1e293b"/>
        <rect x="34" y="22" width="56" height="18" rx="2" fill="#fff"/>
        <circle cx="46" cy="31" r="3" fill="#7dd3fc"/><circle cx="58" cy="31" r="3" fill="#7dd3fc"/><circle cx="70" cy="31" r="3" fill="#7dd3fc"/>
        <path d="M30 6 v18" stroke="#78350f" stroke-width="2"/>
        <path d="M31 6 h14 l-4 4 l4 4 h-14z" fill="#facc15"/>
        <path d="M8 40 H114 L100 60 H20Z" fill="#b91c1c"/>
        <path d="M14 46 H110" stroke="#fff" stroke-width="2"/>
    </svg>`;
}

defineRoom({
    key: 'sinterklaas',
    name: 'Sinterklaaskamer',
    icon: '👞',
    say: 'De sinterklaaskamer! Schoen zetten!',
    lampX: 205,
    build(x) {
        const flags = ['#dc2626', '#facc15', '#ffffff'];
        place(el(`<div class="sk-bunting"><svg viewBox="0 0 800 50"><path d="M0 6 Q400 34 800 6" stroke="#78350f" stroke-width="2" fill="none"/>
            ${Array.from({ length: 16 }, (_, i) => { const bx = 25 + i * 50, by = 6 + 26 * Math.sin(Math.PI * (bx / 800)); return `<path d="M${bx - 14} ${by} L${bx + 14} ${by} L${bx} ${by + 26} Z" fill="${flags[i % 3]}"/>`; }).join('')}
        </svg></div>`), x, 0);
        addObj(`<div class="sk-portrait"><div class="sk-pframe">${skSintSVG()}</div></div>`, x + 40, 70, x + 110, (node) => {
            bounceEl(node, 'wobble');
            node.classList.remove('wink'); void node.offsetWidth; node.classList.add('wink');
            [523, 659, 784, 1047].forEach((f, k) => setTimeout(() => playTone(f, 0.2, 0.08, 'triangle'), k * 110));
        });
        addObj(`<div class="sk-fireplace">
            <div class="mantel" id="skMantel">${skMantelHTML()}</div>
            <div class="shelf"></div>
            <div class="body"><div class="hole"><div class="fire"><span>🔥</span><span>🔥</span><span>🔥</span></div></div></div>
            <div class="shoe">👞</div>
            <div class="tap-hint" style="left:150px;top:150px">👇</div>
        </div>`, x + 250, 140, x + 380, openShoe);
        addObj(`<div class="sk-window"><div class="sea"><div class="boat">${skBoatSVG()}</div></div><div class="sk-wframe"></div></div>`,
            x + 570, 60, x + 650, (node) => {
                if (node.classList.contains('sail')) return;
                node.classList.add('sail');
                // Toot toot from the steamboat
                [0, 500].forEach(d => setTimeout(() => { playTone(196, 0.4, 0.12, 'sawtooth'); playTone(247, 0.4, 0.06, 'square'); }, d));
                setTimeout(() => node.classList.remove('sail'), 3200);
            });
        addObj('<div class="sk-bowl"><div class="nuts"></div><div class="bowl"></div></div>', x + 620, 330, x + 660, skStrew);
        addObj('<div class="sk-sack"><div class="bag"></div><div class="tie"></div><div class="peek">🎁</div></div>', x + 30, 300, x + 90, (node) => {
            bounceEl(node, 'jump');
            const r = node.getBoundingClientRect();
            const p = screenToWorld(r.left + r.width / 2, r.top);
            for (let i = 0; i < 4; i++) {
                const c = place(el(`<div class="sk-pop">${randomPick(['🎁', '🎀', '🧸', '🍫', '🐴', '⭐'])}</div>`), p.x - 18, p.y);
                c.style.setProperty('--dx', (i - 1.5) * 50 + 'px');
                c.style.animationDelay = i * 0.1 + 's';
                setTimeout(() => c.remove(), 1600);
            }
            [659, 784, 988].forEach((f, k) => setTimeout(() => playTone(f, 0.14, 0.08, 'sine'), k * 90));
        });
    }
});

// Pepernoten rain down from the ceiling across the whole room
function skStrew(node) {
    bounceEl(node, 'jump');
    const x0 = roomX('sinterklaas');
    for (let i = 0; i < 18; i++) {
        const n = place(el('<div class="sk-nut"></div>'), x0 + 40 + Math.random() * 720, -20);
        n.style.animationDelay = Math.random() * 0.6 + 's';
        n.style.setProperty('--fall', 380 + Math.random() * 30 + 'px');
        setTimeout(() => n.remove(), 2200);
    }
    for (let k = 0; k < 8; k++) setTimeout(() => playTone(900 + Math.random() * 500, 0.05, 0.05, 'square'), 600 + k * 90);
}

/* ─────────── Schoen zetten (overlay) ─────────── */
const skEl = document.getElementById('skOv');
let shoeOpen = false;
registerOverlay(() => shoeOpen, closeShoe);
// phase: fill → night → morning → done
const sk = { phase: 'fill', treats: [], sung: false, singing: false, tears: 0, gift: null, timers: [] };

function skLater(fn, ms) { sk.timers.push(setTimeout(fn, ms)); }
function skClearTimers() { sk.timers.forEach(clearTimeout); sk.timers = []; }

function skRender() {
    skEl.classList.toggle('sk-night', sk.phase === 'night');
    document.getElementById('skShoeTreats').innerHTML = sk.phase === 'fill' || sk.phase === 'night'
        ? sk.treats.map(k => `<span>${SK_TREATS.find(t => t.k === k).icon}</span>`).join('') : '';
    const present = document.getElementById('skPresent');
    present.className = 'sk-present' + (sk.phase === 'morning' ? ' in t' + sk.tears : '');
    const reveal = document.getElementById('skReveal');
    reveal.innerHTML = sk.phase === 'done' ? skGift(sk.gift).html : '';
    reveal.classList.toggle('show', sk.phase === 'done');
    const filling = sk.phase === 'fill';
    document.getElementById('skTray').classList.toggle('hide', !filling);
    document.querySelectorAll('.sk-treat').forEach(b => b.classList.toggle('sel', sk.treats.includes(b.dataset.k)));
    const sing = document.getElementById('skSing');
    const sleep = document.getElementById('skSleep');
    const again = document.getElementById('skAgain');
    sing.classList.toggle('hide', !filling);
    sleep.classList.toggle('hide', !filling);
    again.classList.toggle('hide', sk.phase !== 'done');
    sing.classList.toggle('next', filling && sk.treats.length > 0 && !sk.sung);
    sleep.classList.toggle('next', filling && sk.sung);
    document.getElementById('skTray').classList.toggle('next', filling && !sk.treats.length);
    document.getElementById('skCount').textContent = `🎁 ${skSaved.n}`;
    document.getElementById('skHint').textContent =
        sk.phase === 'night' ? '😴 Sssst… Sinterklaas komt!'
        : sk.phase === 'morning' ? '🎁 Er zit iets in je schoen! Tik erop!'
        : sk.phase === 'done' ? '🎉 ' + skGift(sk.gift).name
        : !sk.treats.length ? '🥕 Stop iets lekkers in je schoen voor het paard!'
        : !sk.sung ? '🎵 Zing een liedje bij de schoorsteen!'
        : '🌙 Ga maar lekker slapen…';
}

function skAddTreat(k, btn) {
    if (sk.phase !== 'fill') return;
    if (sk.treats.includes(k)) { bounceEl(btn, 'nope'); return; }
    sk.treats.push(k);
    playTone(660, 0.1, 0.08, 'sine');
    ovFly(skEl, btn, document.getElementById('skShoe'), SK_TREATS.find(t => t.k === k).icon, 500).then(() => {
        playTone(880, 0.12, 0.08, 'triangle');
        bounceEl(document.getElementById('skShoe'), 'jump');
        skRender();
    });
    btn.classList.add('sel');
}

// A cheerful little tune, with notes floating up the chimney
const SK_SONG = [[392, 1], [392, 1], [440, 1], [392, 1], [523, 2], [494, 2], [392, 1], [392, 1], [440, 1], [392, 1], [587, 2], [523, 2]];
function skSing() {
    if (sk.phase !== 'fill' || sk.singing) return;
    if (!sk.treats.length) {
        bounceEl(document.getElementById('skShoe'), 'nope');
        bounceEl(document.getElementById('skTray'), 'pulse');
        return;
    }
    sk.singing = true;
    const chimney = document.getElementById('skChimney');
    let t = 0;
    SK_SONG.forEach(([f, len], i) => {
        skLater(() => {
            playTone(f, len * 0.22, 0.1, 'triangle');
            if (i % 2 === 0) {
                const n = el(`<div class="sk-note">${randomPick(['🎵', '🎶'])}</div>`);
                n.style.left = 40 + Math.random() * 40 + '%';
                chimney.appendChild(n);
                setTimeout(() => n.remove(), 1600);
            }
        }, t);
        t += len * 240;
    });
    skLater(() => { sk.singing = false; sk.sung = true; skRender(); }, t + 200);
}

function skSleep() {
    if (sk.phase !== 'fill' || sk.singing) return;
    if (!sk.treats.length) {
        bounceEl(document.getElementById('skShoe'), 'nope');
        bounceEl(document.getElementById('skTray'), 'pulse');
        return;
    }
    sk.phase = 'night';
    skRender();
    playFreqSweep(500, 200, 0.6, 0.08);
    const horse = document.getElementById('skHorse');
    skLater(() => {
        horse.classList.remove('run'); void horse.offsetWidth; horse.classList.add('run');
        // Clip-clop over the roof
        for (let k = 0; k < 12; k++) skLater(() => playTone(k % 2 ? 520 : 440, 0.05, 0.08, 'square'), k * 200);
    }, 700);
    // The horse ate the carrot and the hay
    skLater(() => { sk.treats = []; skRender(); }, 2000);
    skLater(() => {
        const drop = document.getElementById('skDrop');
        drop.classList.remove('fall'); void drop.offsetWidth; drop.classList.add('fall');
        playFreqSweep(900, 250, 0.5, 0.08);
    }, 2300);
    skLater(() => {
        playTone(196, 0.15, 0.12, 'sine');
        [1319, 1568, 1760].forEach((f, k) => skLater(() => playTone(f, 0.15, 0.05, 'sine'), 100 + k * 100));
    }, 2850);
    skLater(() => {
        document.getElementById('skDrop').classList.remove('fall');
        horse.classList.remove('run');
        sk.phase = 'morning';
        sk.tears = 0;
        skRender();
        // Good morning!
        [523, 659, 784, 1047].forEach((f, k) => skLater(() => playTone(f, 0.18, 0.08, 'sine'), k * 120));
    }, 4300);
}

function skUnwrap() {
    if (sk.phase !== 'morning') return;
    const present = document.getElementById('skPresent');
    sk.tears++;
    for (let n = 0; n < 3; n++) skLater(() => playFreqSweep(1400 + Math.random() * 400, 600, 0.07, 0.07), n * 60);
    if (sk.tears < 3) {
        skRender();
        bounceEl(present, 'wobble');
        return;
    }
    // First time ever: the chocolate letter N; then something else than last time
    const last = skSaved.gifts[skSaved.gifts.length - 1];
    sk.gift = skSaved.n === 0 ? 'letter' : randomPick(SK_GIFTS.filter(g => g.k !== last)).k;
    sk.phase = 'done';
    skSaved.n++;
    skSaved.gifts.push(sk.gift);
    skSaved.gifts = skSaved.gifts.slice(-SK_KEEP);
    try { localStorage.setItem(SK_KEY, JSON.stringify(skSaved)); } catch (e) {}
    const mantel = document.getElementById('skMantel');
    if (mantel) mantel.innerHTML = skMantelHTML();
    skRender();
    playCorrect();
    ovCheer(skEl, document.getElementById('skReveal'), ['🎉', '⭐', '🧡', '✨']);
}

function skReset() {
    skClearTimers();
    Object.assign(sk, { phase: 'fill', treats: [], sung: false, singing: false, tears: 0, gift: null });
    document.getElementById('skHorse').classList.remove('run');
    document.getElementById('skDrop').classList.remove('fall');
    skRender();
}

SK_TREATS.forEach(t => {
    const b = el(`<button class="bd-btn sk-treat" data-k="${t.k}" aria-label="${t.k}">${t.icon}</button>`);
    b.addEventListener('pointerdown', (e) => { e.stopPropagation(); skAddTreat(t.k, b); });
    document.getElementById('skTray').appendChild(b);
});
document.getElementById('skSing').addEventListener('pointerdown', (e) => { e.stopPropagation(); skSing(); });
document.getElementById('skSleep').addEventListener('pointerdown', (e) => { e.stopPropagation(); skSleep(); });
document.getElementById('skAgain').addEventListener('pointerdown', (e) => { e.stopPropagation(); _playWhoosh(); skReset(); });
document.getElementById('skPresent').addEventListener('pointerdown', (e) => { e.stopPropagation(); skUnwrap(); });

function openShoe() {
    shoeOpen = true;
    skEl.classList.add('open');
    skReset();
}

function closeShoe() {
    shoeOpen = false;
    skClearTimers();
    sk.singing = false;
    skEl.classList.remove('open', 'sk-night');
    _playWhoosh();
}
document.getElementById('skClose').addEventListener('pointerdown', (e) => { e.stopPropagation(); closeShoe(); });
skEl.addEventListener('pointerdown', (e) => e.stopPropagation());
