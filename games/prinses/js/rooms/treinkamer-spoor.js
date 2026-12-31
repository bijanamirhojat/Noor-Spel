/* 🛤️ Treinkamer, het rekenwerk: van een lijn over de vakjes naar een rond spoor, en waar de trein dan rijdt. Geen
   scherm, alleen getallen. Het tekenen en aanraken staat in treinkamer.js.
   Een spoor is altijd één rondje. Een stukje is { k: soort, x, y: vakje, r: aantal kwartslagen }.
   Zijden van een vakje: 0 = boven, 1 = rechts, 2 = onder, 3 = links. */
const TN_W = 6;
const TN_H = 5;
const TN_C = 100;                 // size of a square
const TN_DX = [0, 1, 0, -1];
const TN_DY = [-1, 0, 1, 0];
const TN_GAP = 60;                // from the middle of one carriage to the next
const TN_HALF = 28;               // half a carriage
const TN_MAX_CARS = 5;            // the smallest circle is 314 long, so this always fits
// routes = which sides are joined when r = 0; turns = how many ways it can lie
const TN_KINDS = {
    recht: { routes: [[3, 1]], turns: 2 },
    bocht: { routes: [[2, 1]], turns: 4 },
    brug: { routes: [[3, 1], [0, 2]], turns: 1 },
    station: { routes: [[3, 1]], turns: 2, name: 'station' },
    tunnel: { routes: [[3, 1]], turns: 2, name: 'tunnel' },
    overweg: { routes: [[3, 1]], turns: 2, name: 'overweg' },
    verf: { routes: [[3, 1]], turns: 2, name: 'regenboogpoort' },
    turbo: { routes: [[3, 1]], turns: 2, name: 'turbo' }
};
const TN_THINGS = ['station', 'tunnel', 'overweg', 'verf', 'turbo'];   // take the place of a straight piece

const tnOpp = (side) => (side + 2) % 4;
const tnInside = (x, y) => x >= 0 && y >= 0 && x < TN_W && y < TN_H;
function tnFind(ps, x, y) { return ps.find(p => p.x === x && p.y === y); }
function tnRoutes(p) { return TN_KINDS[p.k].routes.map(t => t.map(side => (side + p.r) % 4)); }
function tnSides(p) { return tnRoutes(p).flat(); }

// In at one side, out at the other
function tnOut(p, side) {
    const t = tnRoutes(p).find(q => q.includes(side));
    return t[0] === side ? t[1] : t[0];
}
// The piece that is joined to this side, if any
function tnNext(ps, p, side) {
    const q = tnFind(ps, p.x + TN_DX[side], p.y + TN_DY[side]);
    return q && tnSides(q).includes(tnOpp(side)) ? q : null;
}

/* ─── Van lijn naar spoor ───
   line = squares next to each other, in order. The same square twice (straight across) is a bridge. */
const tnSame = (a, b) => a.x === b.x && a.y === b.y;
function tnDir(a, b) { return [0, 1, 2, 3].find(d => a.x + TN_DX[d] === b.x && a.y + TN_DY[d] === b.y); }

// The pieces under a line. round = the last square goes on to the first
function tnTrack(line, round) {
    const n = line.length, ps = [];
    line.forEach((c, i) => {
        const from = i || round ? tnDir(c, line[(i + n - 1) % n]) : undefined;
        const to = i < n - 1 || round ? tnDir(c, line[(i + 1) % n]) : undefined;
        // An end just looks straight ahead
        const a = from ?? (to === undefined ? 3 : tnOpp(to)), b = to ?? tnOpp(a);
        const there = tnFind(ps, c.x, c.y);
        if (there) { there.k = 'brug'; there.r = 0; return; }
        const k = a === tnOpp(b) ? 'recht' : 'bocht';
        for (let r = 0; r < TN_KINDS[k].turns; r++) {
            const p = { k, x: c.x, y: c.y, r };
            if (tnSides(p).includes(a) && tnSides(p).includes(b)) { ps.push(p); break; }
        }
    });
    return ps;
}

// May the line go on from its last square to this side? Gives the squares it adds (two when it goes over itself),
// or null. Back at the first square is no step: the circle is closed then
function tnStep(line, side) {
    const last = line[line.length - 1];
    const a = { x: last.x + TN_DX[side], y: last.y + TN_DY[side] };
    if (!tnInside(a.x, a.y)) return null;
    const times = line.filter(c => tnSame(c, a)).length;
    if (!times) return [a];
    // Straight across an older straight piece, and there must be room on the other side
    const i = line.findIndex(c => tnSame(c, a));
    if (times > 1 || !i || i === line.length - 1) return null;
    const inn = tnDir(a, line[i - 1]), out = tnDir(a, line[i + 1]);
    if (inn !== tnOpp(out) || inn % 2 === side % 2) return null;
    const b = { x: a.x + TN_DX[side], y: a.y + TN_DY[side] };
    return tnInside(b.x, b.y) && !line.some(c => tnSame(c, b)) ? [a, b] : null;
}

// The rest of the way back to the first square: as few squares, bends and bridges as possible. null = no way
function tnHome(line) {
    const first = line[0], n = line.length;
    const open = [{ line, d: n > 1 ? tnDir(line[n - 2], line[n - 1]) : 1, cost: 0 }];
    const seen = new Set();
    while (open.length) {
        const at = open.reduce((m, o, i) => o.cost < open[m].cost ? i : m, 0);
        const { line: l, d, cost } = open.splice(at, 1)[0];
        const c = l[l.length - 1], id = [c.x, c.y, d].join();
        if (seen.has(id)) continue;
        seen.add(id);
        // Next to the first square, and not just turned around: done
        const close = tnDir(c, first);
        if (close !== undefined && l.length > 3 && close !== tnOpp(d)) return l;
        for (const side of [d, (d + 1) % 4, (d + 3) % 4]) {
            const add = tnStep(l, side);
            if (add) open.push({ line: l.concat(add), d: side, cost: cost + add.length + (side === d ? 0 : 0.4) + (add.length > 1 ? 2 : 0) });
        }
    }
    return null;
}

// Any line becomes a circle; is there no way back from the end, then the last bit goes
function tnClose(line) {
    for (let l = line.slice(); l.length > 1; l = l.slice(0, -1)) {
        const last = l[l.length - 1];
        // Not on a bridge: it would end halfway
        if (l.filter(c => tnSame(c, last)).length > 1) continue;
        const all = tnHome(l);
        if (all) return all;
    }
    return null;
}

/* ─── De trein ───
   legs = de stukjes waar de trein op staat (en net voor hem), achter elkaar gelegd als een lange lijn; s0 = waar het
   stukje op die lijn begint. s = het midden van de locomotief, elke wagon rijdt TN_GAP daarachter. */
function tnLeg(p, a, b, s0) { return { p, a, b, s0, len: a === tnOpp(b) ? TN_C : TN_C * Math.PI / 4 }; }
const tnBegin = (t) => t.legs[0].s0;
const tnFinish = (t) => { const l = t.legs[t.legs.length - 1]; return l.s0 + l.len; };
const tnNose = (t) => t.s + TN_HALF;
const tnTail = (t) => t.s - (t.n - 1) * TN_GAP - TN_HALF;

function tnGrow(ps, t) {
    const l = t.legs[t.legs.length - 1], inn = tnOpp(l.b), q = tnNext(ps, l.p, l.b);
    t.legs.push(tnLeg(q, inn, tnOut(q, inn), tnFinish(t)));
}
function tnTrim(t) { t.legs = t.legs.filter(l => l.s0 + l.len > tnTail(t) && l.s0 < tnNose(t)); }

// Put a train of n carriages on this piece
function tnSeat(ps, p, n) {
    const [a, b] = tnRoutes(p)[0];
    const t = { legs: [tnLeg(p, a, b, 0)], n, s: 0 };
    t.s = t.legs[0].len / 2;
    while (tnTail(t) < tnBegin(t)) {
        const l = t.legs[0], inn = tnOpp(l.a), q = tnNext(ps, l.p, l.a);
        const leg = tnLeg(q, tnOut(q, inn), inn, 0);
        leg.s0 = tnBegin(t) - leg.len;
        t.legs.unshift(leg);
    }
    while (tnNose(t) > tnFinish(t)) tnGrow(ps, t);
    tnTrim(t);
    return t;
}

function tnPoint(t, s) {
    const l = t.legs.find(q => s <= q.s0 + q.len) || t.legs[t.legs.length - 1];
    const k = (s - l.s0) / l.len, h = TN_C / 2;
    const cx = (l.p.x + 0.5) * TN_C, cy = (l.p.y + 0.5) * TN_C;
    const ax = TN_DX[l.a] * h, ay = TN_DY[l.a] * h, bx = TN_DX[l.b] * h, by = TN_DY[l.b] * h;
    if (l.a === tnOpp(l.b)) return { x: cx + ax + (bx - ax) * k, y: cy + ay + (by - ay) * k, leg: l };
    const c = 1 - Math.cos(k * Math.PI / 2), d = 1 - Math.sin(k * Math.PI / 2);
    return { x: cx + ax * d + bx * c, y: cy + ay * d + by * c, leg: l };
}
// Where carriage i is, and which way it points
function tnCar(t, i) {
    const s = t.s - i * TN_GAP, m = tnPoint(t, s), f = tnPoint(t, s + 16), b = tnPoint(t, s - 16);
    return { x: (f.x + b.x) / 2, y: (f.y + b.y) / 2, a: Math.atan2(f.y - b.y, f.x - b.x) * 180 / Math.PI, leg: m.leg };
}
