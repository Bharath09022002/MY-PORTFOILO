// Deep space: the particle scene behind every section. Plain WebGL, no library.
// Hero black hole -> About galaxy -> Services worlds -> Experience comet -> Skills and Projects Earth -> Process black hole -> Contact "BP".
//
// Every shape is a list of the same COUNT points, so any shape can morph into the next one.
// Each point is x, y, z, tone, u. tone: 0 accent, 1 light, 2 cool. u tells the vertex shader how the point moves.

const TAU = Math.PI * 2;
const { sin, cos, PI, abs, sqrt, floor, max, min, exp } = Math;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => max(a, min(b, v));

// Seeded, so the scene looks the same on every visit
let seed = 20261229;
const random = () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const gauss = () => (random() + random() + random() + random() - 2) * 0.85;

/* ---------- Shapes: each returns a function that makes point i (t = i / count) ---------- */

const star = () => {
    const a = random() * TAU;
    const r = 1.5 + random() * 2.6;
    return [cos(a) * r, (random() - 0.5) * 3.4, sin(a) * r * 0.5 - 0.4, random() < 0.2 ? 0 : 1.5, -1];
};

// Gas in uneven rings. The bending of light around the hole happens in the shader.
const hole = () => {
    const rings = Array.from({ length: 46 }, () => [0.40 + random() ** 1.5 * 0.62, 0.002 + random() * 0.014, random()]);
    return (i, t) => {
        if (t > 0.955) return star();
        if (t > 0.915) { const p = random() * TAU; return [cos(p), sin(p), 0, 1, -2]; }
        const k = rings[floor(random() * rings.length)];
        const r = random() < 0.30 ? 0.40 + random() ** 1.7 * 0.70 : k[0] + gauss() * k[1] * 2;
        const a = random() * TAU;
        return [cos(a) * r, gauss() * 0.012 * r, sin(a) * r, r < 0.56 ? 0.7 : r < 0.85 ? k[2] * 0.5 : 0, random()];
    };
};

const galaxy = () => (i, t) => {
    if (t > 0.96) return star();
    if (t < 0.20) {
        const r = random() ** 2 * 0.36, a = random() * TAU, f = random() * 2 - 1, q = sqrt(1 - f * f);
        return [cos(a) * q * r, f * r * 0.6, sin(a) * q * r, 0.8, 0.5];
    }
    const s = random() ** 0.62, dust = random() < 0.28, r = 0.10 + s * 0.92;
    const a = (i % 2) * PI + Math.log(r / 0.1) * 1.95 + gauss() * (dust ? 0.8 : 0.13 + s * 0.16);
    return [cos(a) * r + gauss() * 0.03, gauss() * 0.03, sin(a) * r + gauss() * 0.03, random() < 0.10 ? 0 : dust ? 2 : lerp(1, 1.9, s), 0.5];
};

// Three worlds, one per service: x, y, z, radius. The same numbers are in the shader, which spins and lights them.
const WORLDS = [[-0.34, 0.36, 0, 0.50], [0.60, -0.18, 0.1, 0.33], [-0.30, -0.66, 0.2, 0.22]];
const worlds = () => (i, t) => {
    if (t > 0.97) return star();
    const k = t < 0.50 ? 0 : t < 0.75 ? 1 : t < 0.84 ? 2 : 3;
    const a = random() * TAU;
    if (k === 3) {
        const q = random(), r = q < 0.6 ? lerp(0.64, 0.80, q / 0.6) : lerp(0.83, 0.91, (q - 0.6) / 0.4);
        const x = cos(a) * r, z = sin(a) * r;
        return [WORLDS[0][0] + x * 0.96, WORLDS[0][1] + x * 0.28 + z * 0.10, z, q < 0.6 ? 1 : 0, 3];
    }
    const f = 1 - 2 * random(), q = sqrt(1 - f * f), x = cos(a) * q, z = sin(a) * q;
    let tone;
    if (k === 0) { const b = sin(f * 15 + sin(a * 3 + f * 9) * 0.5) + 0.5 * sin(f * 37); tone = b > 0.3 ? 1 : b > -0.4 ? 0.2 : 1.8; }
    else if (k === 1) tone = sin(x * 5 + sin(f * 6)) + sin(z * 6 + f * 4) + sin(f * 9 + x * 3) * 0.6 > 0.5 ? 1 : 2;
    else tone = sin(x * 9) * sin(f * 11) * sin(z * 10) > 0.12 ? 2 : 0;
    const [cx, cy, cz, R] = WORLDS[k];
    return [cx + x * R, cy + f * R, cz + z * R, tone, k];
};

// x and y are the offset inside the tail, z picks the dust or the ion tail, u is the starting place along it
const comet = () => (i, t) => {
    if (t > 0.95) return star();
    if (t < 0.13) {
        const r = random() ** 1.6 * 0.11, a = random() * TAU, f = random() * 2 - 1, q = sqrt(1 - f * f);
        return [cos(a) * q * r, f * r, sin(a) * q * r, 0.9, -3];
    }
    const ion = random() < 0.4;
    return [gauss(), gauss() * (ion ? 0.25 : 1), ion ? 1 : 0, ion ? 1.7 : 0.15, random()];
};

// Earth, turned so Tiruppur faces the visitor. The routes are decoration, not client locations.
const HOME = [77.34, 11.11];
const ENDS = [[55.3, 25.2], [103.8, 1.35], [-0.1, 51.5], [106.8, -6.2], [139.7, 35.7], [13.4, 52.5], [36.8, -1.3], [28, -26.2], [116.4, 39.9]];
const onGlobe = (lon, lat, r) => {
    const a = ((lon - HOME[0]) * PI) / 180, b = (lat * PI) / 180;
    return [sin(a) * cos(b) * r, sin(b) * r, cos(a) * cos(b) * r];
};
const earth = async () => {
    // 720 x 360 land mask, one bit per half degree, from Natural Earth (public domain)
    const res = await fetch('/public/shapes/land.bin');
    if (!res.ok) throw new Error(`land.bin: ${res.status}`);
    const mask = new Uint8Array(await res.arrayBuffer());
    const isLand = (lon, lat) => {
        const x = floor((lon + 180) * 2) % 720, y = min(359, floor((90 - lat) * 2));
        return (mask[y * 90 + (x >> 3)] >> (7 - (x & 7))) & 1;
    };
    return (i, t) => {
        if (t > 0.97) return star();
        if (t > 0.83) {
            const a = onGlobe(...HOME, 1), b = onGlobe(...ENDS[i % ENDS.length], 1), s = random();
            const w = Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
            const A = sin((1 - s) * w) / sin(w), B = sin(s * w) / sin(w), h = 0.86 + sin(s * PI) * w * 0.22;
            return [(a[0] * A + b[0] * B) * h + gauss() * 0.002, (a[1] * A + b[1] * B) * h + gauss() * 0.002, (a[2] * A + b[2] * B) * h, 0, 10 + s];
        }
        if (t > 0.81) { const a = random() * TAU, r = ((i % 3) + 1) * 1.5; return [...onGlobe(HOME[0] + cos(a) * r, HOME[1] + sin(a) * r, 0.87), 0, 5]; }
        if (t > 0.74) { const f = 1 - 2 * random(), a = random() * TAU, q = sqrt(1 - f * f); return [cos(a) * q * 0.85, f * 0.85, sin(a) * q * 0.85, 2, 6]; }
        let lon, lat;
        do { lon = random() * 360 - 180; lat = (Math.asin(random() * 2 - 1) * 180) / PI; } while (lat < -62 || !isLand(lon, lat));
        return [...onGlobe(lon, lat, 0.86), random() < 0.06 ? 0 : 1.1, 5];
    };
};

const letters = async () => {
    const W = 420, H = 260, font = '800 250px "Bricolage Grotesque"';
    try { await document.fonts.load(font, 'BP'); } catch (err) { /* the fallback font is fine */ }
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.font = `${font}, Arial, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('BP', W / 2, H / 2 + 12);
    const px = g.getImageData(0, 0, W, H).data;
    const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && px[(floor(y) * W + floor(x)) * 4 + 3] > 120;
    return (i, t) => {
        if (t > 0.97) return star();
        if (t > 0.82) { const a = random() * TAU, r = 1.0 + random() ** 2 * 0.2; return [cos(a) * r, sin(a) * r * 0.25 + gauss() * 0.02, sin(a) * r * 0.8, random() < 0.5 ? 0 : 2, 0.5]; }
        let x, y;
        do { x = random() * W; y = random() * H; } while (!on(x, y));
        const edge = !on(x - 5, y) || !on(x + 5, y) || !on(x, y - 5) || !on(x, y + 5);
        return [(x / W - 0.5) * 1.9, (0.5 - y / H) * 1.18, edge ? (random() - 0.5) * 0.22 : random() < 0.5 ? 0.11 : -0.11, edge ? 0 : 1, -5];
    };
};

// motion: [kind, speed, shear, lens]; kind 0 orbit, 1 worlds, 2 comet, 3 Earth. turn: yaw, pitch, roll.
const SHAPES = {
    hole: { make: hole, motion: [0, 0.55, 1, 0.36], turn: [0, 0.13, 0.14] },
    galaxy: { make: galaxy, motion: [0, 0.10, 0, 0], turn: [0, -0.85, -0.18] },
    worlds: { make: worlds, motion: [1, 0, 0, 0], turn: [0, 0, 0] },
    comet: { make: comet, motion: [2, 0, 0, 0], turn: [0, 0, 0] },
    earth: { make: earth, motion: [3, 0, 0, 0], turn: [0, 0.24, 0] },
    letters: { make: letters, motion: [0, 0.25, 0, 0], turn: [-0.4, 0, 0] },
};

// Where each shape sits. x, y: -1 to 1 across the window. size: share of half the window height.
// dim: how far to fade it behind the text column. glow: overall brightness.
// Narrow screens center the shape behind the text at height my with brightness mglow.
const STOPS = [
    { shape: 'hole', x: 0.52, y: 0.10, size: 0.60, dim: 0, glow: 1, my: 0.50, mglow: 0.50 },         // 0 hero
    { shape: 'galaxy', x: -0.52, y: -0.12, size: 0.62, dim: 0.75, glow: 1, my: 0.16, mglow: 0.32 },  // 1 about
    { shape: 'galaxy', x: 0, y: 0, size: 1.75, dim: 0, glow: 1, my: 0.05, mglow: 0.8 },              // 2 interlude: fly into the galaxy
    { shape: 'worlds', x: -0.60, y: -0.20, size: 0.50, dim: 0.6, glow: 1, my: 0.10, mglow: 0.42 },   // 3 services
    { shape: 'comet', x: -0.58, y: -0.24, size: 0.60, dim: 0.5, glow: 1, my: 0.10, mglow: 0.35 },    // 4 experience
    { shape: 'earth', x: -0.52, y: -0.22, size: 0.62, dim: 0.5, glow: 1, my: 0.16, mglow: 0.28 },    // 5 skills
    { shape: 'earth', x: 0, y: 0.10, size: 1.05, dim: 0, glow: 0.38, my: 0.30, mglow: 0.28 },        // 6 projects: rises behind the cards
    { shape: 'hole', x: -0.50, y: -0.58, size: 0.50, dim: 0.5, glow: 1, my: 0.16, mglow: 0.40 },     // 7 process
    { shape: 'letters', x: -0.44, y: -0.42, size: 0.40, dim: 0, glow: 1, my: 0.16, mglow: 0.28 },    // 8 contact
];

const VERTEX = `
attribute vec4 aA, aB;
attribute float uA, uB, aR;
uniform float M, T, uPx, uSize, uHalo, uLight, uAlpha, uGather, uDim, uShockT;
uniform vec4 PA, PB;
uniform vec3 RA, RB, uMouse, uC0, uC1, uC2;
uniform vec2 uPos, uAsp, uText, uShock;
varying vec4 vC;

vec2 rot(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
vec3 view(vec3 p, vec3 r) { p.xy = rot(p.xy, r.z); p.xz = rot(p.xz, r.x); p.yz = rot(p.yz, r.y); return p; }

// Position of one point in shape a. l returns its brightness.
vec3 place(vec4 a, float u, vec4 P, vec3 R, out float l) {
    vec3 p = a.xyz;
    float k = P.x;
    l = 1.0;
    if (u > -1.5 && u < -0.5) { l = 0.55 + 0.45 * sin(T * 1.7 + aR * 60.0); return p; } // stars
    if (k < 0.5) {
        if (u < -4.0) return view(p, vec3(R.x * 0.4, 0.0, 0.0)); // letters
        if (u < -1.5) { l = 1.5; return vec3(p.xy * (P.w * 1.03 + (aR - 0.5) * 0.012), 0.0); } // photon ring
        float r = length(p.xz);
        p.xz = rot(p.xz, -T * P.y * mix(1.0, 0.34 / pow(r + 0.02, 1.5), P.z));
        vec3 v = view(p, R);
        if (P.w > 0.0) {
            // Gravity bends light from the far side of the disc over the top of the hole, and some of it underneath
            bool under = aR > 0.76;
            if (p.z < 0.0) {
                float ca = p.x / r, sa = -p.z / r, side = pow(abs(ca), 5.0);
                float rr = mix(P.w * 1.07 + (r - 0.4) * (under ? 0.14 : 0.42), r, side);
                v = vec3(rot(vec2(ca, under ? -sa : sa) * rr, R.z), -0.1);
            }
            l = (under && p.z < 0.0 ? 0.7 : 1.0) * (1.25 - 0.75 * clamp(v.x / 0.9, -1.0, 1.0)) * mix(1.7, 0.55, smoothstep(0.4, 1.2, r));
        }
        return v;
    }
    if (k < 1.5) {
        vec3 c = u < 0.5 ? vec3(-0.34, 0.36, 0.0) : u < 1.5 ? vec3(0.60, -0.18, 0.1) : vec3(-0.30, -0.66, 0.2);
        float size = u < 0.5 ? 0.5 : u < 1.5 ? 0.33 : 0.22;
        if (u > 2.5) { vec3 q = p - vec3(-0.34, 0.36, 0.0); l = q.z < 0.0 && length(q.xy) < 0.5 ? 0.0 : 0.8; return p; } // rings
        vec3 q = p - c;
        q.xz = rot(q.xz, T * (u < 0.5 ? 0.22 : 0.4));
        vec3 n = q / size;
        l = step(-0.05, n.z) * (0.10 + 1.9 * pow(max(0.0, dot(n, normalize(vec3(-0.55, 0.6, 0.6)))), 1.1));
        return c + q;
    }
    if (k < 2.5) {
        vec3 h = vec3(-0.62, -0.52, 0.3);
        if (u < -2.0) { l = 1.6; return h + p + vec3(0.0, sin(T * 2.0) * 0.01, 0.0); }
        float s = fract(u + T * 0.07 * (0.6 + aR * 0.8)), w = 0.035 + s * mix(0.24, 0.12, p.z);
        l = pow(1.0 - s, 1.5) * 1.5 * smoothstep(0.0, 0.03, s);
        return h + vec3(s * 1.85, s * mix(1.25, 1.55, p.z) - s * s * mix(0.42, 0.0, p.z), -s * 0.5)
            + vec3(-p.y * 0.7 + p.x * 0.2, p.y * 0.72, p.x) * w + vec3(0.0, sin(s * 9.0 - T * 1.5) * 0.02 * s, 0.0);
    }
    vec3 v = view(p, vec3(R.x + sin(T * 0.16) * 0.35, R.y, 0.0));
    l = smoothstep(-0.12, 0.35, v.z) * 1.15 + 0.05;
    if (u > 9.0) l *= 0.45 + 2.2 * smoothstep(0.86, 1.0, 1.0 - abs(fract(u - T * 0.28) - 0.5) * 2.0); // light along the routes
    else if (u > 5.5) l *= 0.5;
    return v;
}

void main() {
    float la, lb;
    vec3 a = place(aA, uA, PA, RA, la), b = place(aB, uB, PB, RB, lb);
    float e = clamp(M * 1.5 - aR * 0.5, 0.0, 1.0);
    e = e * e * (3.0 - 2.0 * e);
    float s = sin(3.14159 * e);
    vec3 p = mix(a, b, e);
    p.xy = rot(p.xy, s * 0.9 * (1.0 - smoothstep(0.0, 1.6, length(p.xy))));
    p *= 1.0 + s * 0.22 * sin(aR * 40.0);
    // Loading: the points gather from a wide cloud
    p = mix(p, vec3(sin(aR * 91.7) * 3.4, cos(aR * 57.3) * 2.2, sin(aR * 33.1)), uGather * (0.55 + 0.45 * aR));

    float tone = mix(aA.w, aB.w, e), l = mix(la, lb, e);
    vec2 q = p.xy * uSize / uAsp / max(0.35, 1.0 - p.z * 0.24) + uPos;

    vec2 m = (q - uMouse.xy) * uAsp;
    float near = smoothstep(0.34, 0.0, length(m)) * uMouse.z;
    q += normalize(m + 1e-4) * near * 0.07 / uAsp;

    vec2 sh = (q - uShock) * uAsp;
    float age = T - uShockT, wave = age > 0.0 ? exp(-pow((length(sh) - age * 1.4) * 6.0, 2.0)) * exp(-age * 1.4) : 0.0;
    q += normalize(sh + 1e-4) * wave * 0.16 / uAsp;
    l *= 1.0 + near * 0.8 + wave * 1.5;

    gl_Position = vec4(q, 0.0, 1.0);
    float z = clamp(0.8 + p.z * 0.4, 0.35, 1.4);
    gl_PointSize = uPx * (0.75 + aR * 0.6) * z * uHalo;

    float x = q.x * 0.5 + 0.5;
    l *= 1.0 - uDim * smoothstep(uText.x - 0.03, uText.x + 0.03, x) * (1.0 - smoothstep(uText.y - 0.03, uText.y + 0.03, x));
    vec3 c = tone < 1.0 ? mix(uC0, uC1, clamp(tone, 0.0, 1.0)) : mix(uC1, uC2, clamp(tone - 1.0, 0.0, 1.0));
    vC = vec4(c, clamp(l, 0.0, 2.2) * z * uAlpha * (1.0 - uGather * 0.7) * (uHalo > 1.5 ? 0.035 : mix(0.62, 0.80, uLight)));
}`;

const FRAGMENT = `
precision mediump float;
varying vec4 vC;
void main() {
    float a = smoothstep(1.0, 0.15, length(gl_PointCoord - 0.5) * 2.0) * min(vC.a, 1.0);
    gl_FragColor = vec4(vC.rgb * a, a);
}`;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const sleep = () => new Promise((r) => setTimeout(r, 0));

/**
 * Starts the scene on #scene-canvas.
 * state: shared with script.js (intro, camZ, velocity, projectProg, buildWaypoints, ready, onReady).
 * pinOf(id): the start and end scroll position of a pinned section, or null.
 */
export function startScene({ state, reduceMotion, palette, pinOf, whenVisible, onShock }) {
    const root = document.documentElement;
    const canvas = document.getElementById('scene-canvas');
    const giveUp = () => { canvas.remove(); state.onReady?.(); };
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!gl) { giveUp(); return; }

    // ---- Device tier
    const lowEnd = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
    if (lowEnd) root.classList.add('perf-low');
    const isNarrow = () => window.innerWidth < 1024;
    const COUNT = lowEnd ? 18000 : isNarrow() ? 22000 : 60000;

    // ---- Program
    const compile = (type, source) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, source);
        gl.compileShader(s);
        return s;
    };
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { giveUp(); return; }
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    const U = {};
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
        const { name } = gl.getActiveUniform(program, i);
        U[name] = gl.getUniformLocation(program, name);
    }
    const at = (name) => gl.getAttribLocation(program, name);
    const upload = (data) => {
        const b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        return b;
    };

    // One shuffle shared by every shape, so slow devices can draw just the first part of the list
    const order = Uint32Array.from({ length: COUNT }, (_, i) => i);
    for (let i = COUNT - 1; i > 0; i--) {
        const j = floor(random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
    }
    upload(Float32Array.from({ length: COUNT }, random));
    gl.enableVertexAttribArray(at('aR'));
    gl.vertexAttribPointer(at('aR'), 1, gl.FLOAT, false, 0, 0);

    // ---- Build shapes in short slices, so the page never freezes
    const buffers = {};
    const build = async (name) => {
        const point = await SHAPES[name].make();
        const data = new Float32Array(COUNT * 5);
        let sliceEnd = performance.now() + 8;
        for (let i = 0; i < COUNT; i++) {
            data.set(point(order[i], order[i] / COUNT), i * 5);
            if ((i & 255) === 0 && performance.now() > sliceEnd) { await sleep(); sliceEnd = performance.now() + 8; }
        }
        if (!dead) buffers[name] = upload(data);
    };
    const attribs = { A: [at('aA'), at('uA')], B: [at('aB'), at('uB')] };
    const bind = (slot, name) => {
        const [pos, u] = attribs[slot];
        gl.bindBuffer(gl.ARRAY_BUFFER, buffers[name]);
        gl.enableVertexAttribArray(pos);
        gl.vertexAttribPointer(pos, 4, gl.FLOAT, false, 20, 0);
        gl.enableVertexAttribArray(u);
        gl.vertexAttribPointer(u, 1, gl.FLOAT, false, 20, 16);
    };

    // ---- Theme
    let light = false;
    const setTheme = (t) => {
        light = t.mode === 'light';
        gl.uniform3fv(U.uC0, rgb(t.accent));
        gl.uniform3fv(U.uC1, rgb(t.p1));
        gl.uniform3fv(U.uC2, rgb(light ? t.muted : t.p2));
        gl.uniform1f(U.uLight, light ? 1 : 0);
        // Light adds up on dark themes; ink covers the page on light ones
        gl.blendFunc(gl.ONE, light ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
        if (reduceMotion) requestAnimationFrame(render);
    };

    // ---- Scroll position -> place in STOPS (2.5 is halfway between stops 2 and 3)
    let anchors = [];
    const measure = () => {
        const vh = window.innerHeight;
        const body = document.querySelector('#about .section-body')?.getBoundingClientRect();
        if (body && body.width > 80) gl.uniform2f(U.uText, body.left / window.innerWidth, body.right / window.innerWidth);
        // hold: how much of the section, after its top arrives, keeps the shape still
        const span = (id, hold) => {
            const pin = pinOf(id);
            if (pin) return [pin.start, pin.end];
            const el = document.getElementById(id);
            if (!el) return null;
            const top = el.getBoundingClientRect().top + window.scrollY - vh * 0.2;
            return [top, top + max(vh * 0.3, el.offsetHeight * hold)];
        };
        const spans = [[0, (document.getElementById('home')?.offsetHeight || vh) * 0.2], span('about', 0.45), span('interlude', 0.5), span('services', 0.6),
            span('experience', 0.5), span('skills', 0.3), span('projects', 0.8), span('process', 0.7), span('contact', 1)];
        anchors = [];
        let last = 0;
        spans.forEach((s, stop) => {
            if (!s) return;
            const from = stop ? max(s[0], last + vh * 0.25) : 0;
            last = max(from, s[1]);
            anchors.push([from, stop], [last, stop]);
        });
        if (reduceMotion) requestAnimationFrame(render);
    };
    const stopAt = (y) => {
        for (let i = 0; i < anchors.length - 1; i++) {
            const [y0, s0] = anchors[i], [y1, s1] = anchors[i + 1];
            if (y <= y1) return s0 === s1 ? s0 : s0 + clamp((y - y0) / (y1 - y0), 0, 1) * (s1 - s0);
        }
        return STOPS.length - 1;
    };

    // ---- Pointer, touch and phone tilt
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, push: 0, moved: -1e4 };
    const point = (e) => {
        pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.ty = 1 - (e.clientY / window.innerHeight) * 2;
        pointer.moved = performance.now();
    };
    const onTouch = (e) => { if (e.touches[0]) point(e.touches[0]); };
    const tilt = { x: 0, y: 0, tx: 0, ty: 0, base: null };
    if (!reduceMotion) {
        window.addEventListener('pointermove', point, { passive: true });
        window.addEventListener('touchstart', onTouch, { passive: true });
        window.addEventListener('touchmove', onTouch, { passive: true });
        if (!finePointer && 'DeviceOrientationEvent' in window && typeof DeviceOrientationEvent.requestPermission !== 'function') {
            window.addEventListener('deviceorientation', (e) => {
                if (e.gamma == null || e.beta == null) return;
                if (tilt.base === null) tilt.base = e.beta;
                tilt.tx = clamp(e.gamma / 30, -1, 1);
                tilt.ty = clamp((e.beta - tilt.base) / 30, -1, 1);
            }, { passive: true });
        }
        // A click on empty space sends a shockwave through the points
        const NOT_SCENE = 'a, button, input, textarea, select, label, form, .project-card, .chat-dock, .theme-dock, .palette, .mobile-menu, .nav, .rail';
        window.addEventListener('click', (e) => {
            if (dead || e.target.closest(NOT_SCENE) || window.getSelection()?.toString()) return;
            gl.uniform2f(U.uShock, (e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2);
            gl.uniform1f(U.uShockT, time);
            onShock();
        });
    }

    // ---- Draw
    let dead = false;
    let time = reduceMotion ? 6 : 0;
    let lastFrame = 0;
    let stage = 0;
    let level = 0; // raised when frames are slow
    let drawCount = COUNT;
    let appear = 0;

    const resize = () => {
        if (dead) return;
        const w = window.innerWidth, h = window.innerHeight;
        const low = root.classList.contains('perf-low');
        const dpr = low ? 1 : min(window.devicePixelRatio || 1, w < 768 ? 1.5 : 2) * (level >= 3 ? 0.6 : 1);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform1f(U.uPx, (w < 768 ? 1.9 : max(2, min(w, h * 1.7) / 640)) * dpr * (low ? 1.6 : 1));
        gl.uniform2f(U.uAsp, w / h, 1);
        measure();
    };

    function setSlot(slot, name, yaw, pitch) {
        const { motion, turn } = SHAPES[name];
        bind(slot, name);
        gl.uniform4fv(U[`P${slot}`], motion);
        gl.uniform3f(U[`R${slot}`], turn[0] + yaw, turn[1] + pitch, turn[2]);
    }

    function render(now) {
        if (dead) return;
        const dt = lastFrame ? clamp((now - lastFrame) / 1000, 0, 0.05) : 0;
        lastFrame = now;
        if (!reduceMotion) time += dt;
        const target = stopAt(window.scrollY);
        stage = reduceMotion ? Math.round(target) : stage + (target - stage) * (1 - exp(-dt * 7));
        if (abs(target - stage) < 0.0005) stage = target;
        state.velocity *= 0.92;

        const i = min(STOPS.length - 2, floor(stage)), f = stage - i;
        const a = STOPS[i], b = STOPS[i + 1];
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        // A shape that is still being built is skipped: show its neighbour, or nothing
        const from = buffers[a.shape] ? a.shape : f > 0 ? b.shape : null;
        const to = buffers[b.shape] ? b.shape : from;
        if (!from || !buffers[from]) return;
        appear = reduceMotion ? 1 : min(1, appear + dt * 2.5);

        pointer.x += (pointer.tx - pointer.x) * 0.05;
        pointer.y += (pointer.ty - pointer.y) * 0.05;
        tilt.x += (tilt.tx - tilt.x) * 0.06;
        tilt.y += (tilt.ty - tilt.y) * 0.06;
        const pushing = finePointer && now - pointer.moved < 1800;
        pointer.push += ((pushing ? 1 : 0) - pointer.push) * 0.06;
        const spin = clamp(1 - abs(stage - 6), 0, 1) * (state.projectProg - 0.5) * -1.1; // Earth turns as the projects slide
        const yaw = pointer.x * 0.30 + tilt.x * 0.35 + spin + (reduceMotion ? 0 : sin(time * 0.3) * 0.08);
        const pitch = -pointer.y * 0.16 + tilt.y * 0.2;
        setSlot('A', from, yaw, pitch);
        setSlot('B', to, yaw, pitch);

        const w = window.innerWidth, h = window.innerHeight, narrow = w < 1024;
        const fit = (s) => (narrow ? min(0.62, (w / h) * 0.86) * (s.size > 1 ? 1.35 : 1) : s.size * min(1, w / h / 1.6));
        const ease = f * f * (3 - 2 * f);
        const size = lerp(fit(a), fit(b), ease) * (9 / (state.camZ || 9));
        gl.uniform1f(U.M, from === to ? 0 : f);
        gl.uniform1f(U.T, time);
        gl.uniform1f(U.uSize, size);
        gl.uniform2f(U.uPos, narrow ? 0 : lerp(a.x, b.x, ease), narrow ? lerp(a.my, b.my, ease) : lerp(a.y, b.y, ease));
        gl.uniform1f(U.uDim, narrow ? 0 : lerp(a.dim, b.dim, ease));
        gl.uniform1f(U.uGather, reduceMotion ? 0 : state.intro);
        gl.uniform3f(U.uMouse, pointer.tx, pointer.ty, pointer.push);
        const still = reduceMotion ? clamp(1 - max(0, abs(target - stage) - 0.15) / 0.35, 0, 1) : 1;
        gl.uniform1f(U.uAlpha, (narrow ? lerp(a.mglow, b.mglow, ease) : lerp(a.glow, b.glow, ease)) * appear * still);
        if (!light && level < 1 && !root.classList.contains('perf-low')) {
            gl.uniform1f(U.uHalo, 9);
            gl.drawArrays(gl.POINTS, 0, drawCount >> 3);
        }
        gl.uniform1f(U.uHalo, 1);
        gl.drawArrays(gl.POINTS, 0, drawCount);
    }

    // ---- Loop. Slow frames drop the glow, then points, then resolution, then switch to perf-low.
    let visible = true;
    let running = false;
    let raf = 0;
    let frames = 0;
    let spent = 0;
    let prev = 0;
    const tick = (now) => {
        if (!running) return;
        raf = requestAnimationFrame(tick);
        const ft = now - prev;
        if (root.classList.contains('perf-low') && ft < 30) return;
        prev = now;
        render(now);
        if (!buffers.letters) return; // shapes are still being built
        frames++;
        spent += min(ft, 150);
        const avg = spent / frames;
        const severe = frames >= 6 && avg > 55;
        if (!severe && (spent < 2000 || frames < 10)) return;
        if ((severe || avg > 24) && level < 4) {
            level++;
            if (level === 2) drawCount = floor(COUNT * 0.6);
            if (level === 4) { drawCount = floor(COUNT * 0.3); root.classList.add('perf-low'); }
            if (level >= 3) resize();
        }
        frames = 0;
        spent = 0;
    };
    const syncLoop = () => {
        const should = !dead && !reduceMotion && visible && !document.hidden;
        if (should === running) return;
        running = should;
        if (should) { prev = lastFrame = performance.now(); raf = requestAnimationFrame(tick); } else cancelAnimationFrame(raf);
    };

    canvas.addEventListener('webglcontextlost', () => { dead = true; syncLoop(); giveUp(); });
    window.addEventListener('resize', resize);
    window.addEventListener('bp:theme', (e) => { if (!dead) setTheme(e.detail); });
    document.addEventListener('visibilitychange', syncLoop);
    whenVisible(canvas, (on) => { visible = on; syncLoop(); });
    if (reduceMotion) window.addEventListener('scroll', () => requestAnimationFrame(render), { passive: true });
    state.buildWaypoints = () => { if (!dead) measure(); };
    gl.uniform1f(U.uShockT, 1e6);
    setTheme(palette());
    resize();

    (async () => {
        for (const name of Object.keys(SHAPES)) {
            try { await build(name); } catch (err) { console.warn('Particle shape skipped:', name, err); }
            if (dead) return;
            if (name === 'hole') {
                state.ready = true;
                state.onReady?.();
                syncLoop();
            }
            if (reduceMotion) render(performance.now());
        }
        buffers.letters ||= buffers.hole;
    })();
}
