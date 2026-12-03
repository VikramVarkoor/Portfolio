"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uIntro;
  uniform float uMorphWave;
  uniform float uMorphSignal;
  uniform float uDisperse;
  uniform float uPixelRatio;

  attribute vec3 aScatter;
  attribute vec3 aWave;
  attribute vec3 aSignal;
  attribute vec3 aDisperse;
  attribute float aScale;
  attribute float aColorMix;
  attribute float aSignalColor;
  attribute float aRandom;
  attribute float aRandom2;
  attribute float aRole;   // 0 = Logic Die, 1 = Rising Bridge, 2 = Neural Lattice, 3 = Full-Screen Suction / Noise
  attribute float aSub;

  varying float vColorMix;
  varying float vAlpha;
  varying float vHot;

  void main() {
    vec3 pos;
    float hotBoost = 0.0;
    float extraAlpha = 1.0;

    float heroWeight = 1.0 - smoothstep(0.0, 0.75, uMorphWave);
    float signalWeight = uMorphSignal * (1.0 - uDisperse);

    if (aRole < 2.5) {
      // =======================================================================
      // STAGE 1 (HERO): CHIP-TO-NEURAL BRIDGE
      // =======================================================================
      vec3 heroPos = position;

      if (aRole < 0.5) {
        // Lower half: Crisp Gold Silicon Logic Blocks with subtle edge pulse
        float pulse = sin(uTime * 1.8 - length(heroPos.xz) * 2.4);
        hotBoost = smoothstep(0.55, 1.0, pulse) * 0.45 * heroWeight;
      } else if (aRole < 1.5) {
        // Middle transition: Dust continuously lifting off logic blocks -> neural lattice
        float lift = fract(aSub + uTime * (0.22 + aRandom * 0.14));
        heroPos.y = mix(-0.48, 0.48, lift);
        heroPos.x += sin(lift * 3.14159 + aRandom * 6.2831) * 0.08 * lift;
        heroPos.z += cos(lift * 3.14159 + aRandom2 * 6.2831) * 0.08 * lift;
        hotBoost = sin(lift * 3.14159) * 0.65 * heroWeight;
      } else {
        // Upper half: Glowing Cyan Neural Lattice gently breathing
        float wave = sin(uTime * 1.5 + aRandom * 6.2831);
        heroPos.y += wave * 0.035;
        heroPos.x += cos(uTime * 1.1 + aRandom2 * 6.2831) * 0.02;
        hotBoost = (aSub > 0.5 ? 0.55 : 0.18) * heroWeight;
      }

      // Intro: swirl magnetically from full-screen edges into the bridge
      float localIntro = smoothstep(0.0, 1.0, clamp((uIntro - aRandom * 0.3) / 0.7, 0.0, 1.0));
      vec3 assembled = mix(aScatter, heroPos, localIntro);
      float swirl = (1.0 - localIntro) * (2.6 + aRandom * 1.8);
      float cs = cos(swirl);
      float ss = sin(swirl);
      assembled.xz = mat2(cs, -ss, ss, cs) * assembled.xz;

      // Stage 2 (Selected Work): 3D Topographical Signal Wave
      vec3 wavePos = aWave;
      wavePos.y += sin(wavePos.x * 0.85 + uTime * 1.15) * 0.42
                 + cos(wavePos.z * 0.95 - uTime * 0.9) * 0.34;
      pos = mix(assembled, wavePos, uMorphWave);

      // Stage 3 (More Builds): Noise to Signal + Widening Forecast Band
      vec3 sigPos = aSignal;
      // Subtle living pulse traveling left-to-right along the time-series curve
      float scanX = mod(uTime * 2.4, 11.5) - 5.5;
      float onPulse = smoothstep(0.85, 0.0, abs(sigPos.x - scanX));
      sigPos.y += sin(sigPos.x * 1.2 - uTime * 1.4) * 0.025;
      hotBoost = mix(hotBoost, onPulse * 0.75 + (aSignalColor > 0.5 ? 0.25 : 0.1), signalWeight);

      pos = mix(pos, sigPos, uMorphSignal);

      // Stage 4 (Research & Contact): Calm ambient stardust
      vec3 driftPos = aDisperse + vec3(
        sin(uTime * 0.28 + aRandom * 10.0) * 0.32,
        cos(uTime * 0.24 + aRandom2 * 10.0) * 0.26,
        0.0
      );
      pos = mix(pos, driftPos, uDisperse);

      extraAlpha = smoothstep(0.0, 0.2, localIntro + 0.05);
    } else {
      // =======================================================================
      // FULL-SCREEN SUCTION DUST (Hero) -> NOISE SETTLING INTO SIGNAL (More Builds)
      // =======================================================================
      float speed = 0.06 + aRandom * 0.075;
      float t = fract(uTime * speed + aRandom2);
      float grav = pow(t, 1.8);

      // Hero mode: spirals infinitely from full 16:9 edges into the Chip-to-Neural core
      float outerR = 1.05 + (1.0 - grav) * (3.8 + aRandom * 7.8);
      float spiralAng = aRandom2 * 6.28318 + grav * (2.4 + aRandom * 2.0) + uTime * 0.12;
      float xSpread = mix(1.0, 1.75, 1.0 - grav);
      vec3 heroSuction = vec3(
        cos(spiralAng) * outerR * xSpread,
        (aSub - 0.5) * 6.4 * (1.0 - grav * 0.82) + sin(spiralAng * 1.4) * 0.3 * (1.0 - grav),
        sin(spiralAng) * outerR * 0.72
      );

      // Noise-to-Signal mode: scattered noise continuously pulled vertically onto the curve
      float settleT = fract(uTime * (0.12 + aRandom * 0.1) + aRandom2);
      float pull = pow(settleT, 1.5);
      vec3 noiseStart = vec3(
        aSignal.x,
        aSignal.y + (aSub - 0.5) * 4.8 * (1.0 - pull),
        (aRandom - 0.5) * 1.6 * (1.0 - pull)
      );

      vec3 calmField = aDisperse + vec3(
        sin(uTime * 0.3 + aRandom * 12.0) * 0.35,
        cos(uTime * 0.25 + aRandom2 * 12.0) * 0.3,
        0.0
      );

      pos = mix(heroSuction, calmField, uMorphWave);
      pos = mix(pos, noiseStart, uMorphSignal);
      pos = mix(pos, calmField, uDisperse);

      float heroFade = smoothstep(0.0, 0.14, t) * smoothstep(1.0, 0.85, t) * (0.35 + grav * 0.9);
      float sigFade = smoothstep(0.0, 0.15, settleT) * smoothstep(1.0, 0.85, settleT) * (0.28 + pull * 0.75);
      extraAlpha = mix(heroFade, 0.35, uMorphWave);
      extraAlpha = mix(extraAlpha, sigFade, uMorphSignal);
      extraAlpha = mix(extraAlpha, 0.32, uDisperse);
      hotBoost = mix(grav * 0.75, pull * 0.65, uMorphSignal) * (1.0 - uDisperse);
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float distFactor = 12.5 / max(1.6, -mvPosition.z);
    float sizeMult = 1.0 + hotBoost * 0.45;
    gl_PointSize = clamp(aScale * sizeMult * distFactor * uPixelRatio, 1.4, 9.5);

    float depthFade = smoothstep(-14.0, -2.5, mvPosition.z);

    // Blend color cleanly from Hero/Wave palette to Noise-to-Signal palette
    float baseCol = aColorMix;
    if (aRole > 0.5 && aRole < 1.5) {
      baseCol = clamp((pos.y + 0.48) / 0.96, 0.0, 1.0);
    }
    vColorMix = mix(baseCol, aSignalColor, uMorphSignal);

    float sectionAlpha = mix(1.0, 0.62, uMorphWave);
    sectionAlpha = mix(sectionAlpha, 0.95, uMorphSignal);
    sectionAlpha = mix(sectionAlpha, 0.38, uDisperse);

    vHot = hotBoost;
    vAlpha = sectionAlpha * depthFade * extraAlpha;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying float vColorMix;
  varying float vAlpha;
  varying float vHot;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;

    float core = smoothstep(0.42, 0.04, dist);
    float halo = pow(1.0 - dist * 2.0, 2.2) * 0.65;

    // Rich, vibrant Silicon Gold + Electric Cyan that bloom cleanly
    vec3 gold = vec3(1.0, 0.78, 0.36);
    vec3 cyan = vec3(0.18, 0.80, 1.0);
    vec3 hotWhite = vec3(1.0, 0.99, 0.95);

    vec3 col = mix(gold, cyan, vColorMix);
    col = mix(col, hotWhite, clamp(vHot * 0.5 + pow(core, 2.2) * 0.35, 0.0, 0.92));

    gl_FragColor = vec4(col * 1.15, (core * 0.82 + halo) * vAlpha);
  }
`;

function evalTimeSeriesY(x: number) {
  return (
    Math.sin(x * 0.85) * 0.52 +
    Math.sin(x * 1.95 + 0.7) * 0.24 +
    Math.cos(x * 0.42 - 0.3) * 0.22 -
    0.1
  );
}

export default function PersistentParticleStage() {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isDesktop = window.matchMedia("(min-width: 768px) and (pointer: fine)").matches;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const COUNT = isDesktop ? 22000 : 8500;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      44,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.set(0, 1.25, 6.7);
    camera.lookAt(0, 0.05, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 1);
    container.appendChild(renderer.domElement);

    // Real UnrealBloomPass for luminous, non-dull particle glow
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.82, // strength
      0.42, // radius
      0.18  // threshold
    );
    composer.addPass(bloomPass);

    const positions = new Float32Array(COUNT * 3);
    const aScatter = new Float32Array(COUNT * 3);
    const aWave = new Float32Array(COUNT * 3);
    const aSignal = new Float32Array(COUNT * 3);
    const aDisperse = new Float32Array(COUNT * 3);
    const aScale = new Float32Array(COUNT);
    const aColorMix = new Float32Array(COUNT);
    const aSignalColor = new Float32Array(COUNT);
    const aRandom = new Float32Array(COUNT);
    const aRandom2 = new Float32Array(COUNT);
    const aRole = new Float32Array(COUNT);
    const aSub = new Float32Array(COUNT);

    // Budgets: 78% Main Structure (~17.1k) + 22% Full-Screen Suction / Noise (~4.8k)
    const structCount = Math.floor(COUNT * 0.78);
    const dieEnd = Math.floor(structCount * 0.44);    // Lower half: 4x4 logic blocks
    const bridgeEnd = Math.floor(structCount * 0.56); // Rising vertical bridge streams
    // Remainder up to structCount: Upper half 3D Neural Lattice

    // Pre-generate 30 neural hub nodes in an organic domed brain/lattice silhouette
    const neuralNodes: THREE.Vector3[] = [];
    for (let n = 0; n < 30; n++) {
      const layer = n < 10 ? 0 : n < 22 ? 1 : 2;
      const layerY = layer === 0 ? 0.52 : layer === 1 ? 0.98 : 1.38;
      const rad =
        layer === 0
          ? 0.55 + Math.random() * 0.65
          : layer === 1
          ? 0.45 + Math.random() * 0.85
          : Math.random() * 0.65;
      const ang = (n / 10) * Math.PI * 2 + Math.random() * 0.45;
      neuralNodes.push(
        new THREE.Vector3(
          Math.cos(ang) * rad,
          layerY + (Math.random() - 0.5) * 0.18,
          Math.sin(ang) * rad
        )
      );
    }

    // Build synaptic edges connecting nearby neural nodes
    const neuralEdges: [THREE.Vector3, THREE.Vector3][] = [];
    for (let a = 0; a < neuralNodes.length; a++) {
      for (let b = a + 1; b < neuralNodes.length; b++) {
        if (neuralNodes[a].distanceTo(neuralNodes[b]) < 0.98) {
          neuralEdges.push([neuralNodes[a], neuralNodes[b]]);
        }
      }
    }

    const waveCols = Math.ceil(Math.sqrt(structCount * 1.55));
    const waveRows = Math.ceil(structCount / waveCols);
    const CUTOFF_X = 1.1; // Forecast horizon cutoff in Noise-to-Signal stage

    for (let i = 0; i < COUNT; i++) {
      const i3 = i * 3;
      aRandom[i] = Math.random();
      aRandom2[i] = Math.random();

      if (i < structCount) {
        const isLooseAura = Math.random() < 0.05;
        const jitter = isLooseAura ? 0.12 + Math.random() * 0.2 : 0.012;
        let tx = 0, ty = 0, tz = 0;

        // ---------------------------------------------------------------------
        // STAGE 1 (HERO): CHIP-TO-NEURAL BRIDGE
        // ---------------------------------------------------------------------
        if (i < dieEnd) {
          // Lower half: Crisp 4x4 grid of 3D Silicon Logic Blocks on a clean die base
          aRole[i] = 0.0;
          aSub[i] = 0.0;

          if (Math.random() < 0.18) {
            // Sharp outer silicon wafer frame at y = -1.08
            const W = 1.24;
            const side = Math.floor(Math.random() * 4);
            const u = Math.random() * 2 - 1;
            ty = -1.08;
            if (side === 0) { tx = u * W; tz = W; }
            else if (side === 1) { tx = u * W; tz = -W; }
            else if (side === 2) { tx = W; tz = u * W; }
            else { tx = -W; tz = u * W; }
            aColorMix[i] = 0.06;
            aScale[i] = 1.2;
          } else {
            // One of 16 raised 3D logic blocks in a clean 4x4 matrix
            const bIdx = i % 16;
            const bx = (bIdx % 4) - 1.5; // -1.5, -0.5, 0.5, 1.5
            const bz = Math.floor(bIdx / 4) - 1.5;
            const cx = bx * 0.56;
            const cz = bz * 0.56;
            const halfB = 0.21;
            // Inner 4 core blocks sit slightly taller
            const isCore = Math.abs(bx) < 1.0 && Math.abs(bz) < 1.0;
            const blockH = isCore ? 0.48 : 0.34;
            const baseY = -1.08;

            const facePick = Math.random();
            if (facePick < 0.55) {
              // Top face of logic block
              tx = cx + (Math.random() * 2 - 1) * halfB;
              tz = cz + (Math.random() * 2 - 1) * halfB;
              ty = baseY + blockH;
            } else {
              // Crisp vertical walls & edges of logic block
              const wall = Math.floor(Math.random() * 4);
              const u = Math.random() * 2 - 1;
              const v = Math.random();
              ty = baseY + v * blockH;
              if (wall === 0) { tx = cx + u * halfB; tz = cz + halfB; }
              else if (wall === 1) { tx = cx + u * halfB; tz = cz - halfB; }
              else if (wall === 2) { tx = cx + halfB; tz = cz + u * halfB; }
              else { tx = cx - halfB; tz = cz + u * halfB; }
            }

            aColorMix[i] = isCore && Math.random() < 0.25 ? 0.45 : 0.05;
            aScale[i] = isLooseAura ? 0.75 : 0.95 + Math.random() * 0.55;
          }
        } else if (i < bridgeEnd) {
          // Middle transition: Vertical rising dust streams emerging from the 16 logic blocks
          aRole[i] = 1.0;
          aSub[i] = Math.random();
          const bIdx = i % 16;
          const bx = (bIdx % 4) - 1.5;
          const bz = Math.floor(bIdx / 4) - 1.5;
          tx = bx * 0.54 + (Math.random() - 0.5) * 0.14;
          tz = bz * 0.54 + (Math.random() - 0.5) * 0.14;
          ty = 0; // animated smoothly in vertex shader
          aColorMix[i] = 0.5;
          aScale[i] = 0.9 + Math.random() * 0.55;
        } else {
          // Upper half: Glowing Cyan 3D Neural Lattice (clustered nodes + synaptic pathways)
          aRole[i] = 2.0;
          if (Math.random() < 0.42 || neuralEdges.length === 0) {
            // Dense glowing neural node cluster
            aSub[i] = 1.0;
            const node = neuralNodes[i % neuralNodes.length];
            const phi = Math.acos(2 * Math.random() - 1);
            const theta = Math.random() * Math.PI * 2;
            const r = Math.pow(Math.random(), 0.7) * 0.13;
            tx = node.x + r * Math.sin(phi) * Math.cos(theta);
            ty = node.y + r * Math.sin(phi) * Math.sin(theta);
            tz = node.z + r * Math.cos(phi);
            aColorMix[i] = Math.random() < 0.15 ? 0.25 : 0.94;
            aScale[i] = 1.05 + Math.random() * 0.6;
          } else {
            // Crisp glowing synaptic filament connecting two nodes
            aSub[i] = 0.0;
            const [a, b] = neuralEdges[i % neuralEdges.length];
            const t = Math.random();
            tx = a.x + (b.x - a.x) * t + (Math.random() - 0.5) * 0.035;
            ty = a.y + (b.y - a.y) * t + (Math.random() - 0.5) * 0.035;
            tz = a.z + (b.z - a.z) * t + (Math.random() - 0.5) * 0.035;
            aColorMix[i] = 0.85;
            aScale[i] = isLooseAura ? 0.75 : 0.88 + Math.random() * 0.45;
          }
        }

        positions[i3] = tx + (Math.random() - 0.5) * jitter;
        positions[i3 + 1] = ty + (Math.random() - 0.5) * jitter;
        positions[i3 + 2] = tz + (Math.random() - 0.5) * jitter;

        // ---------------------------------------------------------------------
        // STAGE 2 (SELECTED WORK): 3D TOPOGRAPHICAL SIGNAL WAVE
        // ---------------------------------------------------------------------
        const col = i % waveCols;
        const row = Math.floor(i / waveCols);
        aWave[i3] = (col / waveCols - 0.5) * 12.2;
        aWave[i3 + 1] = -0.55;
        aWave[i3 + 2] = (row / waveRows - 0.5) * 7.2 - 1.2;

        // ---------------------------------------------------------------------
        // STAGE 3 (MORE BUILDS): NOISE TO SIGNAL + WIDENING FORECAST BAND
        // ---------------------------------------------------------------------
        const sigPick = Math.random();
        if (sigPick < 0.54) {
          // Razor-sharp main time-series line across full screen (-4.9 -> +4.9)
          const sx = -4.9 + Math.random() * 9.8;
          const sy = evalTimeSeriesY(sx);
          const thickness = (Math.random() - 0.5) * 0.055;
          aSignal[i3] = sx;
          aSignal[i3 + 1] = sy + thickness;
          aSignal[i3 + 2] = (Math.random() - 0.5) * 0.06;
          // Cyan for historical signal, Gold for forecast continuation
          aSignalColor[i] = sx < CUTOFF_X ? 0.92 : 0.08;
        } else if (sigPick < 0.84) {
          // Widening Forecast Confidence Band fanning off the right end (x > 1.1)
          const u = Math.random(); // 0 at cutoff -> 1 at far right
          const sx = CUTOFF_X + u * 3.85;
          const centerY = evalTimeSeriesY(sx);
          const spread = 0.06 + Math.pow(u, 1.15) * 1.25;
          // Concentrate dust along the upper & lower confidence envelopes + soft fill inside
          const onBoundary = Math.random() < 0.58;
          const sign = Math.random() < 0.5 ? 1 : -1;
          const offsetY = onBoundary
            ? sign * spread + (Math.random() - 0.5) * 0.05
            : (Math.random() * 2 - 1) * spread;
          aSignal[i3] = sx;
          aSignal[i3 + 1] = centerY + offsetY;
          aSignal[i3 + 2] = (Math.random() - 0.5) * 0.14;
          aSignalColor[i] = onBoundary ? 0.12 : 0.65;
        } else if (sigPick < 0.90) {
          // Subtle vertical forecast cutoff line at x = 1.1
          aSignal[i3] = CUTOFF_X + (Math.random() - 0.5) * 0.025;
          aSignal[i3 + 1] = (Math.random() - 0.5) * 3.0;
          aSignal[i3 + 2] = 0;
          aSignalColor[i] = 0.08;
        } else {
          // Faint residual raw noise hovering around the historical left half
          const sx = -5.1 + Math.random() * 6.2;
          const sy = evalTimeSeriesY(sx) + (Math.random() - 0.5) * 2.6;
          aSignal[i3] = sx;
          aSignal[i3 + 1] = sy;
          aSignal[i3 + 2] = (Math.random() - 0.5) * 0.8;
          aSignalColor[i] = 0.78;
        }

        // Intro Scatter (wide full-screen starting positions)
        const sr = 4.6 + Math.random() * 6.5;
        const st = Math.random() * Math.PI * 2;
        const sp = Math.acos(2 * Math.random() - 1);
        aScatter[i3] = sr * Math.sin(sp) * Math.cos(st) * 1.45;
        aScatter[i3 + 1] = sr * Math.sin(sp) * Math.sin(st);
        aScatter[i3 + 2] = sr * Math.cos(sp) * 0.6;

        // Stage 4 (Research & Contact): Calm Dispersed Stardust
        aDisperse[i3] = (Math.random() - 0.5) * 16.5;
        aDisperse[i3 + 1] = (Math.random() - 0.5) * 10.5;
        aDisperse[i3 + 2] = (Math.random() - 0.5) * 6.0 - 1.5;
      } else {
        // ---------------------------------------------------------------------
        // FULL-SCREEN INFINITE SUCTION DUST (Hero) / NOISE SETTLING (More Builds)
        // ---------------------------------------------------------------------
        aRole[i] = 3.0;
        aSub[i] = Math.random();
        aColorMix[i] = Math.random() < 0.5 ? 0.92 : 0.08;
        aSignalColor[i] = 0.85;
        aScale[i] = 0.8 + Math.random() * 0.85;

        // Target point on the historical time-series line where noise settles
        const sx = -5.0 + Math.random() * 6.1;
        aSignal[i3] = sx;
        aSignal[i3 + 1] = evalTimeSeriesY(sx);
        aSignal[i3 + 2] = 0;

        aDisperse[i3] = (Math.random() - 0.5) * 16.5;
        aDisperse[i3 + 1] = (Math.random() - 0.5) * 10.5;
        aDisperse[i3 + 2] = (Math.random() - 0.5) * 6.0 - 1.2;
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("aScatter", new THREE.BufferAttribute(aScatter, 3));
    geometry.setAttribute("aWave", new THREE.BufferAttribute(aWave, 3));
    geometry.setAttribute("aSignal", new THREE.BufferAttribute(aSignal, 3));
    geometry.setAttribute("aDisperse", new THREE.BufferAttribute(aDisperse, 3));
    geometry.setAttribute("aScale", new THREE.BufferAttribute(aScale, 1));
    geometry.setAttribute("aColorMix", new THREE.BufferAttribute(aColorMix, 1));
    geometry.setAttribute("aSignalColor", new THREE.BufferAttribute(aSignalColor, 1));
    geometry.setAttribute("aRandom", new THREE.BufferAttribute(aRandom, 1));
    geometry.setAttribute("aRandom2", new THREE.BufferAttribute(aRandom2, 1));
    geometry.setAttribute("aRole", new THREE.BufferAttribute(aRole, 1));
    geometry.setAttribute("aSub", new THREE.BufferAttribute(aSub, 1));

    const uniforms = {
      uTime: { value: 0 },
      uIntro: { value: reducedMotion ? 1.0 : 0.0 },
      uMorphWave: { value: 0.0 },
      uMorphSignal: { value: 0.0 },
      uDisperse: { value: 0.0 },
      uPixelRatio: { value: dpr },
    };

    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const pointsMesh = new THREE.Points(geometry, material);
    pointsMesh.position.x = isDesktop ? 1.95 : 0;
    scene.add(pointsMesh);

    if (!reducedMotion) {
      gsap.to(uniforms.uIntro, {
        value: 1.0,
        duration: 2.2,
        ease: "power3.out",
      });
    }

    const triggers: ScrollTrigger[] = [];

    // Hero -> Selected Work: Chip-to-Neural Bridge morphs into 3D Signal Wave
    triggers.push(
      ScrollTrigger.create({
        trigger: "#work",
        start: "top 95%",
        end: "top 25%",
        scrub: 1.1,
        onUpdate: (self) => {
          uniforms.uMorphWave.value = self.progress;
          if (isDesktop) {
            pointsMesh.position.x = 1.95 * (1 - self.progress);
          }
        },
      })
    );

    // Selected Work -> More Builds: Wave morphs into Noise-to-Signal + Forecast Band
    triggers.push(
      ScrollTrigger.create({
        trigger: "#archive",
        start: "top 90%",
        end: "top 30%",
        scrub: 1.1,
        onUpdate: (self) => {
          uniforms.uMorphSignal.value = self.progress;
        },
      })
    );

    // More Builds -> Research: Disperses into calm ambient stardust
    triggers.push(
      ScrollTrigger.create({
        trigger: "#research",
        start: "top 85%",
        end: "top 25%",
        scrub: 1.1,
        onUpdate: (self) => {
          uniforms.uDisperse.value = self.progress;
        },
      })
    );

    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMouseMove = (e: MouseEvent) => {
      if (!isDesktop) return;
      mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMouseMove, { passive: true });

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
      bloomPass.resolution.set(w, h);
    };
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      if (!reducedMotion) {
        uniforms.uTime.value = elapsed;
      }

      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;

      const waveAmt = uniforms.uMorphWave.value;
      const sigAmt = uniforms.uMorphSignal.value;

      // Rotate smoothly in Hero, slow in Wave, and lock front-facing in Noise-to-Signal so the forecast band stays crisp
      const heroRotY = 0.58 + elapsed * 0.14 + mouse.x * 0.28;
      const waveRotY = 0.15 + mouse.x * 0.18;
      const sigRotY = mouse.x * 0.09;

      let targetRotY = THREE.MathUtils.lerp(heroRotY, waveRotY, waveAmt);
      targetRotY = THREE.MathUtils.lerp(targetRotY, sigRotY, sigAmt);

      let targetRotX = THREE.MathUtils.lerp(0.18, 0.34, waveAmt);
      targetRotX = THREE.MathUtils.lerp(targetRotX, 0.04, sigAmt) + mouse.y * 0.12;

      pointsMesh.rotation.y = targetRotY;
      pointsMesh.rotation.x = targetRotX;

      composer.render();
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      triggers.forEach((t) => t.kill());
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("resize", onResize);
      geometry.dispose();
      material.dispose();
      composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] h-screen w-screen mix-blend-screen"
    />
  );
}
