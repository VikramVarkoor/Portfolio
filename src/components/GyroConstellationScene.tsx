"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { subscribeScroll } from "@/lib/scrollStore";

type RGB = readonly [number, number, number];

const GOLD: RGB = [1.0, 0.77, 0.35];
const CYAN: RGB = [0.43, 0.88, 1.0];
const WHITE: RGB = [1.0, 0.97, 0.92];

// Constellation category colours: Gold = Hardware, Blue = Data, White = AI
const CONST_GOLD: RGB = [1.0, 0.78, 0.36];
const CONST_BLUE: RGB = [0.34, 0.76, 1.0];
const CONST_WHITE: RGB = [0.97, 0.98, 1.0];

// 11 Archive Projects in exact order of ARCHIVE_PROJECTS
// 0 = Hardware (Gold), 1 = Data (Blue), 2 = AI (White)
const STAR_CATS: (0 | 1 | 2)[] = [
  2, // 0: Deriv Trading Agent (AI)
  1, // 1: Churn-CLV-DBT (Data)
  0, // 2: Syncrow IoT R&D (Hardware)
  2, // 3: Pitch Angle Finder (AI)
  2, // 4: AI Audit Risk Analyzer (AI)
  1, // 5: Smart Meter Analytics (Data)
  0, // 6: Power Quality Analyzer (Hardware)
  0, // 7: Smart Recycling Bin (Hardware)
  1, // 8: Carbon & CSR Odoo ERP (Data)
  1, // 9: Retail Operations Analytics (Data)
  0, // 10: USB RGB Controller PCB (Hardware)
];

const CONST_LINKS: [number, number][] = [
  [0, 3],
  [0, 1],
  [1, 3],
  [1, 4],
  [1, 5],
  [1, 9],
  [3, 4],
  [5, 9],
  [5, 6],
  [8, 9],
  [6, 7],
  [6, 2],
  [2, 10],
  [7, 10],
];

const catColor = (cat: 0 | 1 | 2): RGB =>
  cat === 0 ? CONST_GOLD : cat === 1 ? CONST_BLUE : CONST_WHITE;

const R = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const smoothstep = (e0: number, e1: number, x: number) => ease(clamp((x - e0) / (e1 - e0), 0, 1));

const FOV = 34;
const CY = 1.3;
const DIST = 10.5;
const RMAX = 3.3;
const wy = (r: number) => -0.1 - 0.55 / Math.sqrt(r * r + 0.2);
const YB = wy(0);
const wellFall = (r: number) => clamp(1.2 - (r / RMAX) * (r / RMAX) * 1.05, 0.12, 1);

const POINT_VS = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  attribute vec3 aColor;
  attribute float aRand;
  attribute vec3 aScatter;

  uniform float uScale;
  uniform float uFocus;
  uniform float uIn;
  uniform float uDof;
  uniform float uThin;
  uniform float uExplode;

  varying vec3 vC;
  varying float vA;

  void main() {
    vec3 p = position + aScatter * uExplode;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float d = max(0.2, -mv.z);

    float coc = abs(d - uFocus) / uFocus;
    float base = max(aSize * uScale / d, 1.7);
    float sz = base * (1.0 + coc * uDof * 2.6);
    gl_PointSize = sz;

    float depth = clamp(1.3 - (d - uFocus) * 0.11, 0.2, 1.5);
    float a = aAlpha * uIn * depth * clamp((base * base) / (sz * sz), 0.15, 1.0);

    gl_Position = projectionMatrix * mv;

    if (uThin > 0.001) {
      float tx = (gl_Position.x / gl_Position.w + 1.0) * 0.5;
      float ty = (1.0 - gl_Position.y / gl_Position.w) * 0.5;
      float jx = (aRand - 0.5) * 0.16;
      float jy = (fract(aRand * 13.37) - 0.5) * 0.16;
      float mask = smoothstep(0.60 + jx, 0.34 + jx, tx)
                 * smoothstep(0.08 + jy, 0.32 + jy, ty)
                 * smoothstep(0.95 + jy, 0.68 + jy, ty);
      a *= 1.0 - 0.58 * uThin * mask;
    }

    vA = a;
    vC = aColor;
  }
`;

const POINT_FS = /* glsl */ `
  varying vec3 vC;
  varying float vA;

  void main() {
    if (vA < 0.004) discard;
    float r = length(gl_PointCoord - 0.5) * 2.0;
    if (r > 1.0) discard;
    gl_FragColor = vec4(vC, exp(-r * r * 3.6) * vA);
  }
`;

const LINE_VS = /* glsl */ `
  attribute float aAlpha;
  attribute vec3 aColor;
  attribute float aRand;

  uniform float uIn;
  uniform float uThin;

  varying vec3 vC;
  varying float vA;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float tx = (gl_Position.x / gl_Position.w + 1.0) * 0.5;
    float ty = (1.0 - gl_Position.y / gl_Position.w) * 0.5;
    float jx = (aRand - 0.5) * 0.16;
    float jy = (fract(aRand * 11.73) - 0.5) * 0.16;
    float mask = smoothstep(0.60 + jx, 0.34 + jx, tx)
               * smoothstep(0.08 + jy, 0.32 + jy, ty)
               * smoothstep(0.95 + jy, 0.68 + jy, ty);
    float a = aAlpha * uIn * (1.0 - 0.58 * uThin * mask);
    vA = a;
    vC = aColor;
  }
`;

const LINE_FS = /* glsl */ `
  varying vec3 vC;
  varying float vA;

  void main() {
    if (vA < 0.004) discard;
    gl_FragColor = vec4(vC, vA);
  }
`;

interface LayerData {
  geo: THREE.BufferGeometry;
  mat: THREE.ShaderMaterial;
  pos: Float32Array;
  col: Float32Array;
  sz: Float32Array;
  al: Float32Array;
  rn: Float32Array;
  sc: Float32Array;
  count: number;
  add: (
    x: number,
    y: number,
    z: number,
    c: RGB,
    s: number,
    a: number,
    sx?: number,
    sy?: number,
    szOff?: number
  ) => void;
}

function createLayer(
  maxCount: number,
  sharedUniforms: { uScale: { value: number }; uFocus: { value: number } },
  dof: number,
  thin: number
): LayerData {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(maxCount * 3);
  const col = new Float32Array(maxCount * 3);
  const sz = new Float32Array(maxCount);
  const al = new Float32Array(maxCount);
  const rn = new Float32Array(maxCount);
  const sc = new Float32Array(maxCount * 3);

  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(sz, 1));
  geo.setAttribute("aAlpha", new THREE.BufferAttribute(al, 1));
  geo.setAttribute("aRand", new THREE.BufferAttribute(rn, 1));
  geo.setAttribute("aScatter", new THREE.BufferAttribute(sc, 3));

  const mat = new THREE.ShaderMaterial({
    vertexShader: POINT_VS,
    fragmentShader: POINT_FS,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uScale: sharedUniforms.uScale,
      uFocus: sharedUniforms.uFocus,
      uIn: { value: 0 },
      uDof: { value: dof },
      uThin: { value: thin },
      uExplode: { value: 0 },
    },
  });

  return {
    geo,
    mat,
    pos,
    col,
    sz,
    al,
    rn,
    sc,
    count: 0,
    add(x, y, z, c, s, a, sx = 0, sy = 0, szOff = 0) {
      const k = this.count++;
      pos[k * 3] = x;
      pos[k * 3 + 1] = y;
      pos[k * 3 + 2] = z;
      col[k * 3] = c[0];
      col[k * 3 + 1] = c[1];
      col[k * 3 + 2] = c[2];
      sz[k] = s;
      al[k] = a;
      rn[k] = Math.random();
      sc[k * 3] = sx;
      sc[k * 3 + 1] = sy;
      sc[k * 3 + 2] = szOff;
    },
  };
}

interface DustParticle {
  x: number;
  z: number;
  h: number;
  rn: number;
  sp: number;
  c: RGB;
  s: number;
  age: number;
  wobSide: number;
  wobY: number;
  delay: number;
  // Stage 2: Selected Work 3D Signal Wave target
  wx: number;
  wyBase: number;
  wz: number;
  wc: RGB;
  // Stage 3: More Builds Constellation target
  tx: number;
  ty: number;
  tz: number;
  tc: RGB;
  ts: number;
  starA: number;
  starB: number;
  linkT: number;
  // Stage 4: Research & Contact Dispersed Stardust target
  rx: number;
  ry: number;
  rz: number;
  rc: RGB;
  ra: number;
  rph: number;
  // Outward dispersion vector during morphs
  dx: number;
  dy: number;
  dz: number;
}

interface AmbientMote {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  s: number;
  c: RGB;
  ph: number;
  a: number;
}

function GyroStageInner({ isMobile, reduced }: { isMobile: boolean; reduced: boolean }) {
  const { camera, gl, size } = useThree();
  const ringGroupRefs = useRef<(THREE.Group | null)[]>([null, null, null]);
  const ringPointsRefs = useRef<(THREE.Points | null)[]>([null, null, null]);

  const scrollRef = useRef({ pWave: 0, pConst: 0, pDisperse: 0, pContact: 0 });
  const qualityRef = useRef({ avgMs: 16, slowSec: 0, tier: 0 });
  const prevStateRef = useRef({
    pWave: -1,
    pConst: -1,
    pDisperse: -1,
    pContact: -1,
    activeIdx: -1,
  });
  const pointerRef = useRef({ mx: 0, my: 0, tmx: 0, tmy: 0 });
  const archiveRef = useRef({ activeStar: 0, targetRotY: 0, currentRotY: 0, dragOffset: 0 });
  const timeRef = useRef(reduced ? 4.0 : 0);
  const heroFxRef = useRef({ centerPull: 0, charge: 0, burst: 0 });
  const hiddenRef = useRef(false);
  const prevWellP = useRef(-1);
  const coreProjRef = useRef(new THREE.Vector3());

  const sceneData = useMemo(() => {
    const sharedUniforms = {
      uScale: { value: 1 },
      uFocus: { value: DIST },
    };

    const scaleN = isMobile ? 0.5 : 1;

    // 1. GRAVITY WELL
    const maxWell = Math.ceil((3200 + 8 * 760 + 20 * 150 + 500 + 1000) * scaleN);
    const well = createLayer(maxWell, sharedUniforms, 0.5, 0);

    const addWellPt = (r: number, th: number, a: number, s: number) => {
      const j = R(-0.01, 0.01);
      well.add(
        Math.cos(th) * r + j,
        wy(r) + R(-0.01, 0.01),
        Math.sin(th) * r + j,
        GOLD,
        s * 0.0135,
        a * 1.25 * wellFall(r),
        Math.cos(th) * R(0.6, 2.2),
        R(-0.5, 1.2),
        Math.sin(th) * R(0.6, 2.2)
      );
    };

    [0.35, 0.6, 0.9, 1.25, 1.65, 2.1, 2.6, 3.2].forEach((r) => {
      const n = Math.round((150 + r * 190) * scaleN);
      for (let j = 0; j < n; j++) {
        addWellPt(r, (j / n) * 6.283 + R(-0.01, 0.01), 0.8, R(0.9, 1.6));
      }
    });

    const spokePts = Math.round(150 * scaleN);
    for (let sp = 0; sp < 20; sp++) {
      const th = (sp / 20) * 6.283;
      for (let j = 0; j < spokePts; j++) {
        const r = 0.2 + RMAX * Math.pow(j / spokePts, 0.9);
        addWellPt(r, th + R(-0.004, 0.004), 0.7, R(0.9, 1.5));
      }
    }

    const fillPts = Math.round(3000 * scaleN);
    for (let j = 0; j < fillPts; j++) {
      const r = RMAX * Math.sqrt(Math.random());
      addWellPt(r, R(0, 6.283), 0.5 * R(0.5, 1), R(0.7, 1.3));
    }

    const poolPts = Math.round(500 * scaleN);
    for (let j = 0; j < poolPts; j++) {
      addWellPt(R(0, 0.55) * Math.random(), R(0, 6.283), 1.1, R(1, 1.8));
    }

    well.geo.setDrawRange(0, well.count);
    const wellBasePos = new Float32Array(well.pos.subarray(0, well.count * 3));

    // 2. CORE
    const core = createLayer(900, sharedUniforms, 0, 0);
    const coreInner = Math.round(520 * scaleN);
    const coreShell = Math.round(300 * scaleN);
    for (let i = 0; i < coreInner; i++) {
      const u = R(-1, 1);
      const th = R(0, 6.283);
      const q = Math.sqrt(1 - u * u);
      const rr = 0.22 * Math.cbrt(Math.random());
      core.add(rr * q * Math.cos(th), CY + rr * u, rr * q * Math.sin(th), WHITE, 0.012, 1);
    }
    for (let i = 0; i < coreShell; i++) {
      const u = R(-1, 1);
      const th = R(0, 6.283);
      const q = Math.sqrt(1 - u * u);
      const rr = 0.34 * R(0.9, 1);
      core.add(rr * q * Math.cos(th), CY + rr * u, rr * q * Math.sin(th), CYAN, 0.009, 0.5);
    }
    core.add(0, CY, 0, CYAN, 1.25, 0.16);
    core.add(0, CY, 0, [0.7, 0.92, 1], 0.62, 0.3);
    core.add(0, CY, 0, WHITE, 0.28, 0.7);
    core.geo.setDrawRange(0, core.count);

    // 3. BEAM
    const beamCount = Math.round(220 * scaleN);
    const beam = createLayer(beamCount, sharedUniforms, 0, 0);
    const beamT = new Float32Array(beamCount);
    for (let i = 0; i < beamCount; i++) {
      const y = YB + Math.random() * (CY - YB);
      beam.add(R(-0.014, 0.014), y, R(-0.014, 0.014), CYAN, R(0.007, 0.012), 0.5);
      beamT[i] = (y - YB) / (CY - YB);
    }
    beam.geo.setDrawRange(0, beam.count);

    // 4. RINGS
    const ringDefs = [
      { rad: 0.95, tx: 0.5, tz: 0, sx: 0.3, sz: 0.22, c: GOLD, a: 1, n: Math.round(1900 * scaleN), ticks: true, ph: 0 },
      { rad: 0.95, tx: -0.5, tz: 0, sx: -0.26, sz: 0.3, c: GOLD, a: 1, n: Math.round(1900 * scaleN), ticks: true, ph: 2.1 },
      { rad: 1.3, tx: 0, tz: 0.6, sx: 0.18, sz: -0.24, c: CYAN, a: 0.6, n: Math.round(1400 * scaleN), ticks: false, ph: 4.2 },
    ];

    const rings = ringDefs.map((rd) => {
      const L = createLayer(rd.n + 400, sharedUniforms, 0.6, 0);
      for (let i = 0; i < rd.n; i++) {
        const th = R(0, 6.283);
        const rr = rd.rad + R(-0.012, 0.012);
        const cx = rr * Math.cos(th);
        const cz = rr * Math.sin(th);
        L.add(
          cx,
          R(-0.016, 0.016),
          cz + R(-0.016, 0.016),
          rd.c,
          R(1, 1.7) * 0.0125,
          rd.a,
          cx * R(0.6, 1.8),
          R(-0.9, 0.9),
          cz * R(0.6, 1.8)
        );
      }
      if (rd.ticks) {
        const tickSteps = isMobile ? 4 : 7;
        for (let t = 0; t < 48; t++) {
          const th = (t / 48) * 6.283;
          const major = t % 4 === 0;
          const len = major ? 0.08 : 0.035;
          for (let k = 0; k < tickSteps; k++) {
            const rr = rd.rad + 0.014 + (len * k) / tickSteps;
            const cx = rr * Math.cos(th);
            const cz = rr * Math.sin(th);
            L.add(
              cx,
              0,
              cz,
              rd.c,
              0.0115,
              rd.a * (major ? 1 : 0.65),
              cx * R(0.7, 1.9),
              R(-0.8, 0.8),
              cz * R(0.7, 1.9)
            );
          }
        }
      }
      L.geo.setDrawRange(0, L.count);
      return { rd, L };
    });

    // 5. CONSTELLATION TARGETS
    const starPositions: THREE.Vector3[] = [];
    const starCount = STAR_CATS.length;
    for (let s = 0; s < starCount; s++) {
      const ang = (s / starCount) * Math.PI * 2;
      const rad = 3.25 + ((s % 3) - 1) * 0.35;
      const y = 0.55 + Math.sin(s * 1.9) * 0.72 + (s % 2 === 0 ? 0.25 : -0.18);
      starPositions.push(new THREE.Vector3(Math.sin(ang) * rad, y, Math.cos(ang) * rad * 0.55));
    }

    // 6. DUST + COMET TAILS + WAVE TARGETS + CONSTELLATION TARGETS + DISPERSED STARDUST
    const M = isMobile ? 3800 : 7500;
    const dustLayer = createLayer(M, sharedUniforms, 0.8, 1);
    dustLayer.count = M;
    dustLayer.geo.setDrawRange(0, M);

    const lineGeo = new THREE.BufferGeometry();
    const lpos = new Float32Array(M * 6);
    const lcol = new Float32Array(M * 6);
    const lal = new Float32Array(M * 2);
    const lrn = new Float32Array(M * 2);
    lineGeo.setAttribute("position", new THREE.BufferAttribute(lpos, 3));
    lineGeo.setAttribute("aColor", new THREE.BufferAttribute(lcol, 3));
    lineGeo.setAttribute("aAlpha", new THREE.BufferAttribute(lal, 1));
    lineGeo.setAttribute("aRand", new THREE.BufferAttribute(lrn, 1));

    const lineMat = new THREE.ShaderMaterial({
      vertexShader: LINE_VS,
      fragmentShader: LINE_FS,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uIn: { value: 0 }, uThin: { value: 1 } },
    });

    const spawnDust = (p: DustParticle, first: boolean) => {
      p.x = -2.6 + (R(0, 1) + R(0, 1) + R(0, 1) - 1.5) * 5.4 + R(-1.2, 1.2);
      p.z = (R(0, 1) + R(0, 1) + R(0, 1) - 1.5) * 5.2 + R(-1, 1);
      p.h = R(-3.2, 3.6);
      p.rn = Math.random();
      p.sp = R(0.7, 1.25);
      p.c = Math.random() < 0.82 ? GOLD : CYAN;
      p.s = R(0.8, 1.5) * 0.017;
      p.age = first ? 9 : 0;
      p.wobSide = R(-0.22, 0.22);
      p.wobY = R(-0.18, 0.18);
    };

    const dust: DustParticle[] = [];
    const starsEnd = Math.floor(M * 0.46);
    const linksEnd = Math.floor(M * 0.84);
    const waveCols = Math.ceil(Math.sqrt(M * 1.65));
    const waveRows = Math.ceil(M / waveCols);

    for (let i = 0; i < M; i++) {
      // Stage 2: Wave grid target (Selected Work)
      const col = i % waveCols;
      const row = Math.floor(i / waveCols);
      const wx = (col / waveCols - 0.5) * 13.0 + R(-0.04, 0.04);
      const wz = (row / waveRows - 0.5) * 7.8 - 0.8 + R(-0.04, 0.04);
      const wyBase = -0.35;
      const wc: RGB = Math.random() < 0.42 ? CYAN : GOLD;

      // Stage 3: Constellation target (More Builds)
      let tx = 0;
      let ty = 0;
      let tz = 0;
      let tc: RGB = CONST_BLUE;
      let ts = 0.015;
      let starA = -1;
      let starB = -1;
      let linkT = Math.random();

      if (i < starsEnd) {
        const sIdx = i % starCount;
        const center = starPositions[sIdx];
        const isFlare = Math.random() < 0.24;
        if (isFlare) {
          const axis = i % 3;
          const d = R(-0.26, 0.26);
          tx = center.x + (axis === 0 ? d : 0);
          ty = center.y + (axis === 1 ? d : 0);
          tz = center.z + (axis === 2 ? d : 0);
        } else {
          const u = R(-1, 1);
          const th = R(0, 6.283);
          const q = Math.sqrt(1 - u * u);
          const rr = Math.pow(Math.random(), 1.35) * 0.17;
          tx = center.x + rr * q * Math.cos(th);
          ty = center.y + rr * u;
          tz = center.z + rr * q * Math.sin(th);
        }
        tc = catColor(STAR_CATS[sIdx]);
        ts = R(0.014, 0.026);
        starA = sIdx;
      } else if (i < linksEnd) {
        const [aIdx, bIdx] = CONST_LINKS[i % CONST_LINKS.length];
        const pA = starPositions[aIdx];
        const pB = starPositions[bIdx];
        linkT = Math.random();
        tx = pA.x + (pB.x - pA.x) * linkT + R(-0.016, 0.016);
        ty = pA.y + (pB.y - pA.y) * linkT + R(-0.016, 0.016);
        tz = pA.z + (pB.z - pA.z) * linkT + R(-0.016, 0.016);
        const cA = catColor(STAR_CATS[aIdx]);
        const cB = catColor(STAR_CATS[bIdx]);
        tc = [(cA[0] + cB[0]) * 0.5, (cA[1] + cB[1]) * 0.5, (cA[2] + cB[2]) * 0.5];
        ts = R(0.01, 0.016);
        starA = aIdx;
        starB = bIdx;
      } else {
        tx = R(-7.5, 7.5);
        ty = R(-3.5, 4.2);
        tz = R(-3.0, 2.0);
        tc = Math.random() < 0.65 ? CONST_GOLD : CONST_BLUE;
        ts = R(0.008, 0.014);
      }

      // Stage 4: Dispersed Stardust target (Research & Contact)
      const rx = R(-11.5, 11.5);
      const ry = R(-5.2, 6.0);
      const rz = R(-5.0, 2.2);
      const rc: RGB = Math.random() < 0.62 ? GOLD : CYAN;
      const ra = R(0.16, 0.42);
      const rph = R(0, 6.283);

      const p: DustParticle = {
        x: 0,
        z: 0,
        h: 0,
        rn: 0,
        sp: 1,
        c: GOLD,
        s: 0.017,
        age: 9,
        wobSide: 0,
        wobY: 0,
        delay: R(0, 0.3),
        wx,
        wyBase,
        wz,
        wc,
        tx,
        ty,
        tz,
        tc,
        ts,
        starA,
        starB,
        linkT,
        rx,
        ry,
        rz,
        rc,
        ra,
        rph,
        dx: R(-2.2, 2.2),
        dy: R(-1.6, 1.8),
        dz: R(-1.8, 1.8),
      };
      spawnDust(p, true);
      dust.push(p);

      dustLayer.rn[i] = p.rn;
      lrn[i * 2] = p.rn;
      lrn[i * 2 + 1] = p.rn;
    }

    // 7. AMBIENT MOTES
    const AM = isMobile ? 1300 : 2600;
    const ambLayer = createLayer(AM, sharedUniforms, 1.1, 1);
    ambLayer.count = AM;
    ambLayer.geo.setDrawRange(0, AM);
    const amb: AmbientMote[] = [];

    for (let i = 0; i < AM; i++) {
      amb.push({
        x: R(-15, 9),
        y: R(-5, 6),
        z: R(-9, 7),
        vx: R(-0.05, 0.05),
        vy: R(-0.03, 0.05),
        vz: R(-0.05, 0.05),
        s: R(0.7, 1.4) * 0.012,
        c: Math.random() < 0.78 ? GOLD : CYAN,
        ph: R(0, 6.283),
        a: R(0.12, 0.4),
      });
      ambLayer.rn[i] = Math.random();
    }

    return {
      sharedUniforms,
      well,
      wellBasePos,
      core,
      beam,
      beamT,
      beamCount,
      rings,
      dustLayer,
      dust,
      M,
      spawnDust,
      lineGeo,
      lineMat,
      lpos,
      lcol,
      lal,
      ambLayer,
      amb,
      AM,
    };
  }, [isMobile]);

  useEffect(() => {
    const updateScroll = () => {
      const workEl = document.getElementById("work");
      const archiveEl = document.getElementById("archive");
      const researchEl = document.getElementById("research");
      const contactEl = document.getElementById("contact");
      const vh = Math.max(1, window.innerHeight);

      // Stage 1 -> 2: Hero -> Selected Work Signal Wave
      if (workEl) {
        const wTop = workEl.getBoundingClientRect().top;
        scrollRef.current.pWave = smoothstep(vh * 0.95, vh * 0.22, wTop);
      } else {
        scrollRef.current.pWave = clamp(window.scrollY / vh, 0, 1);
      }

      // Stage 2 -> 3: Selected Work Signal Wave -> More Builds Constellation
      if (archiveEl) {
        const aTop = archiveEl.getBoundingClientRect().top;
        scrollRef.current.pConst = smoothstep(vh * 0.92, vh * 0.22, aTop);
      }

      // Stage 3 -> 4: More Builds Constellation -> Dispersed Stardust (Research)
      if (researchEl) {
        const rTop = researchEl.getBoundingClientRect().top;
        scrollRef.current.pDisperse = smoothstep(vh * 0.92, vh * 0.22, rTop);
      }

      // Stage 4 -> 5: Education/IEEE -> Volumetric ASCII Contact Convergence
      if (contactEl) {
        const cTop = contactEl.getBoundingClientRect().top;
        scrollRef.current.pContact = smoothstep(vh * 0.98, vh * 0.08, cTop);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (reduced) return;
      pointerRef.current.tmx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerRef.current.tmy = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };

    const onPointerLeave = () => {
      pointerRef.current.tmx = 0;
      pointerRef.current.tmy = 0;
    };

    const onArchiveUpdate = (e: Event) => {
      const detail = (e as CustomEvent<{ activeIndex: number; dragDelta?: number }>).detail;
      if (!detail) return;
      archiveRef.current.activeStar = detail.activeIndex;
      archiveRef.current.targetRotY = -(detail.activeIndex / STAR_CATS.length) * Math.PI * 2;
      archiveRef.current.dragOffset = (detail.dragDelta || 0) * 0.004;
    };

    const onHeroFx = (e: Event) => {
      const d = (e as CustomEvent<{ centerPull?: number; charge?: number; burst?: number }>).detail;
      if (!d) return;
      if (typeof d.centerPull === "number") heroFxRef.current.centerPull = d.centerPull;
      if (typeof d.charge === "number") heroFxRef.current.charge = d.charge;
      if (typeof d.burst === "number") heroFxRef.current.burst = d.burst;
    };
    const onVisibility = () => {
      hiddenRef.current = document.hidden;
    };

    updateScroll();
    const unsubScroll = subscribeScroll(() => updateScroll());
    window.addEventListener("resize", updateScroll, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("archive-constellation", onArchiveUpdate);
    window.addEventListener("hero-transition-state", onHeroFx);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      unsubScroll();
      window.removeEventListener("resize", updateScroll);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("archive-constellation", onArchiveUpdate);
      window.removeEventListener("hero-transition-state", onHeroFx);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reduced]);

  useEffect(() => {
    return () => {
      sceneData.well.geo.dispose();
      sceneData.well.mat.dispose();
      sceneData.core.geo.dispose();
      sceneData.core.mat.dispose();
      sceneData.beam.geo.dispose();
      sceneData.beam.mat.dispose();
      sceneData.rings.forEach(({ L }) => {
        L.geo.dispose();
        L.mat.dispose();
      });
      sceneData.dustLayer.geo.dispose();
      sceneData.dustLayer.mat.dispose();
      sceneData.lineGeo.dispose();
      sceneData.lineMat.dispose();
      sceneData.ambLayer.geo.dispose();
      sceneData.ambLayer.mat.dispose();
    };
  }, [sceneData]);

  useFrame((_, delta) => {
    if (hiddenRef.current) return;

    const dt = reduced ? 0 : Math.min(0.05, delta);
    timeRef.current += dt;
    const T = timeRef.current;

    const { pWave: rawWave, pConst, pDisperse, pContact } = scrollRef.current;
    const fx = heroFxRef.current;
    const pWave = Math.max(rawWave, fx.burst);

    const ptr = pointerRef.current;
    ptr.mx += (ptr.tmx - ptr.mx) * 0.05;
    ptr.my += (ptr.tmy - ptr.my) * 0.05;

    const I = (d: number, l: number) => (reduced ? 1 : ease(clamp((T - d) / l, 0, 1)));
    const iGrid = I(0.1, 1.0);
    const iCore = I(0.8, 0.9);
    const iBeam = I(0.9, 0.8);
    const iRing = I(1.3, 1.1);
    const iDust = I(1.6, 2.2);

    // Camera: Hero offset -> Centered Wave -> Level Constellation -> Calm Stardust
    const persp = camera as THREE.PerspectiveCamera;
    const W = Math.max(1, size.width);
    const H = Math.max(1, size.height);
    const narrow = W < 760;

    const offsetBlend = 1 - Math.max(smoothstep(0.0, 0.85, pWave), fx.centerPull);
    const offX = (narrow ? 0 : -W * 0.19) * offsetBlend;
    const offY = (narrow ? -H * 0.16 : H * 0.02) * offsetBlend;
    persp.setViewOffset(W, H, offX, offY, W, H);
    persp.updateProjectionMatrix();

    const distHeroToWave = THREE.MathUtils.lerp(DIST, 9.4, pWave);
    const dist = THREE.MathUtils.lerp(distHeroToWave, 8.2, pConst);

    const heroYaw = 0.42 * Math.sin(T * 0.2 + 1) + ptr.mx * 0.4 - 0.2;
    const waveYaw = 0.12 + ptr.mx * 0.18;
    const constYaw = ptr.mx * 0.12;
    const yaw = THREE.MathUtils.lerp(THREE.MathUtils.lerp(heroYaw, waveYaw, pWave), constYaw, pConst);

    const heroPitch = 0.25 + ptr.my * 0.1 + 0.03 * Math.sin(T * 0.17);
    const wavePitch = 0.36 + ptr.my * 0.08;
    const constPitch = 0.04 + ptr.my * 0.05;
    const pitch = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(heroPitch, wavePitch, pWave),
      constPitch,
      pConst
    );
    const cp = Math.cos(pitch);
    const lookY = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.5, 0.0, pWave), 0.25, pConst);

    persp.position.set(
      Math.sin(yaw) * cp * dist,
      lookY + Math.sin(pitch) * dist,
      Math.cos(yaw) * cp * dist
    );
    persp.lookAt(0, lookY, 0);
    persp.updateMatrixWorld();
    const cpv = coreProjRef.current.set(0, CY, 0).project(persp);
    (window as unknown as { __heroCoreScreen?: { x: number; y: number } }).__heroCoreScreen = {
      x: (cpv.x * 0.5 + 0.5) * W,
      y: (-cpv.y * 0.5 + 0.5) * H,
    };

    const __adaptiveQuality = qualityRef.current;
    const frameMs = Math.min(delta * 1000, 100);
    __adaptiveQuality.avgMs = __adaptiveQuality.avgMs * 0.9 + frameMs * 0.1;
    if (__adaptiveQuality.avgMs > 20) {
      __adaptiveQuality.slowSec += delta;
      if (__adaptiveQuality.slowSec >= 2.0) {
        __adaptiveQuality.slowSec = 0;
        if (__adaptiveQuality.tier === 0) {
          __adaptiveQuality.tier = 1;
          if (gl.getPixelRatio() > 1.25) gl.setPixelRatio(1.25);
        } else if (__adaptiveQuality.tier === 1) {
          __adaptiveQuality.tier = 2;
          const total = sceneData.dustLayer.geo.attributes.position.count;
          sceneData.dustLayer.geo.setDrawRange(0, Math.floor(total * 0.65));
        }
      }
    } else {
      __adaptiveQuality.slowSec = Math.max(0, __adaptiveQuality.slowSec - delta * 0.5);
    }
    const dpr = gl.getPixelRatio();
    sceneData.sharedUniforms.uScale.value = (H * dpr) / (2 * Math.tan((FOV * Math.PI) / 360));
    sceneData.sharedUniforms.uFocus.value = dist;

    const headlineThin = 1 - smoothstep(0.0, 0.55, pWave);

    // 1. Core & Beam fade out as we leave Hero -> Selected Work
    const coreBeamFade = 1 - smoothstep(0.04, 0.48, pWave);
    const ch = fx.charge;
    sceneData.core.mat.uniforms.uIn.value = iCore * coreBeamFade * (1 + ch * 1.75);
    const cN = sceneData.core.count;
    if (cN >= 3) {
      sceneData.core.sz[cN - 3] = 1.25 * (1 + ch * 1.15);
      sceneData.core.sz[cN - 2] = 0.62 * (1 + ch * 0.95);
      sceneData.core.sz[cN - 1] = 0.28 * (1 + ch * 0.85);
      sceneData.core.geo.attributes.aSize.needsUpdate = true;
    }
    sceneData.beam.mat.uniforms.uIn.value = iBeam * coreBeamFade;

    if (coreBeamFade > 0.004) {
      const ph = (T * 0.7) % 1;
      for (let i = 0; i < sceneData.beamCount; i++) {
        const t = sceneData.beamT[i];
        sceneData.beam.al[i] =
          (0.3 + 0.7 * Math.max(0, 1 - Math.abs(ph - t) * 7)) * (t < iBeam ? 1 : 0);
      }
      sceneData.beam.geo.attributes.aAlpha.needsUpdate = true;
    }

    // 2. Gravity Well flattens and dissolves into dust
    const wellDissolve = smoothstep(0.05, 0.7, pWave);
    sceneData.well.mat.uniforms.uIn.value = iGrid * (1 - wellDissolve);
    sceneData.well.mat.uniforms.uExplode.value = wellDissolve * 1.1;

    if (wellDissolve > 0.001 || prevWellP.current > 0.001) {
      const wPos = sceneData.well.pos;
      const base = sceneData.wellBasePos;
      const keepY = 1 - wellDissolve;
      for (let i = 0; i < sceneData.well.count; i++) {
        wPos[i * 3 + 1] = base[i * 3 + 1] * keepY;
      }
      sceneData.well.geo.attributes.position.needsUpdate = true;
      prevWellP.current = wellDissolve;
    }

    // 3. Rings expand outward and dissolve
    const ringDissolve = smoothstep(0.05, 0.62, pWave);
    const ringScale = (1 - fx.charge * 0.16) + ringDissolve * 1.35;
    sceneData.rings.forEach(({ rd, L }, idx) => {
      L.mat.uniforms.uIn.value = iRing * (1 - ringDissolve);
      L.mat.uniforms.uExplode.value = ringDissolve * 1.35;
      const grp = ringGroupRefs.current[idx];
      if (grp) {
        grp.scale.setScalar(ringScale);
        grp.rotation.set(
          rd.tx + rd.sx * Math.sin(T * 0.25 + rd.ph) * 0.9,
          0,
          rd.tz + rd.sz * Math.sin(T * 0.21 + rd.ph * 1.3) * 0.9,
          "XYZ"
        );
      }
      const pts = ringPointsRefs.current[idx];
      if (pts) {
        pts.rotation.y = -(T * 0.18 + rd.ph);
      }
    });

    // 4. Constellation rotation synced with MoreBuildsRail
    const arch = archiveRef.current;
    const desiredRot = arch.targetRotY + arch.dragOffset;
    let rotDiff = desiredRot - arch.currentRotY;
    while (rotDiff > Math.PI) rotDiff -= Math.PI * 2;
    while (rotDiff < -Math.PI) rotDiff += Math.PI * 2;
    arch.currentRotY += reduced ? rotDiff : rotDiff * 0.07;
    const cosCR = Math.cos(arch.currentRotY);
    const sinCR = Math.sin(arch.currentRotY);

    // 5. Dust: Hero -> Selected Work Wave -> More Builds Constellation -> Dispersed Stardust
    const physFactor = pWave > 0.9 ? 0 : 1 - smoothstep(0.0, 0.55, pWave);
    const ramp = (0.3 + 0.7 * iDust) * physFactor;

    const { dustLayer, dust, M, spawnDust, lpos, lcol, lal } = sceneData;
    const dPos = dustLayer.pos;
    const dCol = dustLayer.col;
    const dSz = dustLayer.sz;
    const dAl = dustLayer.al;

    dustLayer.mat.uniforms.uIn.value = iDust;
    dustLayer.mat.uniforms.uThin.value = headlineThin;
    sceneData.lineMat.uniforms.uIn.value = iDust * physFactor;
    sceneData.lineMat.uniforms.uThin.value = headlineThin;

    const linkPulse = (T * 0.45) % 1;

    for (let i = 0; i < M; i++) {
      const pt = dust[i];
      const rh = Math.hypot(pt.x, pt.z) + 1e-4;
      const ux = pt.x / rh;
      const uz = pt.z / rh;

      const vr = pt.sp * (0.32 + 1.9 / (rh * 0.9 + 0.5)) * ramp;
      const vt = (pt.sp * 2.4) / (1 + Math.pow(rh / 2.6, 3)) * ramp;
      const vx = -ux * vr - uz * vt;
      const vz = -uz * vr + ux * vt;

      if (dt > 0 && physFactor > 0.01) {
        pt.x += vx * dt;
        pt.z += vz * dt;
        pt.age += dt;
        if (rh < 0.16 && pWave < 0.25) {
          spawnDust(pt, false);
          pt.age = 0;
        }
      }

      const f = Math.pow(Math.min(1, rh / 5.5), 1.15);
      const hy = CY + pt.h * f * 0.85;
      const near = 1 - Math.min(1, rh / 4.6);
      const born = Math.min(1, pt.age * 0.9);
      const dying = Math.min(1, Math.max(0, (rh - 0.16) / 0.5));
      const nb = near * (0.8 + 0.4 * pt.rn);
      const heroAlpha = (0.3 + 0.7 * nb * nb) * 1.25 * born * dying;
      const heroSize = pt.s * (1.1 + near * 0.8);

      let fx = pt.x;
      let fy = hy;
      let fz = pt.z;
      let fr = pt.c[0];
      let fg = pt.c[1];
      let fb = pt.c[2];
      let fSize = heroSize;
      let fAlpha = heroAlpha;

      // Stage 1 -> 2: Hero -> 3D Signal Wave (Selected Work)
      const tpWave = ease(clamp((pWave - pt.delay) / 0.7, 0, 1));
      if (tpWave > 0.0005) {
        const waveY =
          pt.wyBase +
          Math.sin(pt.wx * 0.75 + T * 1.15) * 0.46 +
          Math.cos(pt.wz * 0.85 - T * 0.9) * 0.36;
        const wAlpha = 0.52 + 0.18 * Math.sin(pt.wx * 0.75 + T * 1.15);
        const wSize = 0.0145;

        fx += (pt.wx - fx) * tpWave;
        fy += (waveY - fy) * tpWave;
        fz += (pt.wz - fz) * tpWave;
        fr += (pt.wc[0] - fr) * tpWave;
        fg += (pt.wc[1] - fg) * tpWave;
        fb += (pt.wc[2] - fb) * tpWave;
        fSize += (wSize - fSize) * tpWave;
        fAlpha += (wAlpha - fAlpha) * tpWave;
      }

      // Stage 2 -> 3: Signal Wave -> 11-Project Constellation (More Builds)
      const tpConst = ease(clamp((pConst - pt.delay) / 0.7, 0, 1));
      if (tpConst > 0.0005) {
        const rtx = pt.tx * cosCR - pt.tz * sinCR;
        const rtz = pt.tx * sinCR + pt.tz * cosCR;
        const rty = pt.ty;
        const disperseBump = Math.sin(tpConst * Math.PI);

        let cAlpha = 0.2;
        let cSize = pt.ts;
        let hot = 0;

        if (pt.starA >= 0 && pt.starB < 0) {
          const isActive = pt.starA === arch.activeStar;
          cAlpha = isActive ? 1.15 : 0.55;
          cSize = pt.ts * (isActive ? 1.48 : 0.95);
          hot = isActive ? 0.55 + 0.2 * Math.sin(T * 3.0) : 0;
        } else if (pt.starA >= 0 && pt.starB >= 0) {
          const isLinked = pt.starA === arch.activeStar || pt.starB === arch.activeStar;
          const pulse = Math.max(0, 1 - Math.abs(pt.linkT - linkPulse) * 6.5);
          cAlpha = isLinked ? 0.85 + pulse * 0.35 : 0.14;
          cSize = pt.ts * (isLinked ? 1.15 + pulse * 0.35 : 0.8);
          hot = isLinked ? 0.22 + pulse * 0.5 : 0;
        }

        fx += (rtx - fx) * tpConst + pt.dx * disperseBump * 0.55;
        fy += (rty - fy) * tpConst + pt.dy * disperseBump * 0.45;
        fz += (rtz - fz) * tpConst + pt.dz * disperseBump * 0.55;

        const tr = pt.tc[0] + (1 - pt.tc[0]) * hot;
        const tg = pt.tc[1] + (1 - pt.tc[1]) * hot;
        const tb = pt.tc[2] + (1 - pt.tc[2]) * hot;
        fr += (tr - fr) * tpConst;
        fg += (tg - fg) * tpConst;
        fb += (tb - fb) * tpConst;
        fSize += (cSize - fSize) * tpConst;
        fAlpha += (cAlpha - fAlpha) * tpConst;
      }

      // Stage 3 -> 4: Constellation -> Dispersed Ambient Stardust (Research)
      const tpDisp = ease(clamp((pDisperse - pt.delay) / 0.7, 0, 1));
      if (tpDisp > 0.0005) {
        const driftX = pt.rx + Math.sin(T * 0.28 + pt.rph) * 0.35;
        const driftY = pt.ry + Math.cos(T * 0.24 + pt.rph * 1.3) * 0.28;
        const driftZ = pt.rz;
        const twinkle = pt.ra * (0.72 + 0.28 * Math.sin(T * 0.9 + pt.rph));
        const dSize = 0.0125;

        fx += (driftX - fx) * tpDisp;
        fy += (driftY - fy) * tpDisp;
        fz += (driftZ - fz) * tpDisp;
        fr += (pt.rc[0] - fr) * tpDisp;
        fg += (pt.rc[1] - fg) * tpDisp;
        fb += (pt.rc[2] - fb) * tpDisp;
        fSize += (dSize - fSize) * tpDisp;
        fAlpha += (twinkle - fAlpha) * tpDisp;
      }

      // Stage 4 -> 5: Education/IEEE -> Dense Golden Dust Convergence into Contact Volumetric ASCII
      const tpContact = ease(clamp((pContact - pt.delay * 0.6) / 0.72, 0, 1));
      if (tpContact > 0.0005) {
        const swirl = Math.sin(tpContact * Math.PI);
        const anchorX = narrow ? 0 : 2.15;
        const anchorY = 0.05;
        const orbTheta = pt.rph * 2.0 + T * 0.42 + swirl * 1.45;
        const orbRadius = 1.45 + pt.delay * 1.85 + (1 - tpContact) * 1.35;

        const targetX =
          anchorX + Math.cos(orbTheta) * orbRadius + pt.dx * swirl * 0.28;
        const targetY =
          anchorY + Math.sin(orbTheta * 0.82 + pt.rph) * orbRadius * 0.54 + swirl * 0.18;
        const targetZ = Math.sin(orbTheta) * orbRadius * 0.65;

        const tonePick = i % 10 < 7 ? GOLD : i % 10 < 9 ? WHITE : CYAN;
        const contactAlpha =
          (pt.ra * 0.88 + swirl * 0.42) * (0.75 + 0.25 * Math.sin(T * 1.1 + pt.rph));
        const contactSize = 0.0135 + swirl * 0.005;

        fx += (targetX - fx) * tpContact;
        fy += (targetY - fy) * tpContact;
        fz += (targetZ - fz) * tpContact;
        fr += (tonePick[0] - fr) * tpContact;
        fg += (tonePick[1] - fg) * tpContact;
        fb += (tonePick[2] - fb) * tpContact;
        fSize += (contactSize - fSize) * tpContact;
        fAlpha += (contactAlpha - fAlpha) * tpContact;
      }

      dPos[i * 3] = fx;
      dPos[i * 3 + 1] = fy;
      dPos[i * 3 + 2] = fz;
      dCol[i * 3] = fr;
      dCol[i * 3 + 1] = fg;
      dCol[i * 3 + 2] = fb;
      dSz[i] = fSize;
      dAl[i] = fAlpha;

      // Comet tails near core in Hero only
      const nn = near * (0.8 + 0.4 * pt.rn);
      const sm = clamp((nn - 0.3) / 0.5, 0, 1);
      const sm2 = sm * sm * (3 - 2 * sm);
      const tailVis = physFactor * (1 - tpWave);
      const tl = born > 0.9 ? 0.1 * sm2 * tailVis : 0;
      const ta = Math.min(0.55, heroAlpha * 0.75) * sm2 * tailVis;

      const perpX = -vz;
      const perpZ = vx;
      lpos[i * 6] = fx;
      lpos[i * 6 + 1] = fy;
      lpos[i * 6 + 2] = fz;
      lpos[i * 6 + 3] = fx - (vx + perpX * pt.wobSide) * tl;
      lpos[i * 6 + 4] = fy + pt.wobY * tl * (vr + vt);
      lpos[i * 6 + 5] = fz - (vz + perpZ * pt.wobSide) * tl;

      lcol[i * 6] = pt.c[0];
      lcol[i * 6 + 1] = pt.c[1];
      lcol[i * 6 + 2] = pt.c[2];
      lcol[i * 6 + 3] = pt.c[0];
      lcol[i * 6 + 4] = pt.c[1];
      lcol[i * 6 + 5] = pt.c[2];
      lal[i * 2] = ta;
      lal[i * 2 + 1] = 0;
    }

    dustLayer.geo.attributes.position.needsUpdate = true;
    const prevS = prevStateRef.current;
    const isTransitioning =
      Math.abs(prevS.pWave - pWave) > 0.0005 ||
      Math.abs(prevS.pConst - pConst) > 0.0005 ||
      Math.abs(prevS.pDisperse - pDisperse) > 0.0005 ||
      Math.abs(prevS.pContact - pContact) > 0.0005 ||
      (pWave > 0.001 && pWave < 0.999) ||
      (pConst > 0.001 && pConst < 0.999) ||
      (pContact > 0.001 && pContact < 0.999);
    prevS.pWave = pWave;
    prevS.pConst = pConst;
    prevS.pDisperse = pDisperse;
    prevS.pContact = pContact;
    if (isTransitioning || pWave <= 0.9) {
      dustLayer.geo.attributes.aColor.needsUpdate = true;
      if (dustLayer.geo.attributes.aSize) dustLayer.geo.attributes.aSize.needsUpdate = true;
      if (dustLayer.geo.attributes.aAlpha) dustLayer.geo.attributes.aAlpha.needsUpdate = true;
    }
    dustLayer.geo.attributes.aSize.needsUpdate = true;
    dustLayer.geo.attributes.aAlpha.needsUpdate = true;
    sceneData.lineGeo.attributes.position.needsUpdate = true;
    sceneData.lineGeo.attributes.aColor.needsUpdate = true;
    sceneData.lineGeo.attributes.aAlpha.needsUpdate = true;

    // 6. Ambient motes
    const { ambLayer, amb, AM } = sceneData;
    ambLayer.mat.uniforms.uIn.value = iDust;
    ambLayer.mat.uniforms.uThin.value = headlineThin;
    const aPos = ambLayer.pos;
    const aCol = ambLayer.col;
    const aSz = ambLayer.sz;
    const aAl = ambLayer.al;

    for (let i = 0; i < AM; i++) {
      const m = amb[i];
      if (dt > 0) {
        const rh = Math.hypot(m.x, m.z) + 1e-4;
        const pull = (0.05 / (1 + rh * 0.15)) * physFactor;
        m.x += (m.vx - (m.x / rh) * pull) * dt;
        m.y += m.vy * dt;
        m.z += (m.vz - (m.z / rh) * pull) * dt;
        if (m.x < -15 || m.x > 9 || m.y < -5 || m.y > 6 || m.z < -9 || m.z > 7 || rh < 0.8) {
          m.x = R(-15, 9);
          m.y = R(-5, 6);
          m.z = R(-9, 7);
        }
      }
      aPos[i * 3] = m.x;
      aPos[i * 3 + 1] = m.y;
      aPos[i * 3 + 2] = m.z;
      aCol[i * 3] = m.c[0];
      aCol[i * 3 + 1] = m.c[1];
      aCol[i * 3 + 2] = m.c[2];
      aSz[i] = m.s;
      aAl[i] = m.a * (0.7 + 0.3 * Math.sin(T * 0.8 + m.ph));
    }

    ambLayer.geo.attributes.position.needsUpdate = true;
    ambLayer.geo.attributes.aColor.needsUpdate = true;
    ambLayer.geo.attributes.aSize.needsUpdate = true;
    ambLayer.geo.attributes.aAlpha.needsUpdate = true;
  });

  return (
    <>
      <points geometry={sceneData.well.geo} material={sceneData.well.mat} frustumCulled={false} />
      <points geometry={sceneData.core.geo} material={sceneData.core.mat} frustumCulled={false} />
      <points geometry={sceneData.beam.geo} material={sceneData.beam.mat} frustumCulled={false} />

      {sceneData.rings.map(({ L }, idx) => (
        <group
          key={idx}
          position={[0, CY, 0]}
          ref={(el) => {
            ringGroupRefs.current[idx] = el;
          }}
        >
          <points
            geometry={L.geo}
            material={L.mat}
            frustumCulled={false}
            ref={(el) => {
              // @ts-expect-error r3f Points ref type mismatch
              ringPointsRefs.current[idx] = el;
            }}
          />
        </group>
      ))}

      <points
        geometry={sceneData.dustLayer.geo}
        material={sceneData.dustLayer.mat}
        frustumCulled={false}
      />
      <lineSegments
        geometry={sceneData.lineGeo}
        material={sceneData.lineMat}
        frustumCulled={false}
      />
      <points
        geometry={sceneData.ambLayer.geo}
        material={sceneData.ambLayer.mat}
        frustumCulled={false}
      />
    </>
  );
}

export default function GyroConstellationScene() {
  const isMobile = typeof window !== "undefined" && window.innerWidth < 760;
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] h-screen w-screen"
    >
      <Canvas
        dpr={isMobile ? [1, 1.25] : [1, 2]}
        frameloop={reduced ? "demand" : "always"}
        camera={{ fov: FOV, near: 0.1, far: 80, position: [0, 0.5, DIST] }}
        gl={{ alpha: true, antialias: false, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
        }}
      >
        <GyroStageInner isMobile={isMobile} reduced={reduced} />
      </Canvas>
    </div>
  );
}
