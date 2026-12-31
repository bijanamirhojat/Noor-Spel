/* 🛏️ Slaapkamer: hemelbed, kledingkast ("Klaar voor bed", js/rooms/pyjama.js), de wasmand, gordijnen (licht/donker), Noors kalender
   (js/rooms/kalender.js) en de knuffelmand
   (met het teddybeertje en de knuffels uit de grijpmachine op de kermis, zie knuffels in js/dorp/kermis.js) */
defineRoom({
    key: 'slaapkamer',
    name: 'Slaapkamer',
    icon: '🛏️',
    say: 'De slaapkamer',
    build(r6) {
        buildWallCalendar(r6);
        addCurtainWindow('slaapkamer', r6 + 565, 70, 220, 240, 'arch');
        addObj(`<div class="sk-wardrobe"><div class="door l"><i></i></div><div class="door r"><i></i></div><span class="pj">🌙</span>
            <div class="tap-hint" style="left:36px;top:-50px">👇</div></div>`, r6 + 680, 190, r6 + 700, openBedtime);
        addObj('<div class="sk-basket"><span id="laundryPile"></span><div class="mand"></div></div>', r6 + 585, 318, r6 + 620, washLaundry);
        addObj(`<div class="bed">
            <div class="post" style="left:0"></div><div class="post" style="left:310px"></div>
            <div class="curtain" style="left:-8px"></div><div class="curtain" style="left:292px"></div>
            <div class="canopy"></div>
            <div class="head">💖</div>
            <div class="mattress"></div><div class="pillow"></div><div class="blanket"></div>
            <div class="bedleg" style="left:30px"></div><div class="bedleg" style="left:280px"></div>
            <div class="tap-hint" style="top:-44px">👇</div>
        </div>`, r6 + 250, 202, r6 + 386, chooseBedPlush);
        place(el('<div class="bed-cover" id="bedCover"></div>'), r6 + 356, 330);
        addObj('<div class="sk-plush"><span class="toys" id="plushPile"></span><div class="mand"></div><b>Knuffels</b></div>', r6 + 172, 300, r6 + 210, plushHug);
        addObj('<div class="emoji-obj" style="font-size:44px">🎶</div>', r6 + 610, 110, r6 + 640, () => { playLullaby(); speak('Een slaapliedje!'); });
    }
});

function sleepInBed() {
    state.busy = true;
    state.facing = 1;
    const night = document.getElementById('night');
    const cover = document.getElementById('bedCover');
    speak('Welterusten prinses!');
    tween(600, (t) => {
        state.anim.rot = -90 * ease(t);
        state.anim.dy = -30 * ease(t);
    }, () => {
        cover.classList.add('show');
        night.classList.add('show');
        setNight(true, true);
        // The cuddly toy you picked lies next to you, peeking out from under the blanket
        const plush = plushInBed >= 0 ? place(el(`<div class="bed-plush">${plushAll()[plushInBed]}</div>`), state.x - 62, 290) : null;
        playLullaby();
        parentsSing();
        const zzzTimer = setInterval(() => {
            const z = el('<div class="zzz">💤</div>');
            place(z, state.x - 90, 280);
            setTimeout(() => z.remove(), 2200);
        }, 900);
        setTimeout(() => {
            clearInterval(zzzTimer);
            night.classList.remove('show');
            cover.classList.remove('show');
            if (plush) plush.remove();
            plushInBed = -1;
            renderPlushBasket();
            parentsWake();
            setNight(false, true);
            speak('Goedemorgen prinses! Kukeleku!');
            playWin();
            sparkleShower(state.x, 100, 60);
            tween(600, (t) => {
                state.anim.rot = -90 * (1 - ease(t));
                state.anim.dy = -30 * (1 - ease(t));
            }, () => {
                resetAnim();
                state.busy = false;
            });
        }, 7000);
    });
}

// The cuddly toy basket: the teddy plus the toys won at the claw machine
let plushInBed = -1;     // index in plushAll() of the toy that is in bed with you
function plushAll() { return ['🧸', ...knuffels]; }

function renderPlushBasket() {
    const n = document.getElementById('plushPile');
    if (!n) return;
    n.innerHTML = plushAll().filter((k, i) => i !== plushInBed).slice(-9).map((k, i) => `<span style="animation-delay:${-i * 0.3}s">${k}</span>`).join('');
}

/* ─────────── Met welke knuffel ga je slapen? ─────────── */
const ppEl = document.getElementById('plushPickOv');
let plushPickOpen = false;
registerOverlay(() => plushPickOpen, closePlushPick);

function chooseBedPlush() {
    const all = plushAll();
    if (all.length < 2) { sleepWithPlush(0); return; }
    plushPickOpen = true;
    ppEl.classList.add('open');
    document.getElementById('plushPickList').innerHTML = all.map((k, i) => `<button class="pp-pick" data-i="${i}" style="animation-delay:${-i * 0.2}s">${k}</button>`).join('');
    document.querySelectorAll('.pp-pick').forEach(b => b.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        bounceEl(b, 'jump');
        playCorrect();
        setTimeout(() => { closePlushPick(); sleepWithPlush(+b.dataset.i); }, 350);
    }));
    playMusicBox();
}

function closePlushPick() {
    plushPickOpen = false;
    ppEl.classList.remove('open');
}

function sleepWithPlush(i) {
    plushInBed = i;
    renderPlushBasket();
    sleepInBed();
}
document.getElementById('plushPickClose').addEventListener('pointerdown', (e) => { e.stopPropagation(); closePlushPick(); });
ppEl.addEventListener('pointerdown', (e) => e.stopPropagation());

function plushHug(node) {
    node.classList.remove('hug'); void node.offsetWidth; node.classList.add('hug');
    teddyHug(node);
}
