/* 🛤️ Treinkamer, het rekenwerk: welke stukjes spoor op elkaar passen en waar de trein dan rijdt. Geen scherm, alleen
   getallen. Het tekenen en aanraken staat in treinkamer.js.
   Een stukje is { k: soort, x, y: vakje, r: draai (kwartslagen; 4-7 = gespiegeld), s: stand van een wissel }.
   Zijden van een vakje: 0 = boven, 1 = rechts, 2 = onder, 3 = links. */
const TN_W = 10;
const TN_H = 8;
const TN_C = 100;                 // size of a square
const TN_DX = [0, 1, 0, -1];
const TN_DY = [-1, 0, 1, 0];
const TN_GAP = 60;                // from the middle of one carriage to the next
const TN_HALF = 28;               // half a carriage
const TN_MAX_CARS = 5;            // the smallest circle is 314 long, so this always fits
// routes = which sides are joined when r = 0; turns = how many ways it can lie
const TN_KINDS = {
    recht: { routes: [[3, 1]], turns: 2, name: 'recht stuk' },
    bocht: { routes: [[2, 1]], turns: 4, name: 'bocht' },
    wissel: { routes: [[3, 1], [3, 2]], turns: 8, name: 'wissel' },
    kruis: { routes: [[3, 1], [0, 2]], turns: 1, name: 'kruising' },
    brug: { routes: [[3, 1], [0, 2]], turns: 2, name: 'brug' },
    tunnel: { routes: [[3, 1]], turns: 2, name: 'tunnel' },
    station: { routes: [[3, 1]], turns: 4, name: 'station' },
    overweg: { routes: [[3, 1]], turns: 2, name: 'overweg' },
    verf: { routes: [[3, 1]], turns: 2, name: 'regenboogpoort' },
    turbo: { routes: [[3, 1]], turns: 2, name: 'turbo' }
};
const TN_SPECIAL = ['tunnel', 'station', 'overweg', 'verf', 'turbo'];

const tnOpp = (side) => (side + 2) % 4;
const tnInside = (x, y) => x >= 0 && y >= 0 && x < TN_W && y < TN_H;
const tnPlain = (p) => p.k === 'recht' || p.k === 'bocht';
function tnFind(ps, x, y) { return ps.find(p => p.x === x && p.y === y); }

function tnRoutes(p) {
    return TN_KINDS[p.k].routes.map(t => t.map(side => ((p.r > 3 && side % 2 === 0 ? 2 - side : side) + p.r) % 4));
}
function tnSides(p) { return [...new Set(tnRoutes(p).flat())]; }

// In at one side, out at the other. A train coming from the side track pushes the switch over by itself.
function tnOut(p, side, push) {
    const all = tnRoutes(p);
    const fit = all.filter(t => t.includes(side));
    if (!fit.length) return -1;
    const t = fit.length > 1 ? fit[p.s || 0] : fit[0];
    if (push && p.k === 'wissel') p.s = all.indexOf(t);
    return t[0] === side ? t[1] : t[0];
}

// The piece that is joined to this side, if any
function tnNext(ps, p, side) {
    const q = tnFind(ps, p.x + TN_DX[side], p.y + TN_DY[side]);
    return q && tnSides(q).includes(tnOpp(side)) ? q : null;
}
function tnJoined(ps, p) { return tnSides(p).filter(side => tnNext(ps, p, side)).length; }

// Every loose end: the piece, the side, and the square the next piece should go
function tnEnds(ps) {
    return ps.flatMap(p => tnSides(p).filter(side => !tnNext(ps, p, side)).map(side => {
        const x = p.x + TN_DX[side], y = p.y + TN_DY[side];
        return { p, side, x, y, free: tnInside(x, y) && !tnFind(ps, x, y) };
    }));
}
// Sides of an empty square where a loose end is waiting
function tnWaiting(ps, x, y) {
    return [0, 1, 2, 3].filter(side => {
        const q = tnFind(ps, x + TN_DX[side], y + TN_DY[side]);
        return q && tnSides(q).includes(tnOpp(side));
    });
}

// The best way to lay a piece here. wish = the side it would be nice to go to; keep = how it lies now
function tnFit(ps, k, x, y, keep = 0, wish = -1) {
    const rest = ps.filter(p => p.x !== x || p.y !== y);
    const wait = tnWaiting(rest, x, y);
    let best = 0, top = -Infinity;
    for (let r = 0; r < TN_KINDS[k].turns; r++) {
        const mine = tnSides({ k, r });
        let score = r === keep ? 0.2 : 0;
        for (let side = 0; side < 4; side++) {
            const nx = x + TN_DX[side], ny = y + TN_DY[side];
            if (mine.includes(side)) score += wait.includes(side) ? 4 : !tnInside(nx, ny) ? -2 : tnFind(rest, nx, ny) ? -1.5 : side === wish ? 0.6 : 0;
            else if (wait.includes(side)) score -= 1;
        }
        if (score > top) { top = score; best = r; }
    }
    return best;
}

// The plain piece that joins exactly these sides
function tnFromSides(sides) {
    const k = sides.length === 4 ? 'kruis' : sides.length === 3 ? 'wissel' : sides[0] === tnOpp(sides[1]) ? 'recht' : 'bocht';
    for (let r = 0; r < TN_KINDS[k].turns; r++) if (tnSides({ k, r }).every(side => sides.includes(side))) return { k, r };
    return null;
}

// Going around in the same direction as the last bend before this end, so four bends make a circle
function tnWish(ps, end) {
    let p = end.p, out = end.side;
    for (let i = 0; i < 70 && p; i++) {
        const inn = tnOut(p, out);
        if (inn < 0) break;
        if (inn !== tnOpp(out)) return (end.side + out - tnOpp(inn) + 4) % 4;
        p = tnNext(ps, p, inn);
        out = tnOpp(inn);
    }
    // No bend yet: towards the middle of the board
    return end.side % 2 ? (end.y < TN_H / 2 ? 2 : 0) : (end.x < TN_W / 2 ? 1 : 3);
}

// Squares from one loose end to another. over = may also cross straight pieces.
// Without b: to the nearest straight piece, which gets a switch
function tnRoad(ps, a, b, over) {
    const queue = [{ x: a.x, y: a.y, d: a.side, prev: null }];
    const seen = new Set([[a.x, a.y, a.side].join()]);
    while (queue.length) {
        const c = queue.shift();
        const here = tnFind(ps, c.x, c.y);
        for (const d of here ? [c.d] : [c.d, (c.d + 1) % 4, (c.d + 3) % 4]) {
            const x = c.x + TN_DX[d], y = c.y + TN_DY[d], id = [x, y, d].join();
            const q = tnFind(ps, x, y);
            if (b ? c.x === b.x && c.y === b.y && d === tnOpp(b.side) : q && q.k === 'recht' && !tnSides(q).includes(d) && tnJoined(ps, q) === 2) {
                const road = b ? [] : [{ x, y, sides: [...tnSides(q), tnOpp(d)] }];
                for (let n = c, out = d; n; out = n.d, n = n.prev) road.unshift({ x: n.x, y: n.y, sides: [tnOpp(n.d), out] });
                return new Set(road.map(n => n.x + ',' + n.y)).size === road.length ? road : null;
            }
            if (!tnInside(x, y) || seen.has(id)) continue;
            if (q && !(over && q.k === 'recht' && !tnSides(q).includes(d))) continue;
            seen.add(id);
            queue.push({ x, y, d, prev: c });
        }
    }
    return null;
}

// 🪄 The shortest way to join two loose ends (or else one end to the rest of the track): a list of pieces to lay, or null
function tnMend(ps) {
    const ends = tnEnds(ps).filter(e => e.free);
    for (const [over, pairs] of [[false, true], [true, true], [false, false]]) {
        let best = null;
        ends.forEach((a, i) => (pairs ? ends.slice(i + 1) : [null]).forEach(b => {
            const road = tnRoad(ps, a, b, over);
            if (road && (!best || road.length < best.length)) best = road;
        }));
        if (best) return best.map(n => ({ x: n.x, y: n.y, s: 0, ...(tnFind(ps, n.x, n.y) && n.sides.length < 3 ? { k: 'kruis', r: 0 } : tnFromSides(n.sides)) }));
    }
    return null;
}

/* Voorbeelden: rondjes van hoekpunt naar hoekpunt, en welke vakjes iets bijzonders zijn */
const TN_SAMPLES = [
    { loops: [[[1, 1], [8, 1], [8, 6], [1, 6]]], extra: { '4,1': 'station', '4,6': 'tunnel', '5,6': 'tunnel', '8,4': 'overweg', '1,3': 'verf' } },
    { loops: [[[1, 1], [5, 1], [5, 6], [8, 6], [8, 4], [1, 4]]], extra: { '5,4': 'brug', '3,1': 'station', '7,6': 'station', '7,4': 'verf', '3,4': 'tunnel' } },
    { loops: [[[1, 0], [8, 0], [8, 7], [1, 7]], [[4, 0], [8, 0], [8, 7], [4, 7]]], extra: { '2,0': 'station', '4,3': 'tunnel', '8,3': 'overweg', '1,4': 'station', '6,7': 'turbo', '6,0': 'verf' } },
    { loops: [[[0, 1], [3, 1], [3, 6], [6, 6], [6, 1], [9, 1], [9, 4], [0, 4]]], extra: { '3,4': 'brug', '6,4': 'brug', '1,1': 'station', '8,1': 'station', '4,6': 'tunnel', '5,6': 'tunnel', '0,3': 'turbo' } }
];
function tnSample({ loops, extra }) {
    const at = {};
    loops.forEach(corners => corners.forEach(([x, y], i) => {
        const [tx, ty] = corners[(i + 1) % corners.length];
        const d = tx > x ? 1 : tx < x ? 3 : ty > y ? 2 : 0;
        for (; x !== tx || y !== ty; x += TN_DX[d], y += TN_DY[d]) {
            (at[x + ',' + y] = at[x + ',' + y] || new Set()).add(d);
            const next = (x + TN_DX[d]) + ',' + (y + TN_DY[d]);
            (at[next] = at[next] || new Set()).add(tnOpp(d));
        }
    }));
    return Object.entries(at).map(([id, sides]) => {
        const [x, y] = id.split(',').map(Number);
        const p = { x, y, s: 0, ...tnFromSides([...sides]) };
        if (extra[id]) p.k = extra[id];
        return p;
    });
}

/* ─── De trein ───
   legs = de stukjes waar de trein op staat (en net voor hem), achter elkaar gelegd als een lange lijn; s0 = waar het
   stukje op die lijn begint. s = het midden van de locomotief, elke wagon rijdt TN_GAP daarachter. */
function tnLeg(p, a, b, s0) { return { p, a, b, s0, len: a === tnOpp(b) ? TN_C : TN_C * Math.PI / 4 }; }
const tnBegin = (t) => t.legs[0].s0;
const tnFinish = (t) => { const l = t.legs[t.legs.length - 1]; return l.s0 + l.len; };
const tnNose = (t) => t.s + TN_HALF;
const tnTail = (t) => t.s - (t.n - 1) * TN_GAP - TN_HALF;

// Is there more track at the front (dir 1) or behind the last carriage (dir -1)?
function tnAhead(ps, t, dir) {
    const l = dir > 0 ? t.legs[t.legs.length - 1] : t.legs[0];
    return tnNext(ps, l.p, dir > 0 ? l.b : l.a);
}
function tnGrow(ps, t, dir) {
    const q = tnAhead(ps, t, dir);
    if (!q) return false;
    if (dir > 0) {
        const inn = tnOpp(t.legs[t.legs.length - 1].b);
        t.legs.push(tnLeg(q, inn, tnOut(q, inn, true), tnFinish(t)));
    } else {
        const inn = tnOpp(t.legs[0].a);
        const leg = tnLeg(q, tnOut(q, inn, true), inn, 0);
        leg.s0 = tnBegin(t) - leg.len;
        t.legs.unshift(leg);
    }
    return true;
}
function tnTrim(t) {
    t.legs = t.legs.filter(l => l.s0 + l.len > tnTail(t) && l.s0 < tnNose(t));
}

// Put a train of n carriages on this piece; a short track gets a shorter train
function tnSeat(ps, p, n) {
    for (; n > 0; n--) {
        const [a, b] = tnRoutes(p)[p.k === 'wissel' ? p.s || 0 : 0];
        const t = { legs: [tnLeg(p, a, b, 0)], n, s: 0, dir: 1 };
        t.s = t.legs[0].len / 2;
        const back = () => { while (tnTail(t) < tnBegin(t) && tnGrow(ps, t, -1)); };
        back();
        t.s += Math.max(0, tnBegin(t) - tnTail(t));
        while (tnNose(t) > tnFinish(t) && tnGrow(ps, t, 1));
        t.s -= Math.max(0, tnNose(t) - tnFinish(t));
        back();
        if (tnTail(t) >= tnBegin(t) - 0.01) { tnTrim(t); return t; }
    }
    return null;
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
    return { x: (f.x + b.x) / 2, y: (f.y + b.y) / 2, a: Math.atan2(f.y - b.y, f.x - b.x) * 180 / Math.PI, leg: m.leg, s };
}

// Does the track go on forever from here, both ways?
function tnRound(ps, p) {
    return tnRoutes(p)[p.k === 'wissel' ? p.s || 0 : 0].every(start => {
        let q = p, out = start;
        for (let i = 0; i < 160; i++) {
            const n = tnNext(ps, q, out);
            if (!n) return false;
            out = tnOut(n, tnOpp(out));
            q = n;
            if (q === p) return true;
        }
        return true;
    });
}
