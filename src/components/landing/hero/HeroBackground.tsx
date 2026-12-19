"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/* ------------------------------------------------------------------ *
 *  nk.studio "wireframe_scene" parity
 *
 *  EXACT  = lifted from nk.studio's own runtime config (the sections
 *           JSON inside their WebGL chunk) or decoded from nk_world.glb.
 *  LAYOUT = ours, standing in for engine parts not reproduced
 *           (instanced displaced terrain, PMREM bake, RTT compositing).
 *
 *  Two canvases, as on nk: the lattice and floor sit BEHIND the first
 *  line of type, and the slash and its specks sit BETWEEN the first and
 *  second lines (see the z-index plan in Hero.tsx).
 * ------------------------------------------------------------------ */

/* --- materials (EXACT) --- */
const NEON = 0x20e7b7; // wireframe_neon + neon
const NEON_EMISSIVE_INTENSITY = 0.8;
const FOG_COLOR = 0xffffff;
const FOG_DENSITY = 0.00026;

/* --- pulse: the ripple (EXACT) ---
   amplitude / width / speed are WORLD units; seconds is the lifetime.
   Packed into uShockConfig as (amplitude, width, speed, 1/seconds). */
const PULSE = { amplitude: 20, width: 60, speed: 290, seconds: 1.3 };

/* --- grid (EXACT) --- */
const GRID = {
  density: 48,
  width: 1,
  color: 0x7a8482,
  strength: 0.73,
  diagonal: 0,
  edgeFade: 0.185,
  paperColor: 0xffffff,
};

/* --- camera rig (EXACT) --- */
const CAMERA = {
  fov: 60,
  height: 80,
  distance: 180,
  aimHeight: 70,
  turns: 0.35,
  phase: 0.5,
  swell: 0.5,
  near: 5,
  far: 24000,
  parallaxYaw: 0.13,
  parallaxLift: 26,
  parallaxDamping: 0.02,
};

/* --- scene scale (EXACT: the stage does scene.scale.setScalar(1.5)) --- */
const SCENE_SCALE = 1.5;

/* --- the ground ---
   nk's detail plane is 0.25 * 1.2 * 900 * 1.5 = 405 units across, and its
   grid fades to nothing towards the rim. */
const GROUND = {
  size: 405,
  z: -170, // LAYOUT: placed so the visible patch sits where it does on nk
  segments: 192, // LAYOUT: they tessellate at 24; finer keeps the crest smooth
};

/* --- the sign-in floor (ours): the hero's ground made wider and deeper, with
   bigger squares. It is one soft bowl whose surface drifts, like slow water. */
const WIDE = {
  width: 1180,
  depth: 600,
  segX: 280,
  segY: 150,
  cell: 15, // world units per square; the hero's are 8.4
  relief: 1.9, // times the hero's bowl depth
  swell: 26, // height of the drifting surface, world units
  swellSpeed: 0.045, // noise cells per second: a hill takes about 20s to pass
  /* A soft ring for every letter typed or button pressed. `max` rings can
     overlap; `gap` is the least time between two, in seconds. */
  tap: { amplitude: 22, width: 62, speed: 170, seconds: 2.4, gap: 0.26, max: 10, spread: 90, z: -60 },
  mask: "radial-gradient(ellipse 70% 85% at 50% 48%, #000 55%, transparent 100%)",
};

/* --- the dome: the faint triangles behind everything (EXACT) ---
   IcosahedronGeometry, rotated a half turn, wireframe, fading out
   towards the ground so only the upper lattice shows.
   detail 5 is nk's configured value. Their cells come out at ~10.6 deg per
   edge (63.43/(5+1)), which is what the screenshots show; an earlier pick
   of 3 (15.9 deg cells) made the lattice far too coarse. The fade distances
   are in world units and are NOT multiplied by the scene scale. */
const DOME = {
  radius: 12900 * SCENE_SCALE,
  detail: 5,
  color: 0xc3ccca,
  opacity: 1,
  fadeStart: 2250,
  fadeEnd: -8000,
};

/* LAYOUT: nk's lattice does not run off the edges of the screen; it fades
   out towards the sides and the top, as in their screenshot. This is the
   radial falloff applied to the back canvas only. */
const LATTICE_MASK =
  "radial-gradient(ellipse 46% 78% at 50% 45%, #000 50%, transparent 100%)";

/* --- the slash, decoded from nk_world.glb (EXACT) ---
   slash_wireframe-glass is a box SHEARED along X by tan(22.5 deg) per
   unit of Y - not a rotated box: every cross-section keeps the same
   4.215 x 4.214 footprint. 8 segments tall, 2 across, 2 deep.
   slash_wireframe-neon is the second piece: the twelve edges modelled
   as solid beams, which is what reads as the thick bright outline. */
const SLASH = {
  width: 4.215,
  height: 26.0,
  depth: 4.214,
  segX: 2,
  segY: 8,
  segZ: 2,
  shear: Math.tan(Math.PI / 8), // 0.414214
  scale: 3, // asset scale from their model table
  y: 70, // slash.position.set(0, 70, 0)
  beam: 0.24, // LAYOUT: beam thickness, matched to the live site's outline
};

/* --- the particle burst on the slash (EXACT: slashParticles, engine defaults) --- */
const PARTICLES = {
  emitters: 12,
  perEmitter: 43, // 12 * 43 = 516, the count nk derives from its 520 target
  maxAge: 0.4, // life of one colour cycle
  speed: 1,
  size: 30,
  maxSize: 26,
  opacity: 0.85,
  throw: 150 * SCENE_SCALE,
  chaos: 6 * SCENE_SCALE,
  stagger: 0.55,
  inset: 0.72,
  spread: 0.5,
  burstSeconds: 1.4,
  refillSeconds: 0.9,
  palette: [0x007e60, 0x00ffc2, 0x00ffc2, 0x007e60],
  /* LAYOUT: nk's point-size formula is tuned for their render target; this
     brings the specks down to the few-pixel dots in the live screenshot. */
  sizeScale: 0.2,
};

/* --- the emissive blink on hover (EXACT: slashBlink defaults) --- */
const BLINK = { gain: 2.6, seconds: 0.55, cycles: 3 };

/* --- the shake on hover (EXACT: shakeAmount 0.05, shakeDecay 0.35) --- */
const SHAKE = { amount: 0.05, decay: 0.35 };

/* --- reveal (EXACT) --- */
const REVEAL = { seconds: 0.55, stagger: 0.16, slashDrop: 900 };

/* --- hover spring on the slash (EXACT: uX(slash, cam, 8, 0.06)) --- */
const SPRING = {
  travel: 8,
  damping: 0.06,
  reach: 0.18, // NDC radius the pointer pushes within
  leaveGrace: 0.3, // seconds the hover is held after the ray stops hitting
};

/* LAYOUT: how much accent the grid lines pick up on the crest. Their
   terrain is lit and catches the light; ours is flat emissive paper, so
   a little tint keeps the wave as legible as theirs. 0 = purely
   geometric, like their shader. */
const CREST_TINT = 0.5;

/* ------------------------------------------------------------------ *
 *  The shock wave, verbatim from their terrain chunk.
 *  A gaussian crest with a shallow trough behind it - exp(-x*x) *
 *  cos(x*2.2) - travelling out from uShockOrigin at uShockConfig.z world
 *  units per second, fading on life squared. ONE wave at a time,
 *  re-armed on each hover, which is why it reads as a single clean ring.
 * ------------------------------------------------------------------ */
const SHOCK_GLSL = /* glsl */ `
  uniform float uTime;
  uniform vec3  uShockOrigin;
  uniform float uShockStart;
  uniform vec4  uShockConfig; // x amplitude, y width, z speed, w 1/seconds

  /* Height of the wave at a world XZ, and its radial gradient, for the normal. */
  float shockAt(vec2 worldXZ, out float gradient) {
      gradient = 0.0;
      float age = uTime - uShockStart;
      if (age < 0.0 || uShockConfig.x == 0.0) return 0.0;

      float life = 1.0 - clamp(age * uShockConfig.w, 0.0, 1.0);
      if (life <= 0.0) return 0.0;

      float d = distance(worldXZ, uShockOrigin.xz);
      float front = age * uShockConfig.z;
      float x = (d - front) / max(uShockConfig.y, 1e-3);

      /* A crest with a shallow trough behind it, which is what gives the edge its snap. */
      float envelope = exp(-x * x);
      float wave = envelope * cos(x * 2.2);

      /* d(wave)/dd, for tilting the normal. Analytic, so it costs two multiplies. */
      gradient = envelope * (-2.0 * x * cos(x * 2.2) - 2.2 * sin(x * 2.2))
               / max(uShockConfig.y, 1e-3);

      float amp = uShockConfig.x * life * life;
      gradient *= amp;
      return wave * amp;
  }
`;

/* --- the terrain's height (EXACT: nk's procedural height, the shape block of the wireframe section) ---
   nk builds a 512 x 512 height map of its height function over a 900-unit
   span, normalises it, and displaces the ground by displacement * globalScale.
   We evaluate the same function on the GPU: the value noise and the ring.
   The mountains start beyond 1930 units, outside that span, so they never
   reach the ground and are left out. */
const TERRAIN = {
  seed: 1054,
  plainHeight: 10.5,
  plainScale: 150,
  ringRadius: 35,
  ringWidth: 150,
  ringHeight: -84,
  span: 900,
  heightSize: 512,
  displacement: 0.064,
  globalScale: 900,
};

const TAU_16 = (2 * Math.PI) / 16;
const TERRAIN_SEED = Math.imul(TERRAIN.seed, 0x9e3779b1); // int32, as the GLSL reads it

function latticeHash(x: number, y: number, seed: number) {
  let r = (Math.imul(x, 0x165667b1) + Math.imul(y, 0x27d4eb2f) + seed) | 0;
  r = Math.imul(r ^ (r >>> 13), 0x4bf19f61);
  return (r ^ (r >>> 16)) >>> 0;
}

function valueNoise(x: number, y: number, seed: number) {
  const fx = Math.floor(x);
  const fy = Math.floor(y);
  const a = x - fx;
  const s = y - fy;
  const o = a * a * a * (a * (6 * a - 15) + 10);
  const table = (i: number) => [Math.cos(i * TAU_16), Math.sin(i * TAU_16)];
  const [cl, sl] = table(latticeHash(fx, fy, seed) & 15);
  const [ch, sh] = table(latticeHash(fx + 1, fy, seed) & 15);
  const [cu, su] = table(latticeHash(fx, fy + 1, seed) & 15);
  const [cc, sc] = table(latticeHash(fx + 1, fy + 1, seed) & 15);
  const d = cl * a + sl * s;
  const f = ch * (a - 1) + sh * s;
  const p = cu * a + su * (s - 1);
  const m = cc * (a - 1) + sc * (s - 1);
  const g = d + (f - d) * o;
  return (g + s * s * s * (s * (6 * s - 15) + 10) * (p + (m - p) * o - g)) * Math.SQRT2;
}

function terrainHeight(x: number, z: number) {
  const plain =
    TERRAIN.plainHeight * valueNoise(x / TERRAIN.plainScale, z / TERRAIN.plainScale, TERRAIN_SEED);
  const e = (Math.hypot(x, z) - TERRAIN.ringRadius) / TERRAIN.ringWidth;
  return plain + TERRAIN.ringHeight * Math.exp(-e * e);
}

/* The height range over the map's span: nk normalises its map by this. */
function terrainRange() {
  const n = TERRAIN.heightSize;
  let lo = Infinity;
  let hi = -Infinity;
  for (let j = 0; j < n; j++) {
    const z = (j / (n - 1) - 0.5) * TERRAIN.span;
    for (let i = 0; i < n; i++) {
      const h = terrainHeight((i / (n - 1) - 0.5) * TERRAIN.span, z);
      if (h < lo) lo = h;
      if (h > hi) hi = h;
    }
  }
  return hi > lo ? hi - lo : 1;
}

/* world units of lift per unit of terrain height.
   LAYOUT: nk's own depth, halved. At their full depth the bowl drops the
   near rim below the bottom of the window; this keeps the floor patch
   inside the hero as it is on their page. Calibrate against the screenshot. */
const TERRAIN_SCALE =
  (0.5 * TERRAIN.displacement * TERRAIN.globalScale * SCENE_SCALE) / terrainRange();

const TERRAIN_GLSL = /* glsl */ `
  uniform int   uSeedR;
  uniform float uPlainHeight;
  uniform float uPlainScale;
  uniform float uRingHeight;
  uniform float uRingRadius;
  uniform float uRingWidth;
  uniform float uTerrainScale;
  uniform float uSceneScale;
  uniform float uGroundZ;

  uint latticeHash(int x, int y, uint seed) {
      uint r = uint(x) * 0x165667b1u + uint(y) * 0x27d4eb2fu + seed;
      r = (r ^ (r >> 13u)) * 0x4bf19f61u;
      return r ^ (r >> 16u);
  }
  float tableCos(uint i) { return cos(float(i) * 0.39269908125); }
  float tableSin(uint i) { return sin(float(i) * 0.39269908125); }

  float valueNoise(vec2 p, uint seed) {
      vec2 fl = floor(p);
      float a = p.x - fl.x;
      float s = p.y - fl.y;
      float o = a * a * a * (a * (6.0 * a - 15.0) + 10.0);
      int ix = int(fl.x);
      int iy = int(fl.y);
      uint l = latticeHash(ix, iy, seed) & 15u;
      uint h = latticeHash(ix + 1, iy, seed) & 15u;
      uint u = latticeHash(ix, iy + 1, seed) & 15u;
      uint c = latticeHash(ix + 1, iy + 1, seed) & 15u;
      float d = tableCos(l) * a + tableSin(l) * s;
      float f = tableCos(h) * (a - 1.0) + tableSin(h) * s;
      float p2 = tableCos(u) * a + tableSin(u) * (s - 1.0);
      float m = tableCos(c) * (a - 1.0) + tableSin(c) * (s - 1.0);
      float g = d + (f - d) * o;
      return (g + s * s * s * (s * (6.0 * s - 15.0) + 10.0) * (p2 + (m - p2) * o - g)) * 1.4142135;
  }

  /* nk's height function at a point, in terrain units, with the origin under the slash */
  float terrainHeight(vec2 q) {
      float plain = uPlainHeight * valueNoise(q / uPlainScale, uint(uSeedR));
      float e = (length(q) - uRingRadius) / uRingWidth;
      return plain + uRingHeight * exp(-e * e);
  }
`;

/* --- mint on the grid (ours, sign-in pages only) ---
   A line lights by drawing itself from one end, stutters like a neon tube,
   holds, then fades. Each has its own clock, and sits most turns out. */
const TRACE = {
  chance: 0.16, // share of lattice lines lit on any turn
  floorChance: 0.05,
  width: 2.5, // css px
  floorRun: 3, // floor cells per lit piece
};

const TRACE_GLSL = /* glsl */ `
  uniform float uTraceTime;

  float traceHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  /* 0..1 brightness of a line at "along" (0..1 from its start). */
  float traceAt(float seed, float along, float chance) {
    float clock = uTraceTime / (8.0 + 5.0 * seed) + seed * 17.0;
    float turn = floor(clock);
    float t = fract(clock);
    if (traceHash(vec2(seed * 91.7, turn)) > chance) return 0.0;

    float drawn = 1.0 - smoothstep(t / 0.14 - 0.05, t / 0.14, along);
    float stutter = 1.0
      - 0.85 * (smoothstep(0.24, 0.25, t) - smoothstep(0.27, 0.28, t))
      - 0.65 * (smoothstep(0.33, 0.34, t) - smoothstep(0.37, 0.38, t))
      - 0.85 * (smoothstep(0.66, 0.67, t) - smoothstep(0.69, 0.70, t));
    return drawn * stutter * (1.0 - smoothstep(0.82, 1.0, t));
  }
`;

/* Each lattice edge is a flat ribbon, widened in screen space: WebGL draws
   plain lines one pixel wide whatever you ask for. */
const TRACE_VERT = /* glsl */ `
  attribute vec3 aOther;
  attribute float aSide;
  attribute float aAlong;
  attribute float aSeed;
  uniform vec2 uViewport;
  uniform float uWidth;
  varying float vAlong;
  varying float vSeed;
  varying float vY;

  void main() {
    vAlong = aAlong;
    vSeed = aSeed;
    vY = position.y;
    vec4 here = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vec4 there = projectionMatrix * modelViewMatrix * vec4(aOther, 1.0);
    vec2 dir = normalize((there.xy / there.w - here.xy / here.w) * uViewport);
    here.xy += vec2(-dir.y, dir.x) * aSide * uWidth / uViewport * here.w;
    gl_Position = here;
  }
`;

const TRACE_FRAG = /* glsl */ `
  ${TRACE_GLSL}
  uniform vec3 uColor;
  uniform float uChance;
  uniform float uFadeStart;
  uniform float uFadeEnd;
  uniform float uGlobalAlpha;
  varying float vAlong;
  varying float vSeed;
  varying float vY;

  void main() {
    float fade = smoothstep(uFadeEnd, uFadeStart, vY);
    gl_FragColor = vec4(uColor, traceAt(vSeed, vAlong, uChance) * fade * uGlobalAlpha);
    #include <colorspace_fragment>
  }
`;

const GROUND_VERT = /* glsl */ `
  ${SHOCK_GLSL}
  ${TERRAIN_GLSL}
  uniform float uSwell;
  uniform float uSwellTime;
  uniform vec3 uTaps[${WIDE.tap.max}]; // x, z, start time
  uniform vec4 uTapConfig; // amplitude, width, speed, 1/seconds

  float tapsAt(vec2 worldXZ) {
    float total = 0.0;
    for (int i = 0; i < ${WIDE.tap.max}; i++) {
      float age = uTime - uTaps[i].z;
      float life = 1.0 - age * uTapConfig.w;
      if (age < 0.0 || life <= 0.0) continue;
      float x = (distance(worldXZ, uTaps[i].xy) - age * uTapConfig.z) / uTapConfig.y;
      total += exp(-x * x) * cos(x * 2.2) * life * life * smoothstep(0.0, 0.18, age);
    }
    return total * uTapConfig.x;
  }

  /* Broad hills sliding past each other, so the surface never repeats or
     shows a ring. Two sizes: the large one gives the depth, the small one
     keeps the lines from running straight. */
  float swellAt(vec2 w) {
    float t = uSwellTime;
    float broad = valueNoise(w / 230.0 + vec2(t, -0.6 * t), uint(uSeedR) + 11u);
    float small = valueNoise(w / 105.0 + vec2(-0.8 * t, 0.5 * t), uint(uSeedR) + 29u);
    return uSwell * (broad + 0.4 * small);
  }
  varying vec2 vGridUv;
  varying float vShock;

  void main() {
    vGridUv = uv;
    vec3 p = position;

    /* The plane is turned flat by rotation.x = -PI/2, so its local +Z is world +Y,
       and local +Y is world -Z. Its origin, under the slash, is at local y = uGroundZ. */
    vec2 q = vec2(position.x, position.y - uGroundZ) / uSceneScale;
    p.z += terrainHeight(q) * uTerrainScale;
    float tap = 0.0;
    if (uSwell > 0.0) {
      tap = tapsAt((modelMatrix * vec4(position, 1.0)).xz);
      p.z += swellAt(position.xy) + tap;
    }

    vec3 world = (modelMatrix * vec4(position, 1.0)).xyz;
    float gradient;
    float lift = shockAt(world.xz, gradient);
    p.z += lift;

    vShock = clamp(abs(lift) / max(uShockConfig.x, 1e-3) + abs(tap) / uTapConfig.x, 0.0, 1.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const GROUND_FRAG = /* glsl */ `
  ${TRACE_GLSL}
  uniform float uTraceChance;
  uniform float uTraceRun;
  varying vec2 vGridUv;
  varying float vShock;
  uniform vec2  uGridDensity;
  uniform float uGridWidth;
  uniform vec3  uGridColor;
  uniform float uGridStrength;
  uniform float uGridDiagonal;
  uniform float uGridEdge;
  uniform vec3  uPaperColor;
  uniform vec3  uAccent;
  uniform float uCrestTint;
  uniform float uGlobalAlpha;

  void main() {
    vec3 color = uPaperColor;

    vec2 cell = vGridUv * uGridDensity;
    vec2 toLine = abs(fract(cell - 0.5) - 0.5);
    vec2 px = toLine / max(fwidth(cell), vec2(1e-5));
    float axis = 1.0 - clamp(min(px.x, px.y) / uGridWidth, 0.0, 1.0);

    vec2 f = fract(cell);
    float dpx = abs(f.x + f.y - 1.0) / max(fwidth(cell.x + cell.y), 1e-5);
    float diag = (1.0 - clamp(dpx / uGridWidth, 0.0, 1.0)) * uGridDiagonal;

    float line = max(axis, diag);
    color = mix(color, uGridColor, line * uGridStrength);
    color = mix(color, uAccent, line * vShock * uCrestTint);

    /* Mint pieces of the same grid lines. Chance is 0 on the landing page. */
    float lit = 0.0;
    if (uTraceChance > 0.0) {
      vec2 nearest = floor(cell + 0.5);
      vec2 run = cell / uTraceRun;
      vec2 on = 1.0 - clamp(px / (uGridWidth * 1.6), 0.0, 1.0);
      float rowSeed = traceHash(vec2(nearest.y, floor(run.x)));
      float colSeed = traceHash(vec2(floor(run.y), nearest.x + 200.0));
      lit = max(on.y * traceAt(rowSeed, fract(run.x), uTraceChance),
                on.x * traceAt(colSeed, fract(run.y), uTraceChance));
      color = mix(color, uAccent, lit);
    }

    /* Soft round edge, so one tile reads as a patch of ground rather than as a
       rectangle someone cut out. Alpha rather than a fade to white, so it
       works over any backdrop. */
    float edge = 1.0 - smoothstep(uGridEdge, 0.5, length(vGridUv - vec2(0.5)));

    gl_FragColor = vec4(color, max(line, lit) * edge * uGlobalAlpha);
    #include <colorspace_fragment>
  }
`;

/* The dome fades towards the ground. Their shader mixes the colour to
   white; we drop the alpha instead, which looks the same on their white
   paper and does not paint over a different backdrop. */
const DOME_VERT = /* glsl */ `
  varying float vY;
  void main() {
    vY = (modelMatrix * vec4(position, 1.0)).y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const DOME_FRAG = /* glsl */ `
  varying float vY;
  uniform vec3  uColor;
  uniform float uOpacity;
  uniform float uFadeStart;
  uniform float uFadeEnd;
  uniform float uGlobalAlpha;
  void main() {
    float t = 1.0 - smoothstep(uFadeEnd, uFadeStart, vY);
    gl_FragColor = vec4(uColor, uOpacity * (1.0 - t) * uGlobalAlpha);
    #include <colorspace_fragment>
  }
`;

/* The particle burst. Position is the spawn point until a burst pushes it
   out; uBurst runs 0..1 over the burst, each particle lagging by its own
   delay, and it fades as it travels. Colour walks the palette over the
   particle's own cycle (uLife), which is what makes the specks shimmer. */
const PARTICLE_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uBurst;
  uniform float uRefill;
  uniform float uLife;
  uniform float uStagger;
  uniform float uChaos;
  uniform float uThrow;
  uniform float uSize;
  uniform float uMaxSize;
  uniform float uSizeScale;
  uniform float uPx;
  attribute vec3 aVelocity;
  attribute float aPhase;
  attribute float aDelay;
  attribute float aSeed;
  attribute float aSpeedVar;
  varying float vLife;
  varying float vFade;

  void main() {
    float t = fract(uTime / uLife + aPhase);
    vLife = t;

    float lead = aDelay * uStagger;
    float b = clamp((uBurst - lead) / max(0.001, 1.0 - lead), 0.0, 1.0);
    float travel = 1.0 - (1.0 - b) * (1.0 - b);

    vec3 drift = vec3(
      sin(uTime * 1.7 + aSeed * 31.0),
      cos(uTime * 1.3 + aSeed * 17.0),
      sin(uTime * 2.1 + aSeed * 53.0)
    ) * uChaos * travel;

    float shimmer = sin(uTime * 2.0 + aSeed * 43.0) * 0.6 * (1.0 - b);

    vec3 pos = position
      + aVelocity * aSpeedVar * travel * uThrow
      + drift
      + vec3(shimmer, shimmer * 0.5, 0.0);

    vFade = (1.0 - smoothstep(0.35, 1.0, b)) * (1.0 - uRefill);
    float grow = mix(1.0, 0.45, b);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = min(uMaxSize, uSize * grow * (300.0 / max(1.0, -mv.z)) * uSizeScale) * uPx;
    gl_Position = projectionMatrix * mv;
  }
`;

const PARTICLE_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uHasMap;
  uniform float uOpacity;
  uniform float uGlobalAlpha;
  uniform vec3 uC0;
  uniform vec3 uC1;
  uniform vec3 uC2;
  uniform vec3 uC3;
  varying float vLife;
  varying float vFade;

  void main() {
    vec2 uv = gl_PointCoord;
    float d = length(uv - 0.5);
    if (d > 0.5) discard;

    float soft = 1.0 - smoothstep(0.15, 0.5, d);
    float tex = uHasMap > 0.5 ? texture2D(uMap, uv).r : soft;

    float s = clamp(vLife, 0.0, 1.0) * 3.0;
    vec3 col = s < 1.0 ? mix(uC0, uC1, s)
             : s < 2.0 ? mix(uC1, uC2, s - 1.0)
             : mix(uC2, uC3, s - 2.0);

    gl_FragColor = vec4(col, uOpacity * tex * vFade * uGlobalAlpha);
    #include <colorspace_fragment>
  }
`;

/* Box sheared along X by `shear` per unit Y - the slash_wireframe shell. */
function shearedBox(segX: number, segY: number, segZ: number) {
  const g = new THREE.BoxGeometry(SLASH.width, SLASH.height, SLASH.depth, segX, segY, segZ);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    pos.setX(i, pos.getX(i) + pos.getY(i) * SLASH.shear);
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

/* The twelve edges of that box, each modelled as a solid beam. This is
   nk_world.glb's "slash_wireframe-neon" piece: it is what gives the
   slash its thick bright outline, which a 1px wireframe cannot. */
function slashBeams() {
  const box = shearedBox(1, 1, 1);
  const edges = new THREE.EdgesGeometry(box, 1);
  const pos = edges.attributes.position as THREE.BufferAttribute;

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const quat = new THREE.Quaternion();
  const m = new THREE.Matrix4();
  const parts: THREE.BufferGeometry[] = [];

  for (let i = 0; i < pos.count; i += 2) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1);
    const len = a.distanceTo(b);
    if (len < 1e-4) continue;
    mid.addVectors(a, b).multiplyScalar(0.5);
    dir.subVectors(b, a).normalize();
    quat.setFromUnitVectors(up, dir);
    // a touch long, so the corners close up instead of showing a gap
    const beam = new THREE.BoxGeometry(SLASH.beam, len + SLASH.beam, SLASH.beam);
    beam.applyMatrix4(m.compose(mid, quat, new THREE.Vector3(1, 1, 1)));
    parts.push(beam);
  }

  box.dispose();
  edges.dispose();
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged ?? new THREE.BufferGeometry();
}

/* The lattice edges in front of the camera, as ribbons the trace shader widens. */
function latticeRibbons(dome: THREE.BufferGeometry) {
  const source = dome.attributes.position as THREE.BufferAttribute;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const seen = new Set<string>();
  const position: number[] = [];
  const other: number[] = [];
  const side: number[] = [];
  const along: number[] = [];
  const seed: number[] = [];
  const index: number[] = [];

  for (let face = 0; face < source.count; face += 3) {
    for (let k = 0; k < 3; k++) {
      a.fromBufferAttribute(source, face + k);
      b.fromBufferAttribute(source, face + ((k + 1) % 3));
      // Behind or beside the camera: never on screen, and it would project badly.
      if (a.z > -DOME.radius * 0.4 || b.z > -DOME.radius * 0.4) continue;
      const mid = [a.x + b.x, a.y + b.y, a.z + b.z].map((n) => Math.round(n)).join();
      if (seen.has(mid)) continue; // two faces share every edge
      seen.add(mid);

      const first = position.length / 3;
      const s = Math.random();
      // The side flips at the far end because the direction does.
      for (const [from, to, t] of [[a, b, 0], [b, a, 1]] as const) {
        for (const edge of [-1, 1]) {
          position.push(from.x, from.y, from.z);
          other.push(to.x, to.y, to.z);
          side.push(t ? -edge : edge);
          along.push(t);
          seed.push(s);
        }
      }
      index.push(first, first + 1, first + 2, first + 2, first + 1, first + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute("aOther", new THREE.Float32BufferAttribute(other, 3));
  geo.setAttribute("aSide", new THREE.Float32BufferAttribute(side, 1));
  geo.setAttribute("aAlong", new THREE.Float32BufferAttribute(along, 1));
  geo.setAttribute("aSeed", new THREE.Float32BufferAttribute(seed, 1));
  geo.setIndex(index);
  return geo;
}

/* The burst particles, spawned inside the shell. Positions and velocities
   are in world units: the shell is 26 asset units tall, which the slash
   group scales by SLASH.scale * SCENE_SCALE. */
function particleGeometry() {
  const { emitters, perEmitter, inset, spread, speed } = PARTICLES;
  const count = emitters * perEmitter;
  const k = SLASH.scale * SCENE_SCALE; // asset units -> world units
  const halfW = (SLASH.width / 2) * inset;
  const halfD = (SLASH.depth / 2) * inset;
  const bottom = { x: -(SLASH.height / 2) * SLASH.shear, y: -SLASH.height / 2 };
  const top = { x: (SLASH.height / 2) * SLASH.shear, y: SLASH.height / 2 };

  const position = new Float32Array(count * 3);
  const velocity = new Float32Array(count * 3);
  const phase = new Float32Array(count);
  const seed = new Float32Array(count);
  const delay = new Float32Array(count);
  const speedVar = new Float32Array(count);

  let i = 0;
  for (let e = 0; e < emitters; e++) {
    const centre = (e + 0.5) / emitters;
    for (let j = 0; j < perEmitter; j++, i++) {
      const frac = THREE.MathUtils.clamp(
        centre + (Math.random() - 0.5) * (spread / emitters) * 2,
        0,
        1,
      );
      const s = Math.random() * 2 - 1;
      const h = Math.random() * 2 - 1;
      position[i * 3] = (THREE.MathUtils.lerp(bottom.x, top.x, frac) + s * halfW) * k;
      position[i * 3 + 1] = THREE.MathUtils.lerp(bottom.y, top.y, frac) * k;
      position[i * 3 + 2] = h * halfD * k;

      const u = Math.random() * 2 - 1;
      const c = Math.random() * Math.PI * 2;
      const d = Math.sqrt(1 - u * u);
      velocity[i * 3] = (d * Math.cos(c) + 1.5 * s) * speed;
      velocity[i * 3 + 1] = u * speed;
      velocity[i * 3 + 2] = (d * Math.sin(c) + 1.5 * h) * speed;

      phase[i] = Math.random();
      seed[i] = Math.random();
      delay[i] = Math.random();
      const r = Math.random();
      speedVar[i] = 0.35 + r * r * 2.2;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geo.setAttribute("aVelocity", new THREE.BufferAttribute(velocity, 3));
  geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aDelay", new THREE.BufferAttribute(delay, 1));
  geo.setAttribute("aSpeedVar", new THREE.BufferAttribute(speedVar, 1));
  return geo;
}

type Props = {
  /** show the soft circle that follows the pointer (desktop only) */
  cursor?: boolean;
  /** What carries the mint: the hero's slash, or grid lines that light up (sign-in pages). */
  accent?: "slash" | "lines";
};

/* Their slot: full viewport width, the content box plus 200px tall,
   centred on it, behind the copy. The back layer is z-0 (under the first
   line); the front layer is z-[2] (over the first line, under the second). */
const SLOT =
  "pointer-events-none absolute top-1/2 left-1/2 h-[calc(100%+200px)] w-screen -translate-x-1/2 -translate-y-1/2 overflow-hidden";
const BACK_CLASS = `${SLOT} z-0`;
const FRONT_CLASS = `${SLOT} z-[2]`;
const maskStyle = (mask: string): CSSProperties => ({ maskImage: mask, WebkitMaskImage: mask });
const BACK_STYLE = maskStyle(LATTICE_MASK);
const WIDE_BACK_STYLE = maskStyle(WIDE.mask);

export default function HeroBackground({ cursor = false, accent = "slash" }: Props) {
  const showSlash = accent === "slash";
  const backRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const backWrap = backRef.current;
    const frontWrap = frontRef.current;
    if (!backWrap || !frontWrap) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hasMouse = window.matchMedia("(pointer: fine)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    /* ---------- two renderers, one per layer ---------- */
    const makeRenderer = (wrap: HTMLDivElement) => {
      const r = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
      r.setClearColor(0x000000, 0);
      r.setPixelRatio(dpr);
      r.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;";
      wrap.appendChild(r.domElement);
      return r;
    };
    const rendererBack = makeRenderer(backWrap);
    const rendererFront = showSlash ? makeRenderer(frontWrap) : null;

    /* ---------- scenes ---------- */
    const sceneBack = new THREE.Scene();
    sceneBack.fog = new THREE.FogExp2(FOG_COLOR, FOG_DENSITY);
    const sceneFront = new THREE.Scene();
    sceneFront.fog = new THREE.FogExp2(FOG_COLOR, FOG_DENSITY);

    const camera = new THREE.PerspectiveCamera(CAMERA.fov, 1, CAMERA.near, CAMERA.far);

    /* Lights, as authored for wireframe_scene: ambient + one white key.
       Positions are scene-local, so they take the same 1.5 the scene does.
       They light the slash, which lives in the front scene. */
    sceneFront.add(new THREE.AmbientLight(0x121212, 1));
    const key = new THREE.PointLight(0xffffff, 2.5, 1500 * SCENE_SCALE, 0.2);
    key.position.set(0, 50 * SCENE_SCALE, 500 * SCENE_SCALE);
    sceneFront.add(key);

    /* ---------- the one shock, shared by everything that ripples ---------- */
    const common = {
      uTime: { value: 0 },
      uShockOrigin: { value: new THREE.Vector3() },
      uShockStart: { value: -1e3 },
      uShockConfig: {
        value: new THREE.Vector4(
          PULSE.amplitude,
          Math.max(1, PULSE.width),
          PULSE.speed,
          1 / PULSE.seconds,
        ),
      },
    };

    /* ---------- dome ---------- */
    const domeGeo = new THREE.IcosahedronGeometry(DOME.radius, DOME.detail);
    domeGeo.rotateZ(Math.PI);
    const domeMat = new THREE.ShaderMaterial({
      vertexShader: DOME_VERT,
      fragmentShader: DOME_FRAG,
      wireframe: true,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      uniforms: {
        uColor: { value: new THREE.Color(DOME.color) },
        uOpacity: { value: DOME.opacity },
        uFadeStart: { value: DOME.fadeStart },
        uFadeEnd: { value: DOME.fadeEnd },
        uGlobalAlpha: { value: 0 },
      },
    });
    const dome = new THREE.Mesh(domeGeo, domeMat);
    dome.renderOrder = -1;
    dome.frustumCulled = false;
    sceneBack.add(dome);

    /* ---------- mint lines on the lattice ---------- */
    const traceTime = { value: 0 };
    const swellTime = { value: 0 };
    const taps = Array.from({ length: WIDE.tap.max }, () => new THREE.Vector3(0, 0, -1e3));
    const viewport = { value: new THREE.Vector2(1, 1) };
    const traceAlpha = { value: 0 };
    if (!showSlash) {
      const traces = new THREE.Mesh(
        latticeRibbons(domeGeo),
        new THREE.ShaderMaterial({
          vertexShader: TRACE_VERT,
          fragmentShader: TRACE_FRAG,
          transparent: true,
          depthTest: false,
          depthWrite: false,
          side: THREE.DoubleSide,
          uniforms: {
            uTraceTime: traceTime,
            uViewport: viewport,
            uWidth: { value: TRACE.width },
            uChance: { value: TRACE.chance },
            uColor: { value: new THREE.Color(NEON) },
            uFadeStart: { value: DOME.fadeStart },
            uFadeEnd: { value: DOME.fadeEnd },
            uGlobalAlpha: traceAlpha,
          },
        }),
      );
      traces.frustumCulled = false;
      sceneBack.add(traces);
    }

    /* ---------- ground ---------- */
    const floorWidth = showSlash ? GROUND.size : WIDE.width;
    const floorDepth = showSlash ? GROUND.size : WIDE.depth;
    const cellSize = showSlash ? GROUND.size / GRID.density : WIDE.cell;
    const groundMat = new THREE.ShaderMaterial({
      vertexShader: GROUND_VERT,
      fragmentShader: GROUND_FRAG,
      transparent: true, // edgeFade < 0.5
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        ...common,
        uSeedR: { value: TERRAIN_SEED },
        uPlainHeight: { value: TERRAIN.plainHeight },
        uPlainScale: { value: TERRAIN.plainScale },
        uRingHeight: { value: TERRAIN.ringHeight },
        uRingRadius: { value: TERRAIN.ringRadius },
        uRingWidth: { value: TERRAIN.ringWidth },
        uTerrainScale: { value: TERRAIN_SCALE * (showSlash ? 1 : WIDE.relief) },
        uSwell: { value: showSlash ? 0 : WIDE.swell },
        uSwellTime: swellTime,
        uTaps: { value: taps },
        uTapConfig: {
          value: new THREE.Vector4(
            WIDE.tap.amplitude,
            WIDE.tap.width,
            WIDE.tap.speed,
            1 / WIDE.tap.seconds,
          ),
        },
        uSceneScale: { value: SCENE_SCALE },
        uGroundZ: { value: GROUND.z },
        uGridDensity: { value: new THREE.Vector2(floorWidth / cellSize, floorDepth / cellSize) },
        uGridWidth: { value: GRID.width },
        uGridColor: { value: new THREE.Color(GRID.color) },
        uGridStrength: { value: GRID.strength },
        uGridDiagonal: { value: GRID.diagonal },
        uGridEdge: { value: GRID.edgeFade },
        uPaperColor: { value: new THREE.Color(GRID.paperColor) },
        uAccent: { value: new THREE.Color(NEON) },
        uCrestTint: { value: CREST_TINT },
        uTraceTime: traceTime,
        uTraceChance: { value: showSlash ? 0 : TRACE.floorChance },
        uTraceRun: { value: TRACE.floorRun },
        uGlobalAlpha: { value: 0 },
      },
    });
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(
        floorWidth,
        floorDepth,
        showSlash ? GROUND.segments : WIDE.segX,
        showSlash ? GROUND.segments : WIDE.segY,
      ),
      groundMat,
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.z = GROUND.z;
    ground.frustumCulled = false;
    ground.renderOrder = 1;
    sceneBack.add(ground);

    /* ---------- the slash ---------- */
    const slash = new THREE.Group();
    slash.renderOrder = 1003;
    slash.scale.setScalar(SLASH.scale * SCENE_SCALE);
    const slashRest = new THREE.Vector3(0, SLASH.y * SCENE_SCALE, 0);
    slash.position.copy(slashRest);
    sceneFront.add(slash);

    // the thin cross-hatch: wireframe_neon on the glass shell
    const hatchMat = new THREE.MeshPhongMaterial({
      color: NEON,
      emissive: NEON,
      emissiveIntensity: NEON_EMISSIVE_INTENSITY,
      wireframe: true,
      side: THREE.DoubleSide,
      fog: false,
      transparent: true,
      opacity: 0,
    });
    const hatch = new THREE.Mesh(shearedBox(SLASH.segX, SLASH.segY, SLASH.segZ), hatchMat);
    hatch.frustumCulled = false;
    slash.add(hatch);

    // the thick outline: the neon piece, solid beams on the twelve edges
    const beamMat = new THREE.MeshPhongMaterial({
      color: NEON,
      emissive: NEON,
      emissiveIntensity: NEON_EMISSIVE_INTENSITY,
      side: THREE.DoubleSide,
      fog: false,
      transparent: true,
      opacity: 0,
    });
    const beams = new THREE.Mesh(slashBeams(), beamMat);
    beams.frustumCulled = false;
    slash.add(beams);

    /* The particles live in a pivot scaled back by the slash scale, so their
       positions, throw and chaos are in world units, not in the slash's
       scaled space. */
    const particlePivot = new THREE.Group();
    particlePivot.scale.setScalar(1 / (SLASH.scale * SCENE_SCALE));
    slash.add(particlePivot);

    const blank = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    blank.needsUpdate = true;
    const particleMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: common.uTime,
        uBurst: { value: 0 },
        uRefill: { value: 0 },
        uLife: { value: PARTICLES.maxAge },
        uStagger: { value: PARTICLES.stagger },
        uChaos: { value: PARTICLES.chaos },
        uThrow: { value: PARTICLES.throw },
        uSize: { value: PARTICLES.size },
        uMaxSize: { value: PARTICLES.maxSize },
        uSizeScale: { value: PARTICLES.sizeScale },
        uPx: { value: dpr },
        uOpacity: { value: PARTICLES.opacity },
        uGlobalAlpha: { value: 0 },
        uMap: { value: blank },
        uHasMap: { value: 0 },
        uC0: { value: new THREE.Color(PARTICLES.palette[0]) },
        uC1: { value: new THREE.Color(PARTICLES.palette[1]) },
        uC2: { value: new THREE.Color(PARTICLES.palette[2]) },
        uC3: { value: new THREE.Color(PARTICLES.palette[3]) },
      },
    });
    const motes = new THREE.Points(particleGeometry(), particleMat);
    motes.frustumCulled = false;
    motes.renderOrder = 3001;
    particlePivot.add(motes);

    /* The soft sprite nk uses for each speck. The shader falls back to a
       soft circle if it is missing. */
    let disposed = false;
    let sprite: THREE.Texture | null = null;
    new THREE.TextureLoader().load(
      "/textures/particles/4.png",
      (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        sprite = tex;
        particleMat.uniforms.uMap.value = tex;
        particleMat.uniforms.uHasMap.value = 1;
      },
      undefined,
      () => {},
    );

    /* The shock always leaves from under the slash, not from the hit point. */
    const slashWorld = new THREE.Vector3();
    const fireShock = () => {
      slash.getWorldPosition(slashWorld);
      common.uShockOrigin.value.copy(slashWorld);
      common.uShockStart.value = common.uTime.value;
    };

    /* One hover fires everything at once: the burst, the blink, the shake,
       and the ripple. Times are on the same clock as uTime. */
    let burstStart = -1e3;
    let blinkLevel = 0;
    let shakeLevel = 0;
    const triggerRay = (t: number) => {
      burstStart = t;
      blinkLevel = 1;
      shakeLevel = 1;
    };

    /* ---------- pointer ---------- */
    const ndc = new THREE.Vector2();
    const prevNdc = new THREE.Vector2();
    const velocity = new THREE.Vector2();
    const raycaster = new THREE.Raycaster();
    const hitTargets = showSlash ? [hatch, beams] : []; // the glass and beams, not the specks
    let inside = false;
    let hovering = false;
    let hoverHeldUntil = 0;
    let screenX = 0;
    let screenY = 0;

    const onMove = (e: PointerEvent) => {
      const r = frontWrap.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      inside = x >= 0 && x <= 1 && y >= 0 && y <= 1;
      ndc.set(x * 2 - 1, -(y * 2 - 1));
      screenX = e.clientX;
      screenY = e.clientY;
    };
    const onLeave = () => {
      inside = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);

    /* ---------- typing ----------
       Only that something changed is used. What was typed is never read. */
    let nextTap = 0;
    let lastTap = -1e3;
    const addTap = () => {
      const now = common.uTime.value;
      if (now - lastTap < WIDE.tap.gap) return;
      lastTap = now;
      taps[nextTap].set((Math.random() * 2 - 1) * WIDE.tap.spread, WIDE.tap.z, now);
      nextTap = (nextTap + 1) % taps.length;
    };
    const onPress = (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest("button")) addTap();
    };
    const tapsOn = !showSlash && !reduce;
    if (tapsOn) {
      document.addEventListener("input", addTap);
      document.addEventListener("submit", addTap);
      document.addEventListener("pointerdown", onPress);
    }

    /* ---------- camera rig ----------
       Their orbit is driven by SCROLL progress, not by the pointer. The
       pointer only adds parallax: a little yaw and a little lift. */
    const aim = new THREE.Vector3(0, CAMERA.aimHeight, 0);
    const eye = new THREE.Vector3();
    const parallax = { yaw: 0, lift: 0 };

    const placeCamera = (p: number) => {
      const t = (p - CAMERA.phase) * Math.PI * 2 * CAMERA.turns;
      const swell = 1 - Math.pow(2 * p - 1, 2);
      const r = CAMERA.distance * (1 + CAMERA.swell * swell);
      const h = CAMERA.height * (1 + 0.35 * swell);
      eye.set(aim.x + r * Math.sin(t), h, aim.z + r * Math.cos(t));

      const c = Math.cos(parallax.yaw);
      const s = Math.sin(parallax.yaw);
      const dx = eye.x - aim.x;
      const dz = eye.z - aim.z;
      eye.x = aim.x + dx * c - dz * s;
      eye.z = aim.z + dx * s + dz * c;
      eye.y += parallax.lift;

      camera.position.copy(eye);
      camera.lookAt(aim);
    };

    /** 0..1 as the slot crosses the viewport, which is what their scroll gives. */
    const scrollProgress = () => {
      const r = frontWrap.getBoundingClientRect();
      const span = r.height + window.innerHeight;
      if (span <= 0) return 0.5;
      return Math.min(1, Math.max(0, (window.innerHeight - r.top) / span));
    };

    /* ---------- size ---------- */
    const resize = () => {
      const w = frontWrap.clientWidth || 1;
      const h = frontWrap.clientHeight || 1;
      rendererBack.setSize(w, h, false);
      rendererFront?.setSize(w, h, false);
      viewport.value.set(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(frontWrap);
    ro.observe(backWrap);

    let visible = true;
    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    io.observe(frontWrap);

    /* ---------- loop ---------- */
    const t0 = performance.now();
    let last = t0;
    let raf = 0;
    let cx = 0;
    let cy = 0;
    let landed = false;

    /* slash spring: stiffness and damping as their helper derives them */
    const stiffness = 3 + 90 * SPRING.damping;
    const friction = 2 * Math.sqrt(stiffness) * 0.55;
    const slashVel = new THREE.Vector3();
    const push = new THREE.Vector3();
    const right = new THREE.Vector3();
    const up = new THREE.Vector3();
    const fwd = new THREE.Vector3();
    const projected = new THREE.Vector3();
    const offset = new THREE.Vector3();

    const tick = () => {
      raf = requestAnimationFrame(tick);
      // Nothing is drawn behind a full-screen window, such as the demo. On a slow computer that made the demo slow.
      if (!visible || document.querySelector("dialog[open]")) return;

      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = (now - t0) / 1000;
      common.uTime.value = t;
      // Reduced motion keeps one still set of lit lines.
      traceTime.value = reduce ? 3 : t;
      swellTime.value = reduce ? 0 : t * WIDE.swellSpeed;

      /* reveal: ground, then the slash dropping in from +900 */
      const groundIn = Math.min(1, Math.max(0, t / REVEAL.seconds));
      const slashIn = Math.min(1, Math.max(0, (t - REVEAL.stagger * 2) / REVEAL.seconds));
      const easeGround = groundIn * groundIn * (3 - 2 * groundIn);
      const easeSlash = 1 - Math.pow(1 - slashIn, 3);
      groundMat.uniforms.uGlobalAlpha.value = easeGround;
      domeMat.uniforms.uGlobalAlpha.value = easeGround;
      traceAlpha.value = easeGround;
      particleMat.uniforms.uGlobalAlpha.value = easeSlash;
      hatchMat.opacity = easeSlash;
      beamMat.opacity = easeSlash;
      slashRest.y = SLASH.y * SCENE_SCALE + REVEAL.slashDrop * (1 - easeSlash);

      /* the burst on landing: the slash arrives and its specks fly, as on nk */
      if (!landed && slashIn >= 1) {
        landed = true;
        if (!reduce) triggerRay(t);
      }

      /* burst timeline: fly out over burstSeconds, then the specks re-form
         at their spawn points and fade back in over refillSeconds */
      const age = t - burstStart;
      const burstLen = PARTICLES.burstSeconds;
      const cycleLen = burstLen + PARTICLES.refillSeconds;
      if (age < burstLen) {
        particleMat.uniforms.uBurst.value = Math.max(0, age) / burstLen;
        particleMat.uniforms.uRefill.value = 0;
      } else if (age < cycleLen) {
        particleMat.uniforms.uBurst.value = 0;
        particleMat.uniforms.uRefill.value = 1 - (age - burstLen) / PARTICLES.refillSeconds;
      } else {
        particleMat.uniforms.uBurst.value = 0;
        particleMat.uniforms.uRefill.value = 0;
      }

      /* blink: the emissive pulses three times as the level drains */
      if (blinkLevel > 0) blinkLevel = Math.max(0, blinkLevel - dt / BLINK.seconds);
      const blinkO = 0.5 + 0.5 * Math.cos(blinkLevel * BLINK.cycles * Math.PI * 2);
      const blinkH = blinkLevel * blinkO;
      const emissive = NEON_EMISSIVE_INTENSITY * (1 + BLINK.gain * blinkH);
      hatchMat.emissiveIntensity = emissive;
      beamMat.emissiveIntensity = emissive;

      /* shake: the whole bar rocks a few degrees and settles */
      if (shakeLevel > 0) shakeLevel = Math.max(0, shakeLevel - dt / SHAKE.decay);
      const shakeI = shakeLevel * shakeLevel * SHAKE.amount;
      slash.rotation.z = Math.sin(t * 90) * shakeI;
      slash.rotation.x = Math.cos(t * 74) * shakeI * 0.6;

      /* pointer parallax, damped */
      const targetYaw = inside && !reduce ? ndc.x * CAMERA.parallaxYaw : 0;
      const targetLift = inside && !reduce ? ndc.y * CAMERA.parallaxLift : 0;
      parallax.yaw += (targetYaw - parallax.yaw) * CAMERA.parallaxDamping;
      parallax.lift += (targetLift - parallax.lift) * CAMERA.parallaxDamping;

      placeCamera(reduce ? 0.5 : scrollProgress());
      camera.updateMatrixWorld();

      velocity.set(ndc.x - prevNdc.x, ndc.y - prevNdc.y).multiplyScalar(dt > 0 ? 1 / dt : 0);
      prevNdc.copy(ndc);

      /* hover: one burst, shock and blink per entry, held for leaveGrace after the ray misses */
      if (inside) {
        raycaster.setFromCamera(ndc, camera);
        const hit = raycaster.intersectObjects(hitTargets, false).length > 0;
        if (hit) {
          if (!hovering) {
            hovering = true;
            if (!reduce) {
              fireShock();
              triggerRay(t);
            }
          }
          hoverHeldUntil = t + SPRING.leaveGrace;
        } else if (hovering && t > hoverHeldUntil) {
          hovering = false;
        }
      } else if (hovering && t > hoverHeldUntil) {
        hovering = false;
      }

      /* the slash itself does not ripple - it is pushed by the pointer and
         springs back, which is the wobble you feel when you sweep across it */
      push.set(0, 0, 0);
      if (!reduce && velocity.lengthSq() > 1e-8) {
        projected.copy(slash.position).project(camera);
        const d = Math.hypot(projected.x - ndc.x, projected.y - ndc.y);
        if (projected.z < 1 && d < SPRING.reach) {
          const falloff = 1 - d / SPRING.reach;
          camera.matrixWorld.extractBasis(right, up, fwd);
          const speed = velocity.length();
          const clamp = speed > 3 ? 3 / speed : 1;
          push
            .copy(right)
            .multiplyScalar(velocity.x * clamp)
            .addScaledVector(up, velocity.y * clamp)
            .multiplyScalar(SPRING.travel * falloff * falloff * 60);
        }
      }

      offset.subVectors(slashRest, slash.position);
      slashVel
        .addScaledVector(offset, stiffness * dt)
        .addScaledVector(slashVel, -friction * dt)
        .addScaledVector(push, dt);
      slash.position.addScaledVector(slashVel, dt);

      offset.subVectors(slash.position, slashRest);
      const travelled = offset.length();
      const maxTravel = 1.1 * SPRING.travel * SLASH.scale * SCENE_SCALE;
      if (travelled > maxTravel) {
        offset.multiplyScalar(1 / travelled);
        slash.position.copy(slashRest).addScaledVector(offset, maxTravel);
        const along = slashVel.dot(offset);
        if (along > 0) slashVel.addScaledVector(offset, -1.3 * along);
      }

      const c = cursorRef.current;
      if (c) {
        cx += (screenX - cx) * 0.18;
        cy += (screenY - cy) * 0.18;
        c.style.transform = `translate3d(${cx}px,${cy}px,0) translate(-50%,-50%)`;
        c.style.opacity = hasMouse && (screenX || screenY) ? "1" : "0";
      }

      rendererBack.render(sceneBack, camera);
      rendererFront?.render(sceneFront, camera);
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("input", addTap);
      document.removeEventListener("submit", addTap);
      document.removeEventListener("pointerdown", onPress);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      [sceneBack, sceneFront].forEach((s) =>
        s.traverse((o) => {
          const m = o as THREE.Mesh;
          m.geometry?.dispose?.();
          const mat = m.material as THREE.Material | THREE.Material[] | undefined;
          if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
          else mat?.dispose?.();
        }),
      );
      blank.dispose();
      sprite?.dispose();
      rendererBack.dispose();
      rendererFront?.dispose();
      rendererBack.domElement.remove();
      rendererFront?.domElement.remove();
    };
  }, [showSlash]);

  return (
    <>
      <div ref={backRef} aria-hidden className={BACK_CLASS} style={showSlash ? BACK_STYLE : WIDE_BACK_STYLE} />
      <div ref={frontRef} aria-hidden className={FRONT_CLASS} />
      {cursor && (
        <div
          ref={cursorRef}
          aria-hidden
          style={{
            position: "fixed",
            left: 0,
            top: 0,
            width: 44,
            height: 44,
            borderRadius: "50%",
            background: "rgba(20,30,30,0.09)",
            pointerEvents: "none",
            zIndex: 50,
            opacity: 0,
            display: "grid",
            placeItems: "center",
          }}
        >
          <span
            style={{
              width: 5,
              height: 5,
              borderRadius: "50%",
              background: `#${NEON.toString(16).padStart(6, "0")}`,
            }}
          />
        </div>
      )}
    </>
  );
}
