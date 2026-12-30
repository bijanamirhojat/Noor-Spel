/* 🛋️ Rustkamer: even uitrusten. Tik op de bank (links of rechts) of op de stoel: de prinses loopt erheen en gaat
   echt zitten (klasse .seated op .princess, zie core.css). Er klinkt een zacht muziekje, na een poosje vallen haar
   ogen dicht (.dozing) en komen er 💤. Ze blijft zitten zo lang je wilt: tik ergens anders en ze staat weer op,
   lekker uitgerust. Loopt poes mee, dan springt hij naast haar op de bank.
   Verder: gordijnen (addCurtainWindow) en een theepot om een kopje thee in te schenken. */
const REST_SEATS = {
    bankL: { dx: 157, cush: 'rkCushL', facing: -1, perch: 54 },   // facing away from the free half: poes sits there
    bankR: { dx: 303, cush: 'rkCushR', facing: 1, perch: 54 },
    stoel: { dx: 590, cush: 'rkCushS', facing: 1, perch: 0 }
};
const REST_DOZE_S = 4;            // seconds until her eyes close
const REST_NOTES = [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1047, 880, 784, 659, 587];
const rest = { seat: null, x: 0, t: 0, noteT: 0, note: 0, zzzT: 0 };

function restSofaSVG() {
    const cush = (id, x) => `<g id="${id}" class="rk-cush"><rect x="${x}" y="98" width="146" height="42" rx="15" fill="#5eb8ae"/>
        <rect x="${x + 5}" y="101" width="136" height="17" rx="9" fill="#8ad3ca"/></g>`;
    return `<svg viewBox="0 0 360 180" width="360" height="180">
        <path d="M34 158 l-5 21 h12 l7 -21 Z M326 158 l5 21 h-12 l-7 -21 Z" fill="#8a5a34"/>
        <rect x="22" y="12" width="316" height="130" rx="34" fill="#3f978d"/>
        <rect x="38" y="24" width="140" height="88" rx="22" fill="#56b0a6"/><rect x="182" y="24" width="140" height="88" rx="22" fill="#56b0a6"/>
        <path d="M54 36 Q108 28 162 36 M198 36 Q252 28 306 36" stroke="#8ad3ca" stroke-width="4" stroke-linecap="round" fill="none"/>
        <circle cx="108" cy="66" r="4" fill="#3f978d"/><circle cx="252" cy="66" r="4" fill="#3f978d"/>
        <rect x="26" y="130" width="308" height="34" rx="10" fill="#3f978d"/>
        ${cush('rkCushL', 35)}${cush('rkCushR', 179)}
        <rect x="2" y="62" width="42" height="104" rx="21" fill="#4aa69b"/><rect x="316" y="62" width="42" height="104" rx="21" fill="#4aa69b"/>
        <path d="M12 82 Q12 70 23 70 M326 82 Q326 70 337 70" stroke="#8ad3ca" stroke-width="4" stroke-linecap="round" fill="none"/>
    </svg>`;
}

function restChairSVG() {
    return `<svg viewBox="0 0 190 216" width="190" height="216">
        <path d="M32 192 l-5 23 h12 l7 -23 Z M158 192 l5 23 h-12 l-7 -23 Z" fill="#8a5a34"/>
        <path d="M24 168 V62 Q24 6 95 6 Q166 6 166 62 V168 Z" fill="#d98a1f"/>
        <path d="M42 150 V66 Q42 22 95 22 Q148 22 148 66 V150 Z" fill="#f2ae3d"/>
        <path d="M56 62 Q62 34 95 34" stroke="#fbd38a" stroke-width="4" stroke-linecap="round" fill="none"/>
        <rect x="26" y="162" width="138" height="36" rx="10" fill="#d98a1f"/>
        <g id="rkCushS" class="rk-cush"><rect x="37" y="130" width="116" height="42" rx="15" fill="#f2ae3d"/><rect x="42" y="133" width="106" height="17" rx="9" fill="#fbd38a"/></g>
        <rect x="6" y="94" width="38" height="106" rx="19" fill="#e79c2c"/><rect x="146" y="94" width="38" height="106" rx="19" fill="#e79c2c"/>
        <path d="M15 114 Q15 103 25 103 M155 114 Q155 103 165 103" stroke="#fbd38a" stroke-width="4" stroke-linecap="round" fill="none"/>
    </svg>`;
}

function restTeaSVG() {
    return `<svg viewBox="0 0 84 130" width="84" height="130">
        <path d="M38 62 h8 v56 h-8 Z M20 128 Q22 116 42 116 Q62 116 64 128 Z" fill="#8a5a34"/>
        <rect x="2" y="54" width="80" height="11" rx="5.5" fill="#a9713f"/><rect x="6" y="55.5" width="72" height="3.5" rx="1.7" fill="#c98f58"/>
        <g class="rk-cup"><path d="M56 38 h20 q0 16 -10 16 q-10 0 -10 -16 Z" fill="#fff" stroke="#f472b6" stroke-width="1.5"/>
            <path d="M76 41 q6 0 4 6 q-2 3 -6 2" fill="none" stroke="#f472b6" stroke-width="1.8"/>
            <ellipse class="rk-tea" cx="66" cy="39" rx="8.4" ry="2" fill="#c2773a"/>
            <path class="rk-steam" d="M62 32 q-4 -5 0 -10 q4 -5 0 -10 M70 32 q-4 -5 0 -10 q4 -5 0 -10" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></g>
        <g class="rk-pot"><path d="M12 32 Q2 30 4 41 Q6 48 14 47" fill="none" stroke="#db2777" stroke-width="4"/>
            <path d="M38 44 Q46 40 47 29 L52 28 Q51 47 38 52 Z" fill="#ec4899"/>
            <ellipse cx="26" cy="40" rx="16" ry="14" fill="#f472b6"/><path d="M15 29 Q26 20 37 29 Z" fill="#ec4899"/><circle cx="26" cy="22" r="3" fill="#fcd34d"/>
            <path d="M26 46 l-5 -5 q-1 -5 3 -4 l2 2 l2 -2 q4 -1 3 4 Z" fill="#fff"/></g>
    </svg>`;
}

function restPlantSVG() {
    const leaf = (r, len, c) => `<g transform="rotate(${r} 45 110)"><path d="M45 110 V${110 - len + 30}" stroke="#3f7d4e" stroke-width="3.5"/>
        <path d="M45 ${110 - len} q17 17 0 44 q-17 -27 0 -44 Z" fill="${c}"/></g>`;
    return `<svg viewBox="0 0 90 170" width="90" height="170" style="overflow:visible">
        ${leaf(-30, 74, '#5fae6e')}${leaf(30, 74, '#5fae6e')}${leaf(-16, 98, '#4b9a5c')}${leaf(16, 96, '#4b9a5c')}${leaf(0, 112, '#6fbf7d')}
        <path d="M18 108 H72 L65 168 H25 Z" fill="#fdf2f8"/><rect x="14" y="102" width="62" height="14" rx="6" fill="#fbcfe8"/>
        <path d="M22 136 q6 -7 11.5 0 q6 7 11.5 0 q6 -7 11.5 0 q6 7 11.5 0" fill="none" stroke="#f472b6" stroke-width="3" stroke-linecap="round"/>
    </svg>`;
}

function restShelfSVG() {
    const books = [[14, 36, '#f472b6'], [27, 42, '#38bdf8'], [40, 33, '#a78bfa'], [53, 39, '#fb923c']];
    return `<svg viewBox="0 0 190 70" width="190" height="70">
        ${books.map(([x, h, c]) => `<rect x="${x}" y="${56 - h}" width="12" height="${h}" rx="2" fill="${c}"/><rect x="${x + 2.5}" y="${62 - h}" width="7" height="3" rx="1.5" fill="#fff" opacity=".75"/>`).join('')}
        <path d="M68 56 L82 21 L92 25 L80 56 Z" fill="#4ade80"/>
        <rect x="104" y="18" width="34" height="38" rx="4" fill="#fcd34d"/><rect x="108" y="22" width="26" height="30" rx="2" fill="#e0f2fe"/>
        <path d="M121 46 l-8 -8 q-2 -8 5 -7 l3 3 l3 -3 q7 -1 5 7 Z" fill="#f472b6"/>
        <rect x="154" y="34" width="16" height="22" rx="3" fill="#c4b5fd"/><path class="rk-flame" d="M162 36 q-7 -8 0 -19 q7 11 0 19 Z" fill="#fb923c"/>
        <rect x="2" y="56" width="186" height="10" rx="5" fill="#a9713f"/><rect x="6" y="57.5" width="178" height="3" rx="1.5" fill="#c98f58"/>
    </svg>`;
}

defineRoom({
    key: 'rustkamer',
    name: 'Rustkamer',
    icon: '🛋️',
    say: 'De rustkamer. Even lekker zitten!',
    lampX: 545,
    build(x) {
        addCurtainWindow('rustkamer', x + 125, 62, 210, 182, 'rk-win');
        place(el(`<div class="rk-deco">${restShelfSVG()}</div>`), x + 580, 128);
        place(el(`<div class="rk-deco">${restPlantSVG()}</div>`), x + 681, 284);
        const sofa = addObj(`<div class="rk-sofa">${restSofaSVG()}<div class="tap-hint" style="left:162px;top:-34px">👇</div></div>`, x + 50, 276, x + 230, null);
        // She sits down on the half you tapped (this runs right after addObj's own listener and picks the real spot)
        sofa.addEventListener('pointerdown', (e) => {
            if (state.busy) return;
            const seat = screenToWorld(e.clientX, e.clientY).x < x + 230 ? 'bankL' : 'bankR';
            walkTo(x + REST_SEATS[seat].dx, () => restSit(seat));
        });
        addObj(`<div class="rk-chair">${restChairSVG()}<div class="tap-hint" style="left:77px;top:-40px">👇</div></div>`, x + 495, 240, x + REST_SEATS.stoel.dx, () => restSit('stoel'));
        addObj(`<div class="rk-table">${restTeaSVG()}</div>`, x + 411, 324, x + 356, restPourTea);
    },
    onLeave() { restGetUp(true); },
    tick: restTick
});

function restSit(key) {
    const seat = REST_SEATS[key];
    const again = rest.seat === key;
    if (!again) restGetUp(true);
    const p = princessEl();
    const cush = document.getElementById(seat.cush);
    Object.assign(rest, { seat: key, x: state.x, t: 0, noteT: 0.9, zzzT: 0 });
    state.facing = seat.facing;
    p.classList.remove('dozing');
    p.classList.add('seated');
    cush.classList.add('down');
    playfield.classList.add('resting');
    if (state.pet.following) state.pet.perch = seat.perch;
    // Plof!
    playFreqSweep(again ? 260 : 320, 110, 0.28, 0.14);
    for (let i = 0; i < 12; i++) spawnSparkle(state.x, 380, { speed: 130, hue: 330 + Math.random() * 30 });
    speak(again ? 'Lekker zacht!' : 'Ahh, lekker zitten.');
}

// quiet: she leaves the room or changes seats, no "all rested" cheer
function restGetUp(quiet) {
    if (!rest.seat) return;
    const rested = rest.t > REST_DOZE_S;
    document.getElementById(REST_SEATS[rest.seat].cush).classList.remove('down');
    princessEl().classList.remove('seated', 'dozing');
    playfield.classList.remove('resting');
    petEl().classList.remove('curled');
    state.pet.perch = 0;
    rest.seat = null;
    if (quiet) return;
    playFreqSweep(160, 340, 0.18, 0.08);
    if (!rested) return;
    // All rested: full of energy again
    [659, 784, 988, 1319].forEach((f, i) => setTimeout(() => playTone(f, 0.2, 0.1, 'triangle'), i * 90));
    burst(state.x, 320, 36);
    speak('Lekker uitgerust!');
}

function restTick(dt) {
    if (!rest.seat) return;
    if (state.hold || Math.abs(state.x - rest.x) > 1.5) { restGetUp(); return; }
    // Wait with the music while the map or another screen is open
    if (overlayOpen()) return;
    rest.t += dt;
    rest.noteT -= dt;
    if (rest.noteT <= 0) {
        rest.noteT = 0.62;
        // A short pause after every line of the tune
        if (rest.note % 8 === 7) rest.noteT = 1.5;
        playTone(REST_NOTES[rest.note % REST_NOTES.length], 0.7, 0.05, 'sine');
        rest.note++;
    }
    if (rest.t < REST_DOZE_S) return;
    princessEl().classList.add('dozing');
    if (state.pet.perch) restCurlPet();
    rest.zzzT -= dt;
    if (rest.zzzT <= 0) {
        rest.zzzT = 1.7;
        const z = place(el('<div class="zzz">💤</div>'), state.x + 18, 270);
        setTimeout(() => z.remove(), 2200);
    }
}

// Poes falls asleep too, curled up on the couch
function restCurlPet() {
    const pet = petEl();
    if (!pet.querySelector('.rk-curl')) {
        pet.appendChild(el(`<svg class="rk-curl" viewBox="0 0 90 54" width="90" height="54">
            <ellipse cx="47" cy="32" rx="39" ry="21" fill="#e8a565"/>
            <path d="M50 12 q4 7 1 13 M62 14 q5 7 2 13 M73 20 q4 5 2 11" fill="none" stroke="#c47a3c" stroke-width="4" stroke-linecap="round"/>
            <path d="M84 36 Q80 52 52 50 Q38 50 32 45" fill="none" stroke="#d48f4e" stroke-width="10" stroke-linecap="round"/><circle cx="32" cy="45" r="5" fill="#fff3e4"/>
            <path d="M8 21 L9 5 L20 13 Z M28 13 L39 6 L39 22 Z" fill="#e8a565"/><path d="M11 17 L12 10 L17 14 Z M31 14 L36 10 L36 18 Z" fill="#f9a8d4"/>
            <ellipse cx="23" cy="27" rx="19" ry="16" fill="#f0b478"/><path d="M23 12 v6 M17 13 l1 5 M29 13 l-1 5" stroke="#c47a3c" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M11 27 q4 4 8 0 M27 27 q4 4 8 0" fill="none" stroke="#4a2c17" stroke-width="2" stroke-linecap="round"/>
            <path d="M21 32 h4 l-2 2.6 Z" fill="#ec4899"/><path d="M18 36 q2.5 2 5 -1 q2.5 3 5 1" fill="none" stroke="#4a2c17" stroke-width="1.6" stroke-linecap="round"/></svg>`));
    }
    pet.classList.add('curled');
}

let restTeaT = 0;
function restPourTea(node) {
    state.facing = 1;
    clearTimeout(restTeaT);
    node.classList.remove('pour', 'full');
    void node.offsetWidth;
    node.classList.add('pour');
    for (let i = 0; i < 6; i++) setTimeout(() => playTone(500 + i * 70, 0.09, 0.07, 'sine'), 350 + i * 110);
    setTimeout(() => {
        node.classList.add('full');
        playCorrect();
    }, 1000);
    restTeaT = setTimeout(() => node.classList.remove('pour', 'full'), 20000);
    speak('Een lekker kopje thee!');
}
