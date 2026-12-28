/* 🔮 Knikkerbaan, het rekenwerk: hoe een knikker rolt, stuitert en valt. Geen scherm, alleen getallen, zodat elk
   level ook buiten het spel na te rekenen is. Het tekenen en aanraken staat in knikkerbaan.js.
   Vaste stapjes van 1/240 seconde: dezelfde lijnen geven altijd precies dezelfde rit. */
const KB_W = 1000;
const KB_H = 620;
const KB_BALL = 15;               // marble radius
const KB_PEN = 8;                 // half the thickness of a drawn line
const KB_WALL = 10;               // half the thickness of a wall
const KB_DT = 1 / 240;
const KB_G = 800;                 // gravity
const KB_JUMP = 720;              // speed off a trampoline
const KB_TRAMP = 58;              // half the length of a trampoline
const KB_PORTAL = 34;
const KB_BELL = 24;
const KB_STAR = 24;
const KB_BASKET = 52;             // half the width of the basket
const KB_MAX_T = 25;              // seconds before a marble is taken back

// Where the basket is after t seconds (in some levels the unicorn walks)
function kbGoalAt(L, t) {
    const m = L.walk;
    return m ? { x: L.goal[0] + m[0] * (1 - Math.cos(t * Math.PI * 2 / m[1])) / 2, y: L.goal[1] } : { x: L.goal[0], y: L.goal[1] };
}

// How far a sliding wall [x1, y1, x2, y2, dx, dy, seconds] is, and how fast it goes
function kbSlideAt(s, t) {
    const w = Math.PI * 2 / s[6];
    const k = (1 - Math.cos(t * w)) / 2, v = Math.sin(t * w) * w / 2;
    return { x: s[4] * k, y: s[5] * k, vx: s[4] * v, vy: s[5] * v };
}

function kbStroke(pts, c = 0) {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const m = KB_PEN + KB_BALL;
    return { pts, c, box: [Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m] };
}

function kbLength(pts) {
    let d = 0;
    for (let i = 1; i < pts.length; i++) d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return d;
}

function kbBall(L) {
    return { x: L.start[0], y: L.start[1], vx: 0, vy: 0, t: 0, cool: 0, stars: [], done: null, still: 0, ax: L.start[0], ay: L.start[1], hits: [] };
}

/* Marble against a thick line from (x1, y1) to (x2, y2). e = bounciness, (vx, vy) = speed of the line itself.
   Returns how hard it hit, 0 for rolling along, -1 for a miss. */
function kbTouch(b, x1, y1, x2, y2, r, e, vx, vy) {
    const dx = x2 - x1, dy = y2 - y1;
    const len = dx * dx + dy * dy;
    const k = len ? Math.max(0, Math.min(1, ((b.x - x1) * dx + (b.y - y1) * dy) / len)) : 0;
    let nx = b.x - x1 - dx * k, ny = b.y - y1 - dy * k;
    const d = Math.hypot(nx, ny);
    const min = r + KB_BALL;
    if (d >= min) return -1;
    if (d < 0.001) { nx = 0; ny = -1; } else { nx /= d; ny /= d; }
    b.x += nx * (min - d);
    b.y += ny * (min - d);
    const vn = (b.vx - vx) * nx + (b.vy - vy) * ny;
    if (vn >= 0) return 0;
    // Little bumps are swallowed, so the marble rolls smoothly over a wobbly line
    const back = 1 + (vn < -90 ? e : 0);
    b.vx -= back * vn * nx;
    b.vy -= back * vn * ny;
    return -vn;
}

/* One step of 1/240 second. bells = set of bells that already rang (shared by all marbles).
   ev(kind, data) tells what happened. Sets b.done to 'in' (basket), 'out' (grass) or 'stuck'. */
function kbStep(L, strokes, bells, b, t, ev) {
    const h = KB_DT;
    b.t += h;
    b.vy += KB_G * h;
    (L.wind || []).forEach(([x, y, w, hh, ax, ay]) => {
        if (b.x > x && b.x < x + w && b.y > y && b.y < y + hh) { b.vx += ax * h; b.vy += ay * h; }
    });
    const sp = Math.hypot(b.vx, b.vy);
    const drag = Math.exp(-0.12 * h) * (sp > 1300 ? 1300 / sp : 1);
    b.vx *= drag;
    b.vy *= drag;
    b.x += b.vx * h;
    b.y += b.vy * h;
    if (b.x < KB_BALL) { b.x = KB_BALL; b.vx = Math.abs(b.vx) * 0.6; }
    if (b.x > KB_W - KB_BALL) { b.x = KB_W - KB_BALL; b.vx = -Math.abs(b.vx) * 0.6; }

    for (const s of strokes) {
        if (b.x < s.box[0] || b.x > s.box[2] || b.y < s.box[1] || b.y > s.box[3]) continue;
        const p = s.pts;
        let hit = -1;
        for (let i = p.length > 1 ? 1 : 0; i < p.length; i++) {
            const a = p[Math.max(0, i - 1)];
            hit = Math.max(hit, kbTouch(b, a[0], a[1], p[i][0], p[i][1], KB_PEN, 0.3, 0, 0));
        }
        if (hit >= 0) ev('line', { v: hit, stroke: s });
    }
    for (const w of L.walls || []) {
        const hit = kbTouch(b, w[0], w[1], w[2], w[3], KB_WALL, 0.35, 0, 0);
        if (hit > 0) ev('wall', { v: hit });
    }
    for (const s of L.slides || []) {
        const o = kbSlideAt(s, t);
        const hit = kbTouch(b, s[0] + o.x, s[1] + o.y, s[2] + o.x, s[3] + o.y, KB_WALL, 0.35, o.vx, o.vy);
        if (hit > 0) ev('wall', { v: hit });
    }
    // Windmills: four arms [x, y, arm length, turning speed]
    for (const [x, y, len, w] of L.mills || []) {
        const dx = b.x - x, dy = b.y - y;
        if (dx * dx + dy * dy > (len + 30) * (len + 30)) continue;
        for (let k = 0; k < 2; k++) {
            const a = t * w + k * Math.PI / 2;
            const cx = Math.cos(a) * len, cy = Math.sin(a) * len;
            const hit = kbTouch(b, x - cx, y - cy, x + cx, y + cy, 7, 0.3, -w * dy, w * dx);
            if (hit > 0) ev('wall', { v: hit });
        }
    }
    // Trampolines [x, y, tilt in degrees]: always the same jump, straight off the cloth
    for (const tr of L.tramps || []) {
        const a = tr[2] * Math.PI / 180, cx = Math.cos(a) * KB_TRAMP, cy = Math.sin(a) * KB_TRAMP;
        const hit = kbTouch(b, tr[0] - cx, tr[1] - cy, tr[0] + cx, tr[1] + cy, KB_WALL, 0.3, 0, 0);
        if (hit < 0) continue;
        const nx = Math.sin(a), ny = -Math.cos(a);
        if ((b.x - tr[0]) * nx + (b.y - tr[1]) * ny < KB_WALL) continue;
        const vn = b.vx * nx + b.vy * ny;
        b.vx += (KB_JUMP - vn) * nx;
        b.vy += (KB_JUMP - vn) * ny;
        ev('tramp', { at: tr });
    }
    // Magic gates [x in, y in, x out, y out]: out at the other side with the same speed
    b.cool -= h;
    for (const p of L.gates || []) {
        if (b.cool > 0 || Math.hypot(b.x - p[0], b.y - p[1]) > KB_PORTAL) continue;
        b.x = p[2];
        b.y = p[3];
        b.cool = 0.4;
        ev('gate', { at: p });
    }
    (L.bells || []).forEach((p, i) => {
        if (Math.hypot(b.x - p[0], b.y - p[1]) > KB_BALL + KB_BELL) { b.hits[i] = false; return; }
        if (b.hits[i]) return;
        b.hits[i] = true;
        const first = !bells.has(i);
        bells.add(i);
        ev('bell', { i, first });
    });
    (L.stars || []).forEach((p, i) => {
        if (b.stars.includes(i) || Math.hypot(b.x - p[0], b.y - p[1]) > KB_BALL + KB_STAR) return;
        b.stars.push(i);
        ev('star', { i });
    });

    const g = kbGoalAt(L, t);
    const open = L.free || bells.size >= (L.bells || []).length;
    const side = KB_BASKET;
    kbTouch(b, g.x - side, g.y, g.x - side + 10, g.y + 76, 5, 0.2, 0, 0);
    kbTouch(b, g.x + side, g.y, g.x + side - 10, g.y + 76, 5, 0.2, 0, 0);
    kbTouch(b, g.x - side + 10, g.y + 76, g.x + side - 10, g.y + 76, 5, 0.1, 0, 0);
    if (!open) {
        const hit = kbTouch(b, g.x - side, g.y - 4, g.x + side, g.y - 4, 7, 0.4, 0, 0);
        if (hit > 0) ev('lid', { v: hit });
    } else if (Math.abs(b.x - g.x) < side - 4 && b.y > g.y + 18 && b.y < g.y + 80) b.done = 'in';
    if (b.y > KB_H - KB_BALL) b.done = b.done || 'out';

    // Not going anywhere any more?
    b.still += h;
    if (Math.hypot(b.x - b.ax, b.y - b.ay) > 14) { b.ax = b.x; b.ay = b.y; b.still = 0; }
    if (!b.done && (b.still > 1.6 || b.t > KB_MAX_T)) b.done = 'stuck';
    if (b.done) ev(b.done, {});
}

// Marbles bounce off each other (free building)
function kbBump(balls) {
    for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i], b = balls[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d >= KB_BALL * 2 || d < 0.001) continue;
        const nx = dx / d, ny = dy / d, push = KB_BALL - d / 2;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
        const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (v <= 0) continue;
        a.vx -= v * nx * 0.9; a.vy -= v * ny * 0.9;
        b.vx += v * nx * 0.9; b.vy += v * ny * 0.9;
    }
}

// A whole ride at once (for checking the levels): { done, stars, bells, path }
function kbRide(L, lines) {
    const strokes = lines.map(p => kbStroke(p));
    const bells = new Set();
    const b = kbBall(L);
    const path = [];
    for (let n = 0; !b.done; n++) {
        kbStep(L, strokes, bells, b, n * KB_DT, () => {});
        if (n % 6 === 0) path.push([b.x, b.y, bells.size]);
    }
    return { done: b.done, stars: b.stars.length, bells: bells.size, path, t: b.t };
}

// May you draw here? Not in a fog cloud, and not right on top of the marble or in the basket
function kbMayDraw(L, x, y) {
    if (x < 4 || x > KB_W - 4 || y < 4 || y > KB_H - 4) return false;
    if (Math.hypot(x - L.start[0], y - L.start[1]) < KB_BALL + KB_PEN + 4) return false;
    if (!L.free && !L.walk && Math.abs(x - L.goal[0]) < KB_BASKET + 6 && y > L.goal[1] - 14 && y < L.goal[1] + 86) return false;
    return !(L.fog || []).some(f => x > f[0] && x < f[0] + f[2] && y > f[1] && y < f[1] + f[3]);
}

/* ─── Levels ─── van makkelijk naar heel moeilijk. Alles in een veld van 1000 x 620:
   start / goal = knikker en midden van het mandje, ink = hoeveel er getekend mag worden (niets = genoeg),
   walls [x1, y1, x2, y2], slides en walk bewegen, fog = wolk waar je niet in kunt tekenen, bells = eerst laten
   klinken, dan pas gaat het mandje open. sol = een oplossing die alle drie de sterren pakt (voor 💡).
   Verander je een level, reken dan na dat kbRide(level, level.sol) nog 'in' en 3 sterren geeft. */
const KB_LEVELS = [
    { start: [220, 90], goal: [640, 520], stars: [[586, 451], [482, 248], [284, 135]], sol: [[[206, 133], [382, 192]]] },
    { start: [790, 90], goal: [240, 520], stars: [[736, 143], [454, 227], [283, 448]], sol: [[[502, 230], [802, 149]]] },
    { start: [150, 90], goal: [800, 520], walls: [[500, 330, 500, 620]], stars: [[545, 211], [745, 466], [229, 117]], sol: [[[138, 116], [495, 214]]] },
    { start: [500, 90], goal: [500, 520], walls: [[370, 320, 630, 320]], stars: [[345, 295], [441, 140], [453, 451]], sol: [[[457, 157], [532, 146]], [[204, 320], [429, 462]]] },
    { start: [150, 90], goal: [170, 520], walls: [[0, 300, 430, 300]], stars: [[90, 217], [461, 309], [243, 465]], sol: [[[157, 150], [238, 77]], [[328, 424], [523, 348]]] },
    { start: [180, 90], goal: [820, 520], walls: [[500, 0, 500, 150], [500, 520, 500, 620]], mills: [[500, 330, 100, 1.6]], ink: 1400, stars: [[401, 428], [180, 181], [730, 463]], sol: [[[130, 288], [396, 452]], [[448, 497], [657, 471]]] },
    { start: [500, 90], goal: [810, 520], bells: [[170, 370]], ink: 2050, stars: [[457, 151], [635, 499], [246, 393]], sol: [[[360, 211], [536, 147]], [[47, 348], [469, 495]], [[497, 536], [715, 514]]] },
    { start: [150, 90], goal: [840, 520], walls: [[500, 0, 500, 620], [0, 290, 280, 290]], gates: [[90, 530, 640, 110]], ink: 1650, stars: [[191, 214], [617, 191], [786, 456]], sol: [[[125, 124], [153, 183]], [[188, 388], [479, 353]], [[521, 79], [718, 402]]] },
    { start: [200, 90], goal: [820, 350], walls: [[620, 0, 620, 340]], tramps: [[470, 560, 0]], ink: 1050, stars: [[932, 235], [528, 523], [200, 172]], sol: [[[141, 294], [519, 564]]] },
    { start: [150, 90], goal: [850, 520], walls: [[500, 0, 500, 250], [500, 480, 500, 620]], slides: [[500, 280, 500, 350, 0, 100, 3]], ink: 1000, stars: [[150, 181], [782, 457], [477, 289]], sol: [[[118, 233], [600, 340]]] },
    { start: [110, 90], goal: [870, 520], fog: [[360, 0, 240, 620]], ink: 1100, stars: [[492, 310], [789, 502], [181, 130]], sol: [[[55, 102], [359, 231]], [[600, 538], [808, 526]]] },
    { start: [700, 90], goal: [130, 220], walls: [[430, 0, 430, 420]], wind: [[240, 320, 160, 300, 0, -1900]], ink: 1200, stars: [[700, 181], [429, 453], [174, 157]], sol: [[[224, 494], [820, 442]]] },
    { start: [200, 90], goal: [500, 530], walls: [[390, 430, 620, 430], [390, 430, 390, 620]], ink: 1150, stars: [[374, 397], [200, 172], [701, 467]], sol: [[[34, 333], [348, 412]], [[564, 519], [829, 464]]] },
    { start: [500, 90], goal: [500, 520], fog: [[190, 140, 620, 330]], walls: [[420, 290, 580, 290]], ink: 750, stars: [[427, 115], [385, 289], [403, 473]], sol: [[[451, 120], [639, 108]], [[304, 475], [383, 512]]] },
    { start: [160, 90], goal: [830, 520], walls: [[333, 0, 333, 620], [667, 0, 667, 620], [0, 270, 190, 270], [480, 300, 667, 300]], gates: [[70, 530, 420, 90], [590, 540, 750, 110]], ink: 1500, stars: [[198, 157], [909, 190], [506, 530]], sol: [[[125, 86], [274, 319]], [[97, 581], [317, 407]], [[324, 500], [566, 602]]] },
    { start: [110, 90], goal: [890, 520], walls: [[300, 0, 300, 390], [500, 380, 500, 620], [700, 0, 700, 390]], tramps: [[400, 580, 0]], ink: 750, stars: [[351, 548], [110, 172], [805, 472]], sol: [[[95, 459], [265, 505]], [[530, 436], [785, 489]]] },
    { start: [100, 90], goal: [890, 220], walls: [[350, 0, 350, 340], [650, 0, 650, 320]], tramps: [[240, 580, 0], [540, 580, 0]], ink: 850, stars: [[116, 164], [809, 195], [446, 491]], sol: [[[72, 158], [161, 243]], [[259, 453], [415, 516]], [[679, 446], [786, 249]]] },
    { start: [890, 90], goal: [500, 530], walls: [[380, 420, 620, 420], [620, 420, 620, 620]], bells: [[640, 200], [120, 420]], fog: [[250, 60, 250, 340]], mills: [[760, 400, 80, 2]], ink: 1300, stars: [[195, 430], [819, 144], [481, 233]], sol: [[[935, 140], [535, 235]], [[12, 429], [397, 481]]] },
    { start: [850, 90], goal: [150, 520], walls: [[500, 430, 500, 620]], mills: [[500, 250, 110, -1.6]], tramps: [[690, 585, -8]], bells: [[880, 450]], ink: 1000, stars: [[850, 538], [559, 173], [210, 460]], sol: [[[625, 591], [967, 557]], [[187, 500], [438, 355]]] },
    { start: [110, 90], goal: [880, 520], bells: [[300, 440], [540, 260], [740, 430]], tramps: [[410, 585, 0]], ink: 750, stars: [[368, 555], [110, 172], [825, 444]], sol: [[[51, 153], [177, 268]], [[595, 505], [813, 477]]] },
    { start: [500, 90], goal: [500, 520], bells: [[150, 300], [850, 440]], ink: 2000, stars: [[235, 133], [556, 389], [959, 457]], sol: [[[560, 130], [245, 154]], [[62, 345], [760, 440]], [[983, 478], [590, 510]]] },
    { start: [110, 90], goal: [645, 380], walls: [[560, 0, 560, 620], [0, 320, 240, 320]], gates: [[80, 550, 910, 290]], tramps: [[740, 585, 0]], fog: [[570, 0, 420, 240]], ink: 800, stars: [[59, 145], [734, 369], [300, 467]], sol: [[[87, 147], [267, 96]], [[173, 523], [516, 441]]] },
    { start: [500, 90], goal: [840, 520], walls: [[500, 420, 500, 620]], bells: [[140, 440]], tramps: [[330, 585, 5]], mills: [[660, 270, 90, -2]], ink: 750, stars: [[336, 540], [53, 241], [738, 418]], sol: [[[417, 360], [638, 224]]] },
    { start: [110, 90], goal: [300, 520], walk: [420, 6], bells: [[880, 250]], walls: [[450, 330, 600, 330]], ink: 1200, stars: [[115, 166], [797, 300], [417, 432]], sol: [[[50, 170], [483, 326]], [[495, 418], [909, 290]]] }
];
