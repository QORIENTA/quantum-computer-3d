// QORIENTA · Interactive quantum computer model
// Shared by the offline browser viewer and the Node test suite.
(function () {
"use strict";
const parts = [
    {
        id: "vacuum",
        name: "Vacuum can",
        tag: "Thermal insulation",
        description: "The outer shell seals the refrigerator. Pumps remove air so very few gas molecules can carry heat from the warm walls to the cold hardware.",
        detail: "The cutaway lets you see inside. During operation, the shell closes around the entire assembly and seals against the top flange.",
    },
    {
        id: "top",
        name: "Top flange",
        tag: "≈ 300 K",
        description: "This plate forms the lid of the vacuum can. Sealed connectors called feedthroughs let electrical signals cross the lid without letting air in.",
        detail: "Follow a connector from the room temperature electronics above the flange to a microwave cable running down through the refrigerator.",
    },
    {
        id: "pulse",
        name: "Pulse tube cooler",
        tag: "Precooling",
        description: "The cooler draws heat from the 50 K and 4 K plates. It also chills incoming helium before the dilution cycle takes it further.",
        detail: "A compressor drives pressure changes in helium gas. Flexible copper links conduct heat from the plates while limiting vibration transfer.",
    },
    {
        id: "shield",
        name: "50 K plate and shield",
        tag: "≈ 50 K",
        description: "Heat can cross a vacuum as infrared radiation. The metal shield surrounding the colder stages intercepts radiation from the warm outer shell.",
        detail: "The shield connects to the first cold plate. Heat flows through that plate to the first stage of the pulse tube cooler.",
    },
    {
        id: "four",
        name: "4 K plate",
        tag: "≈ 4 K",
        description: "This plate draws heat from cables and provides a cold mounting point for electronics that would release too much heat near the qubits.",
        detail: "Look for the readout amplifier here. The second stage of the pulse tube cooler carries away the heat it generates.",
    },
    {
        id: "still",
        name: "Still",
        tag: "≈ 0.8 K",
        description: "The still keeps helium moving through the refrigerator. At this temperature, helium-3 evaporates more readily than helium-4, so the vapor contains mostly helium-3.",
        detail: "Pumps draw off the vapor. Removing helium-3 here draws more of it up from the mixing chamber below.",
    },
    {
        id: "cold",
        name: "Cold plate",
        tag: "≈ 100 mK",
        description: "Between the still and the mixing chamber, this plate intercepts heat traveling down the wiring before it reaches the coldest stage.",
        detail: "Clamps make thermal contact between cables and the plate. Attenuators mounted here can also draw heat from the center conductor.",
    },
    {
        id: "mix",
        name: "Mixing chamber",
        tag: "≈ 15 mK",
        description: "Two liquid layers meet here. As helium-3 moves from the concentrated layer into the dilute layer, it absorbs heat from its surroundings.",
        detail: "The chamber cools the metal plate supporting the chip enclosure. At 15 millikelvin, that plate is just 0.015 kelvin above absolute zero.",
    },
    {
        id: "input",
        name: "Microwave input line",
        tag: "Qubit control",
        description: "A coaxial cable carries carefully timed microwave pulses from the control electronics to the chip. Each pulse can change the state of a qubit.",
        detail: "Attenuators along the cable weaken both the pulses and unwanted noise. Distributing them across several plates spreads the heat they release.",
    },
    {
        id: "output",
        name: "Readout chain",
        tag: "Measurement",
        description: "A microwave signal picks up a small change that depends on the qubit state. The readout chain carries that signal back to the measurement electronics.",
        detail: "Isolators limit noise traveling back toward the chip. A cold amplifier near 4 K boosts the weak signal on its way out.",
    },
    {
        id: "package",
        name: "Shielded chip enclosure",
        tag: "Shielding",
        description: "The enclosure holds the chip in thermal contact with the coldest plate. Shielding helps keep stray electromagnetic fields from disturbing the circuits inside.",
        detail: "Connectors on the enclosure route control pulses to the chip and carry readout signals back to the amplifier chain.",
    },
    {
        id: "chip",
        name: "Qubit chip",
        tag: "Quantum processing",
        description: "Tiny superconducting circuits on this chip act as qubits. In a transmon qubit, a capacitor and a Josephson junction work together to create distinct energy levels.",
        detail: "The two lowest levels represent zero and one. A nearby circuit called a resonator responds differently to each state during readout.",
    },
];
const sources = [
    {
        title: "Bluefors · How a dilution refrigerator works",
        url: "https://bluefors.com/stories/how-does-a-dilution-refrigerator-work/",
    },
    {
        title: "IBM Quantum Learning · Running quantum circuits",
        url: "https://quantum.cloud.ibm.com/learning/en/courses/quantum-computing-in-practice/running-quantum-circuits",
    },
    {
        title: "Krinner et al. · Cryogenic wiring for superconducting circuits",
        url: "https://link.springer.com/article/10.1140/epjqt/s40507-019-0072-0",
    },
];
const pi = Math.PI, tau = pi * 2;
const steel = 0xadb9c5, light = 0xe3e8ed, dark = 0x4a5664, black = 0x222b37;
const gold = 0xf0b34e, brass = 0xb6823d, pale = 0xffcf73, copper = 0xcf7541, rose = 0xe49e6c, teal = 0x149997;
const rgb = (n) => [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
const polar = (a, r, y) => [r * Math.sin(a), y, r * Math.cos(a)];
const plus = ([a, b, c], [x, y, z]) => [a + x, b + y, c + z];
const minus = ([a, b, c], [x, y, z]) => [a - x, b - y, c - z];
const mul = ([a, b, c], t) => [a * t, b * t, c * t];
const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];
const unit = (p) => mul(p, 1 / (Math.hypot(...p) || 1));
function buildModel() {
    const meshes = [];
    const v = [], ns = [], cs = [], ix = [];
    function finish(id, offset, anchor) {
        meshes.push({ id, offset, anchor, positions: new Float32Array(v), normals: new Float32Array(ns),
            colors: new Float32Array(cs), indices: new Uint32Array(ix) });
        v.length = ns.length = cs.length = ix.length = 0;
    }
    function vert(p, n, c) { v.push(...p); ns.push(...n); cs.push(...rgb(c)); }
    function quad(a, b, c, d, col) {
        const i = v.length / 3, n = unit(cross(minus(b, a), minus(d, a)));
        for (const p of [a, b, c, d])
            vert(p, n, col);
        ix.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
    function box(p, size, c, angle = 0) {
        const h = size.map(x => x / 2);
        const point = (x, y, z) => plus(p, [x * h[0] * Math.cos(angle) + z * h[2] * Math.sin(angle), y * h[1], z * h[2] * Math.cos(angle) - x * h[0] * Math.sin(angle)]);
        for (const s of [-1, 1]) {
            quad(point(-s, -1, s), point(s, -1, s), point(s, 1, s), point(-s, 1, s), c);
            quad(point(s, -1, s), point(s, -1, -s), point(s, 1, -s), point(s, 1, s), c);
            quad(point(-1, s, s), point(1, s, s), point(1, s, -s), point(-1, s, -s), c);
        }
    }
    // Surface of revolution. A separate normal on each profile edge keeps milled rims crisp.
    function lathe(p, profile, col, N = 64, start = 0, span = tau) {
        for (let j = 0; j < profile.length - 1; j++) {
            const [r, y, c = col] = profile[j], [r2, y2] = profile[j + 1], d = Math.hypot(r2 - r, y2 - y);
            const base = v.length / 3;
            for (let i = 0; i <= N; i++) {
                const a = start + i * span / N, normal = polar(a, (y2 - y) / d, (r - r2) / d);
                vert(plus(p, polar(a, r, y)), normal, c);
                vert(plus(p, polar(a, r2, y2)), normal, c);
                const k = base + 2 * i;
                if (i < N) {
                    if (r)
                        ix.push(k, k + 2, k + 1);
                    if (r2)
                        ix.push(k + 2, k + 3, k + 1);
                }
            }
        }
    }
    function cylinder(p, r, h, c, n = 16) {
        lathe(p, [[0, -h / 2], [r, -h / 2], [r, h / 2], [0, h / 2]], c, n);
    }
    function tube(a, b, r, c, n = 8) {
        const d = unit(minus(b, a)), u = unit(cross(d, Math.abs(d[0]) > .8 ? [0, 1, 0] : [1, 0, 0])), w = cross(d, u);
        const k = v.length / 3;
        for (let i = 0; i < n; i++) {
            const f = i * tau / n, normal = plus(mul(u, Math.cos(f)), mul(w, Math.sin(f)));
            vert(plus(a, mul(normal, r)), normal, c);
            vert(plus(b, mul(normal, r)), normal, c);
            const j = k + 2 * i, l = k + 2 * ((i + 1) % n);
            ix.push(j, l, j + 1, l, l + 1, j + 1);
        }
    }
    function path(points, r, c, n = 7) {
        for (let j = 1; j < points.length; j++)
            tube(points[j - 1], points[j], r, c, n);
    }
    function drum(p, r, h, c, b = .02, N = 64) {
        const m = h / 2;
        lathe(p, [[0, -m], [r - b, -m], [r, -m + b], [r, m - b], [r - b, m], [0, m]], c, N);
    }
    function housing(r, high, low, c, half) {
        const start = pi - half, t = .038;
        lathe([0, 0, 0], [[r - t, low], [r, low], [r, high], [r - t, high], [r - t, low]], c, 44, start, half * 2);
        for (const s of [-1, 1]) {
            const a = pi + s * half;
            box(polar(a, r - t / 2, (low + high) / 2), [.027, high - low, .058], c, a);
            for (let i = 0; i < 7; i++)
                box(polar(a, r, (high - low) * (.05 + .15 * i) + low), [.054, .058, .075], dark, a);
        }
        for (const y of [high - .055, low + .055]) {
            lathe([0, y, 0], [[r - .045, -.045], [r + .04, -.045], [r + .04, .045], [r - .045, .045], [r - .045, -.045]], c, 44, start, half * 2);
        }
    }
    const ys = [2.38, 1.39, .43, -.4, -1.12, -1.85], rs = [1.92, 1.67, 1.44, 1.27, 1.13, 1.02];
    const bolts = (r, y, count, shift, c, sz) => {
        for (let j = 0; j < count; j++) {
            const p = polar(tau * (j + shift) / count, r, y);
            cylinder(p, sz, .044, c, 6);
            cylinder(plus(p, [0, .023, 0]), sz * .5, .004, black, 6);
        }
    };
    function plate(s, c) {
        const r = rs[s], y = ys[s], h = s === 0 ? .21 : .145;
        drum([0, y, 0], r, h, c);
        cylinder([0, y - h * .54, 0], r - .055, .035, s ? brass : dark, 64);
        lathe([0, y, 0], [[r - .092, h / 2], [r - .088, h / 2 + .007], [r - .066, h / 2 + .007], [r - .061, h / 2]], s ? brass : steel);
        bolts(r - .145, y + h / 2 + .02, s ? 20 : 32, .5, s ? light : steel, .035);
        if (s === 5)
            return;
        const end = ys[s + 1], length = y - end;
        for (let j = 0; j < 6; j++) {
            const a = tau * (j + .5) / 6, k = rs[s + 1] - .135;
            const p = polar(a, k, (y + end) / 2);
            cylinder(p, .032, length - .08, steel, 10);
            for (const height of [y - h / 2 - .064, end + .144]) {
                cylinder(polar(a, k, height), .065, .122, s ? brass : dark, 8);
                cylinder(polar(a, k, height + .01), .07, .025, s ? pale : steel, 10);
            }
        }
    }
    housing(1.843, 2.27, -2.98, steel, 1.64);
    // Lower end of the vacuum vessel is cut away in the same plane as its wall.
    lathe([0, -2.98, 0], [[0, -.05], [1.85, -.05], [1.85, .05], [0, .05]], steel, 42, pi - 1.64, 3.28);
    for (let i = 0; i < 13; i++) {
        const a = pi - 1.57 + i * 3.14 / 12;
        cylinder(polar(a, 1.85, 2.14), .059, .106, dark, 6);
        cylinder(polar(a, 1.845, -2.85), .055, .066, dark, 6);
    }
    finish("vacuum", [-2.97, -.36, -.58], [-1.845, .88, .105]);
    plate(0, steel);
    cylinder([0, 2.505, 0], 1.63, .044, dark, 64);
    cylinder([0, 2.538, 0], 1.56, .041, steel, 64);
    for (let i = 0; i < 12; i++) {
        const a = i * tau / 12, p = polar(a, 1.32, 2.605);
        cylinder(p, .171, .102, light);
        cylinder(plus(p, [0, .079, 0]), .122, .09, dark, 12);
        for (let j = 0; j < 4; j++) {
            const q = plus(p, polar(j * pi / 2, .078, .15));
            cylinder(q, .036, .09, gold, 6);
            cylinder(plus(q, [0, .049, 0]), .022, .012, black, 8);
        }
    }
    for (const x of [-.72, .6]) {
        drum([x, 2.63, -.38], .302, .178, steel, .019, 24);
        cylinder([x, 2.74, -.38], .22, .079, black, 24);
    }
    bolts(.7, 2.583, 10, 0, light, .032);
    for (const i of [-1, 1])
        path([[i * .73, 2.31, -.38], [i * .73, 1.98, -.38], [i * .53, 1.81, -.49], [i * .53, 1.53, -.49]], .056, steel, 12);
    finish("top", [0, 1.53, 0], [1.84, 2.4, .31]);
    // Two-stage pulse-tube head, cold fingers and heat straps.
    const base = [.29, 0, .28];
    const head = (y, r, h, c) => drum(plus(base, [0, y, 0]), r, h, c, .012, 24);
    head(2.63, .407, .15, dark);
    head(2.79, .322, .245, light);
    for (let i = 0; i < 5; i++)
        head(2.75 + i * .038, .333, .021, steel);
    head(3.01, .26, .2, teal);
    head(3.14, .289, .087, steel);
    for (const dx of [-.118, .118]) {
        cylinder(plus(base, [dx, 1.887, 0]), .088, .88, steel);
        cylinder(plus(base, [dx, .935, 0]), .053, .893, steel);
    }
    for (const y of [1.53, .579]) {
        head(y, .285, .13, copper);
        head(y + .077, .225, .033, pale);
        for (let j = -2; j <= 2; j++)
            path([[.47, y, .28 + j * .052], [.59, y + .035, .28 + j * .052], [.72, y - .052, .28 + j * .052]], .022, rose);
    }
    tube([.55, 2.875, .28], [.935, 2.875, .28], .073, steel, 16);
    finish("pulse", [2.58, 1.08, -.37], [.45, 3.07, .41]);
    housing(1.61, 1.313, -2.788, copper, 1.47);
    for (const i of [-1, 1]) {
        cylinder([i * .53, 1.332, -.49], .094, .186, brass);
        path([[i * .53, 1.27, -.49], [i * .53, .956, -.49], [i * .35, .847, -.37], [i * .35, .65, -.37]], .052, copper, 12);
    }
    plate(1, rose);
    finish("shield", [0, 1.02, 0], [-1.58, 1.4, .42]);
    plate(2, gold);
    drum([-.245, .619, -.215], .31, .23, steel);
    for (let i = 0; i < 5; i++)
        cylinder([-.245, .556 + .038 * i, -.215], .321, .017, copper, 26);
    finish("four", [0, .49, 0], [1.37, .43, .39]);
    plate(3, gold);
    drum([-.12, -.088, -.02], .308, .395, rose);
    cylinder([-.12, .15, -.02], .129, .161, steel);
    cylinder([-.12, -.286, -.02], .348, .084, pale, 28);
    finish("still", [0, -.04, 0], [-1.19, -.4, .35]);
    // Heat exchanger coil below the still.
    plate(4, gold);
    for (let i = 0; i < 2; i++) {
        const curve = [];
        for (let j = 0; j <= 90; j++)
            curve.push(polar(j * pi / 10 + i * pi, .265, -.49 - j * .0062));
        path(curve, .033, i ? rose : steel);
    }
    finish("cold", [0, -.57, 0], [1.08, -1.12, .29]);
    plate(5, pale);
    drum([0, -1.519, 0], .347, .456, copper);
    for (let i = 0; i < 5; i++)
        cylinder([0, -1.715 + i * .103, 0], .373, .04, pale, 32);
    cylinder([0, -1.256, 0], .202, .101, steel);
    finish("mix", [0, -1.1, 0], [-.975, -1.85, .3]);
    for (const side of [-1, 1]) {
        // Coax looms narrow at each thermal anchor. Several unbundled runs stay visible.
        const input = side === -1;
        for (let j = 0; j < 13; j++) {
            const a = side * (.217 + j * .103), p = (s, dy) => polar(a, rs[s] - .252, ys[s] + dy);
            for (let s = 0; s < 6; s++) {
                const color = input ? (j % 3 ? rose : pale) : (j % 3 ? steel : light);
                const start = p(s, -.086), end = s < 5 ? p(s + 1, .078) : polar(a, .565, -2.209);
                if (s === 5 && (j < 2 || j > 10))
                    continue;
                const lean = polar(a + .47, .026, 0);
                const mid = (t) => plus(start, mul(minus(end, start), t));
                path([start, plus(mid(.28), lean), plus(mid(.69), lean), end], .0135, color, 6);
                const connector = p(s, -.143);
                cylinder(connector, .036, .109, j % 2 ? gold : steel, 6);
                cylinder(p(s, -.215), .028, .036, black, 6);
                if (s !== 0)
                    cylinder(p(s, .118), .034, .079, brass, 6);
                if (s < 5 && input && j % 3 === 1) {
                    const p0 = plus(mid(.45), lean);
                    cylinder(p0, .048, .184, steel, 6);
                    cylinder(p0, .043, .113, gold, 8);
                }
            }
        }
        if (!input) {
            for (const [s, a] of [[2, .875], [5, .98], [5, .48]]) {
                const p = polar(a, rs[s] - .189, ys[s] + (s === 2 ? -.29 : .234));
                box(p, [.261, s === 2 ? .35 : .245, .184], s === 2 ? steel : brass, a);
                box(plus(p, polar(a, .101, 0)), [.211, s === 2 ? .26 : .183, .024], s === 2 ? dark : steel, a);
                for (const dy of [-1, 1])
                    cylinder(plus(p, [0, dy * (s === 2 ? .202 : .147), 0]), .051, .067, pale, 6);
            }
        }
        finish(input ? "input" : "output", [side * 1.89, 0, 1.18], input ? [-1.163, .023, .585] : [.96, .136, .81]);
    }
    drum([0, -2.002, 0], .779, .137, brass);
    cylinder([0, -2.109, 0], .642, .096, gold, 40);
    box([0, -2.267, 0], [1.065, .209, 1.065], gold);
    box([0, -2.395, 0], [1.149, .058, 1.149], brass);
    box([0, -2.44, 0], [1.007, .037, 1.007], 0x176069);
    for (let j = 0; j < 4; j++) {
        const a = j * pi / 2;
        for (let k = -3; k <= 3; k++) {
            const p = plus(polar(a, .558, -2.288), polar(a + pi / 2, k * .126, 0));
            box(p, [.081, .084, .128], steel, a);
            cylinder(plus(p, [0, .07, 0]), .044, .079, pale, 6);
        }
        for (let k = -7; k <= 7; k++)
            box(plus(polar(a, .435, -2.46), polar(a + pi / 2, k * .051, 0)), [.019, .012, .123], gold, a);
        cylinder(polar(a + pi / 4, .718, -2.44), .037, .049, steel, 6);
    }
    finish("package", [0, -1.69, 0], [.54, -2.29, .43]);
    // Enlarged die. Both sides are visible when the processor is inspected in isolation.
    box([0, -2.498, 0], [.789, .068, .789], 0x233454);
    for (const side of [-1, 1]) {
        const y = -2.498 + side * .035;
        const trace = (x, z, w, d, c, lift = .001) => box([x, y + side * lift, z], [w, .0018, d], c);
        for (let i = -2; i <= 2; i++)
            for (let j = -2; j <= 2; j++) {
                const x = i * .125, z = j * .125;
                for (const s of [-1, 1]) {
                    trace(x + .022 * s, z, .032, .067, 0xeecea0);
                    trace(x, z + s * .052, .022, .037, teal);
                }
                trace(x, z, .026, .006, light);
                trace(x + .061, z, .005, .085, gold);
                trace(x + .077, z - .042, .035, .005, gold);
            }
        for (let j = -11; j <= 11; j++)
            for (const s of [-1, 1]) {
                trace(j * .031, .356 * s, .017, .054, gold);
                trace(.356 * s, j * .031, .054, .017, gold);
            }
    }
    finish("chip", [0, -2.39, .03], [.36, -2.515, .358]);
    return meshes;
}
const startView = { yaw: .24, pitch: .244, zoom: 1, spread: 0, selected: 0, isolated: false, panX: 0, panY: 0 };
const square = (x) => x * x;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
// A studio reflection map for brushed metal, in camera space. Two strip lights,
// a warm key and a cool edge light keep cylindrical parts legible as they turn.
function reflectance() {
    const values = new Float32Array(256 * 256 * 2);
    for (let y = 0; y < 256; y++)
        for (let x = 0; x < 256; x++) {
            const nx = (x - 127.5) / 127.5, ny = (y - 127.5) / 127.5, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
            const key = Math.max(0, -.46 * nx + .75 * ny + .43 * nz);
            const band = (c, w) => Math.exp(-square((nx - c) / w));
            const strips = (band(-.6, .115) * .73 + band(.44, .045) * .71 + band(.66, .21) * .44 + band(-.08, .17) * .23) * Math.max(0, 1 - ny * ny);
            const rim = Math.pow(1 - nz, 3);
            const shiny = Math.pow(key, 24) * .46 + Math.pow(Math.max(0, .26 * nx + .96 * ny + .105 * nz), 28) * .46;
            const i = 2 * (x + 256 * y);
            values[i] = .236 + .375 * key + .15 * Math.max(0, ny) + strips + .23 * rim + shiny;
            values[i + 1] = strips * strips * .43 + .148 * rim + shiny * .43;
        }
    return values;
}
function makeRenderer() {
    const meshes = buildModel().map(m => ({ ...m, screen: new Float32Array(m.positions.length),
        shade: new Float32Array(m.positions.length / 3), x: 0, y: 0, z: 0 }));
    const studio = reflectance();
    let depth = new Float32Array(0), ids = new Uint8Array(0), width = 0, height = 0;
    function render(view, w, h, pixels) {
        if (w !== width || h !== height) {
            width = w;
            height = h;
            depth = new Float32Array(w * h);
            ids = new Uint8Array(w * h);
        }
        depth.fill(-Infinity);
        ids.fill(255);
        pixels.fill(0);
        const ca = Math.cos(view.yaw), sa = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
        const split = view.isolated ? 0 : view.spread;
        let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
        for (let i = 0; i < meshes.length; i++) {
            if (view.isolated && i !== view.selected)
                continue;
            const m = meshes[i], p = m.positions, screen = m.screen, n = m.normals;
            const dx = m.offset[0] * split, dy = m.offset[1] * split, dz = m.offset[2] * split;
            m.x = dx * ca - dz * sa;
            m.y = sp * (dx * sa + dz * ca) - cp * dy;
            m.z = cp * (dx * sa + dz * ca) + sp * dy;
            for (let k = 0; k < p.length; k += 3) {
                const z = p[k] * sa + p[k + 2] * ca;
                const x = p[k] * ca - p[k + 2] * sa + m.x, y = sp * z - cp * p[k + 1] + m.y;
                screen[k] = x;
                screen[k + 1] = y;
                screen[k + 2] = cp * z + sp * p[k + 1] + m.z;
                if (x < left)
                    left = x;
                if (x > right)
                    right = x;
                if (y < top)
                    top = y;
                if (y > bottom)
                    bottom = y;
                const nz = n[k] * sa + n[k + 2] * ca;
                const u = clamp(Math.round(127.5 * (1 + n[k] * ca - n[k + 2] * sa)), 0, 255);
                const v = clamp(Math.round(127.5 * (1 + cp * n[k + 1] - sp * nz)), 0, 255);
                screenNormal(m, k, u, v);
            }
        }
        const scale = Math.min(w * .83 / (right - left), h * (view.isolated ? .75 : .9) / (bottom - top)) * view.zoom;
        const cx = (.5 + view.panX) * w - (left + right) * .5 * scale, cy = (.5 + view.panY) * h - (top + bottom) * .5 * scale;
        for (let i = 0; i < meshes.length; i++) {
            if (view.isolated && i !== view.selected)
                continue;
            const m = meshes[i], p = m.screen, c = m.colors, idx = m.indices, n = m.shade;
            const active = i === view.selected && !view.isolated;
            for (let k = 0; k < p.length; k += 3) {
                p[k] = cx + p[k] * scale;
                p[k + 1] = cy + p[k + 1] * scale;
            }
            for (let j = 0; j < idx.length; j += 3) {
                const a = idx[j] * 3, b = idx[j + 1] * 3, d = idx[j + 2] * 3;
                const x = p[a], y = p[a + 1], bx = p[b] - x, by = p[b + 1] - y, dx = p[d] - x, dy = p[d + 1] - y;
                const det = bx * dy - by * dx;
                if (det >= -1e-7)
                    continue;
                const x0 = Math.max(0, Math.ceil(Math.min(x, p[b], p[d]))), x1 = Math.min(w - 1, Math.floor(Math.max(x, p[b], p[d])));
                const y0 = Math.max(0, Math.ceil(Math.min(y, p[b + 1], p[d + 1]))), y1 = Math.min(h - 1, Math.floor(Math.max(y, p[b + 1], p[d + 1])));
                if (x0 > x1 || y0 > y1)
                    continue;
                const ux = dy / det, uy = -dx / det, vx = -by / det, vy = bx / det;
                const z = p[a + 2], dz1 = p[b + 2] - z, dz2 = p[d + 2] - z;
                const na = n[idx[j]], nb = n[idx[j + 1]], nc = n[idx[j + 2]];
                const u0 = na % 256, v0 = na >> 8, du1 = nb % 256 - u0, du2 = nc % 256 - u0, dv1 = (nb >> 8) - v0, dv2 = (nc >> 8) - v0;
                const red = c[a] * (active ? .64 : 1) * 255, green = (c[a + 1] + (active ? .08 : 0)) * 255, blue = (c[a + 2] + (active ? .247 : 0)) * 255;
                const horizontal = m.normals[a + 1] > .999 && (i < 8 || i === 10) && Math.abs(det) > scale * scale * .008;
                const hub = horizontal && Math.abs(m.positions[a]) + Math.abs(m.positions[a + 2]) < .001;
                const hubB = horizontal && Math.abs(m.positions[b]) + Math.abs(m.positions[b + 2]) < .001;
                const metal = Math.min(1, (c[a] + c[a + 1] + c[a + 2]) * .66);
                for (let py = y0; py <= y1; py++) {
                    let u = ux * (x0 - x) + uy * (py - y), v = vx * (x0 - x) + vy * (py - y);
                    for (let px = x0, t = py * w + x0; px <= x1; px++, t++, u += ux, v += vx) {
                        if (u < -.00001 || v < -.00001 || u + v > 1.00001)
                            continue;
                        const zHit = z + dz1 * u + dz2 * v;
                        if (zHit <= depth[t])
                            continue;
                        depth[t] = zHit;
                        ids[t] = i;
                        const uv = (((u0 + du1 * u + du2 * v + .5) | 0) + (((v0 + dv1 * u + dv2 * v + .5) | 0) << 8)) * 2;
                        let intensity = studio[uv], highlight = studio[uv + 1] * metal;
                        if (horizontal) {
                            const radius = hub ? u + v : hubB ? 1 - u : 1 - v;
                            const brush = 1 - .064 * ((radius * 129) % 1) - .042 * ((px * 13 + py * 17) % 7) / 7;
                            const level = (i === 0 ? .44 : .68) + radius * .32;
                            const shadow = view.isolated ? 1 : level + split * (1 - level) * .67;
                            intensity *= brush * shadow;
                            highlight *= shadow;
                        }
                        const off = t * 4;
                        pixels[off] = intensity * red + highlight * 206;
                        pixels[off + 1] = intensity * green + highlight * 231 + (active ? 17 : 0);
                        pixels[off + 2] = intensity * blue + highlight * 255 + (active ? 28 : 0);
                        pixels[off + 3] = 255;
                    }
                }
            }
        }
        const current = meshes[view.selected], anchor = current.anchor, ax = anchor[0], ay = anchor[1], az = anchor[2];
        return { x: (cx + scale * (ca * ax - sa * az + current.x)) / w,
            y: (cy + scale * (sp * (sa * ax + ca * az) - cp * ay + current.y)) / h };
    }
    function pick(x, y) {
        let best = 255, dist = Infinity;
        const r = Math.max(3, Math.floor(width * .009));
        for (let dy = -r; dy <= r; dy++)
            for (let dx = -r; dx <= r; dx++) {
                const px = Math.round(x * width) + dx, py = Math.round(y * height) + dy;
                if (px < 0 || px >= width || py < 0 || py >= height)
                    continue;
                const id = ids[py * width + px], d = dx * dx + dy * dy;
                if (id !== 255 && d < dist) {
                    best = id;
                    dist = d;
                }
            }
        return best === 255 ? -1 : best;
    }
    return { render, pick };
}
function screenNormal(m, k, u, v) { m.shade[k / 3] = u + (v << 8); }

const model = Object.freeze({parts, sources, buildModel, makeRenderer, startView});
if (typeof module !== "undefined" && module.exports) module.exports = model;
else window.QuantumModel = model;
})();
