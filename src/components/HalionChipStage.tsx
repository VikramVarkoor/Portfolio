"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function HalionChipStage() {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const [explodePct, setExplodePct] = useState(0)
;

  useEffect(() => {
    const container = canvasWrapRef.current;
    const wrapper = wrapperRef.current;
    if (!container || !wrapper) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      36,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.set(0, 1.35, 8.8);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    // High-contrast dark studio lights (no washed-out white plastic)
    scene.add(new THREE.AmbientLight(0x64748b, 0.65));

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
    keyLight.position.set(4, 7, 5);
    scene.add(keyLight);

    const goldRim = new THREE.PointLight(0xe5b869, 10, 16);
    goldRim.position.set(-4.5, -1.5, 3.5);
    scene.add(goldRim);

    const cyanRim = new THREE.PointLight(0x38bdf8, 10, 16);
    cyanRim.position.set(4.5, 3.5, 3.5);
    scene.add(cyanRim);

    const assembly = new THREE.Group();
    assembly.rotation.set(0.24, -0.52, 0);
    scene.add(assembly);

    // =========================================================================
    // STAGE 1 (TOP): 3D BRAIN MRI AXIAL SLICES + 2x2x2 HIPPOCAMPAL ROI BLOCKS
    // =========================================================================
    const mriGroup = new THREE.Group();
    assembly.add(mriGroup);

    // Stacked elliptical brain MRI axial contour rings
    const sliceHeights = [-0.42, -0.25, -0.08, 0.09, 0.26, 0.42];
    sliceHeights.forEach((sy, idx) => {
      const scaleFactor = 1 - Math.abs(sy) * 0.95;
      const pts: THREE.Vector3[] = [];
      const segs = 48;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        // Organic dual-hemisphere brain contour
        const pinch = 1 - 0.14 * Math.pow(Math.cos(a), 6);
        const rx = 1.25 * scaleFactor * pinch;
        const rz = 1.55 * scaleFactor;
        pts.push(new THREE.Vector3(Math.sin(a) * rx, sy, Math.cos(a) * rz));
      }
      const ringGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const ringMat = new THREE.LineBasicMaterial({
        color: idx === 2 || idx === 3 ? 0x38bdf8 : 0x64748b,
        transparent: true,
        opacity: idx === 2 || idx === 3 ? 0.85 : 0.35,
      });
      mriGroup.add(new THREE.Line(ringGeo, ringMat));
    });

    // 2x2x2 (8-block) Hippocampal ROI decomposition inside the MRI volume
    const roiGroup = new THREE.Group();
    const blockGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    const blockFillMat = new THREE.MeshStandardMaterial({
      color: 0xe5b869,
      emissive: 0xe5b869,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.32,
    });
    const blockEdgeMat = new THREE.LineBasicMaterial({
      color: 0xffe099,
      transparent: true,
      opacity: 0.95,
    });

    const roiBlocks: { group: THREE.Group; base: THREE.Vector3 }[] = [];
    for (let bx = 0; bx < 2; bx++) {
      for (let by = 0; by < 2; by++) {
        for (let bz = 0; bz < 2; bz++) {
          const g = new THREE.Group();
          const base = new THREE.Vector3(
            (bx - 0.5) * 0.3,
            (by - 0.5) * 0.3,
            (bz - 0.5) * 0.3
          );
          g.position.copy(base);
          g.add(new THREE.Mesh(blockGeo, blockFillMat));
          g.add(new THREE.LineSegments(new THREE.EdgesGeometry(blockGeo), blockEdgeMat));
          roiGroup.add(g);
          roiBlocks.push({ group: g, base });
        }
      }
    }
    mriGroup.add(roiGroup);

    // Scanning MRI laser plane sweeping through the volume
    const scanPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 3.1),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.12,
        side: THREE.DoubleSide,
      })
    );
    scanPlane.rotation.x = Math.PI / 2;
    mriGroup.add(scanPlane);

    // =========================================================================
    // STAGE 2 (MIDDLE): AXI4-STREAM DMA ZERO-COPY DATA BUS
    // =========================================================================
    const dmaGroup = new THREE.Group();
    assembly.add(dmaGroup);

    const dmaStreams: { packet: THREE.Mesh; x: number; z: number; t: number; speed: number }[] = [];
    const dmaLineMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.35,
    });

    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const x = Math.cos(ang) * 0.58;
      const z = Math.sin(ang) * 0.58;
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(x, 0.65, z),
        new THREE.Vector3(x, -0.65, z),
      ]);
      dmaGroup.add(new THREE.Line(geo, dmaLineMat));

      const packet = new THREE.Mesh(
        new THREE.SphereGeometry(0.036, 8, 8),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x38bdf8 : 0xe5b869 })
      );
      dmaGroup.add(packet);
      dmaStreams.push({ packet, x, z, t: Math.random(), speed: 0.65 + Math.random() * 0.35 });
    }

    // =========================================================================
    // STAGE 3 (BOTTOM): ZYNQ-7020 FPGA PACKAGE + PL 3D GLCM SILICON CORE
    // =========================================================================
    const fpgaGroup = new THREE.Group();
    assembly.add(fpgaGroup);

    // Dark anodized PYNQ-Z2 / Zynq substrate board
    const boardMat = new THREE.MeshStandardMaterial({
      color: 0x0b0e14,
      metalness: 0.6,
      roughness: 0.45,
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 3.2), boardMat);
    fpgaGroup.add(board);

    const boardEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(3.22, 0.15, 3.22)),
      new THREE.LineBasicMaterial({ color: 0xe5b869, transparent: true, opacity: 0.45 })
    );
    fpgaGroup.add(boardEdges);

    // Zynq-7020 dark ceramic package
    const pkgMat = new THREE.MeshStandardMaterial({
      color: 0x141923,
      metalness: 0.82,
      roughness: 0.25,
    });
    const pkg = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.18, 1.75), pkgMat);
    pkg.position.y = 0.16;
    fpgaGroup.add(pkg);

    const pkgEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.77, 0.19, 1.77)),
      new THREE.LineBasicMaterial({ color: 0xe5b869, transparent: true, opacity: 0.9 })
    );
    pkgEdges.position.y = 0.16;
    fpgaGroup.add(pkgEdges);

    // Split Zynq die top: Gold PL Fabric (3D GLCM) + Cyan ARM PS Core
    const plCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.04, 1.25),
      new THREE.MeshStandardMaterial({
        color: 0xe5b869,
        emissive: 0xe5b869,
        emissiveIntensity: 0.35,
        metalness: 0.85,
        roughness: 0.2,
      })
    );
    plCore.position.set(-0.38, 0.27, 0);
    fpgaGroup.add(plCore);

    const psCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.04, 1.25),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.3,
        metalness: 0.85,
        roughness: 0.2,
      })
    );
    psCore.position.set(0.38, 0.27, 0);
    fpgaGroup.add(psCore);

    // Gold PCB pins around the Zynq package
    const pinMat = new THREE.LineBasicMaterial({
      color: 0xe5b869,
      transparent: true,
      opacity: 0.45,
    });
    for (let side = 0; side < 4; side++) {
      for (let i = 0; i < 8; i++) {
        const off = ((i / 7) * 2 - 1) * 0.72;
        const pts: THREE.Vector3[] = [];
        if (side === 0) {
          pts.push(new THREE.Vector3(off, 0.09, 0.88), new THREE.Vector3(off, 0.09, 1.55));
        } else if (side === 1) {
          pts.push(new THREE.Vector3(off, 0.09, -0.88), new THREE.Vector3(off, 0.09, -1.55));
        } else if (side === 2) {
          pts.push(new THREE.Vector3(0.88, 0.09, off), new THREE.Vector3(1.55, 0.09, off));
        } else {
          pts.push(new THREE.Vector3(-0.88, 0.09, off), new THREE.Vector3(-1.55, 0.09, off));
        }
        fpgaGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), pinMat));
      }
    }

    // Scroll-driven vertical architecture dissection
    const state = { progress: 0 };
    const st = ScrollTrigger.create({
      trigger: wrapper,
      start: "top 75%",
      end: "bottom 35%",
      scrub: 4.2,
      onUpdate: (self) => {
        gsap.to(state, { progress: self.progress, duration: 2.8, ease: "power1.out", overwrite: "auto" });
        setExplodePct(Math.round(self.progress * 100));
      },
    });

    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouse.tx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      mouse.ty = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    container.addEventListener("mousemove", onMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const p = state.progress;

      mouse.x += (mouse.tx - mouse.x) * 0.06;
      mouse.y += (mouse.ty - mouse.y) * 0.06;

      // Separate MRI volume (top) from Zynq-7020 FPGA (bottom) cleanly on scroll
      mriGroup.position.y = 0.65 + p * 0.95;
      fpgaGroup.position.y = -0.65 - p * 0.9;

      // Expand the 2x2x2 Hippocampal ROI blocks slightly as user scrolls
      roiBlocks.forEach(({ group, base }) => {
        const spread = 1 + p * 0.65;
        group.position.set(base.x * spread, base.y * spread, base.z * spread);
      });

      // Sweep MRI scan plane up and down
      scanPlane.position.y = Math.sin(t * 1.6) * 0.42;

      // Scale DMA bus to bridge the gap between MRI and FPGA
      dmaGroup.scale.y = 0.55 + p * 1.35;
      for (const s of dmaStreams) {
        s.t = (s.t + dt * s.speed) % 1;
        s.packet.position.set(s.x, 0.65 - s.t * 1.3, s.z);
      }

      // Smooth orbital inspection
      assembly.rotation.y = -0.52 + t * 0.14 + mouse.x * 0.35;
      assembly.rotation.x = 0.24 + mouse.y * 0.18;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      st.kill();
      container.removeEventListener("mousemove", onMove);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const showCallouts = explodePct > 15;

  return (
    <div
      ref={wrapperRef}
      className="obsidian-card relative my-12 overflow-hidden rounded-3xl border border-white/15 bg-[#050609]"
    >
      <div className="relative z-20 flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
        <span className="font-mono-tech text-xs tracking-[0.16em] text-[#E5B869]">
          SYNAPSE.PL // MRI-TO-FPGA 3D ARCHITECTURE
        </span>
        <span className="font-mono-tech text-xs text-[#8A909E]">
          DISSECTION: {explodePct}%
        </span>
      </div>

      {/* 3-Column Layout on Desktop so Callouts NEVER Collide with the 3D Hardware */}
      <div className="grid grid-cols-1 items-center lg:grid-cols-12">
        {/* Left Telemetry Column */}
        <div className="order-2 flex flex-col gap-6 p-6 lg:order-1 lg:col-span-3 lg:pl-8">
          <div
            className={`rounded-xl border border-white/10 bg-[#0A0C12]/90 p-4 transition-all duration-[1000ms] ${
              showCallouts ? "translate-y-0 opacity-100" : "translate-y-3 opacity-35"
            }`}
          >
            <div className="font-mono-tech text-[10px] tracking-[0.14em] text-[#38BDF8]">
              01 // HIPPOCAMPAL ROI
            </div>
            <div className="font-display mt-1 text-xl font-bold text-[#F4F5F7]">
              2x2x2 Blocks
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#8A909E]">
              252 Haralick texture features across 13 directions &amp; 3 distances.
            </p>
          </div>

          <div
            className={`rounded-xl border border-white/10 bg-[#0A0C12]/90 p-4 transition-all duration-[1000ms] delay-75 ${
              showCallouts ? "translate-y-0 opacity-100" : "translate-y-3 opacity-35"
            }`}
          >
            <div className="font-mono-tech text-[10px] tracking-[0.14em] text-[#E5B869]">
              02 // ZYNQ-7020 PL FABRIC
            </div>
            <div className="font-display mt-1 text-xl font-bold text-[#E5B869]">
              1.32s @ 100 MHz
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#8A909E]">
              Vitis HLS 3D GLCM core using 13% LUT and 22% DSP headroom.
            </p>
          </div>
        </div>

        {/* Center 3D WebGL Stage */}
        <div className="relative order-1 h-[400px] w-full sm:h-[480px] lg:order-2 lg:col-span-6">
          <div ref={canvasWrapRef} className="h-full w-full" />
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-white/10 bg-[#060709]/85 px-3.5 py-1 font-mono-tech text-[10px] tracking-widest text-[#8A909E] backdrop-blur-md">
            SCROLL TO SEPARATE &middot; HOVER TO ORBIT
          </div>
        </div>

        {/* Right Telemetry Column */}
        <div className="order-3 flex flex-col gap-6 p-6 lg:col-span-3 lg:pr-8">
          <div
            className={`rounded-xl border border-white/10 bg-[#0A0C12]/90 p-4 transition-all duration-[1000ms] delay-100 ${
              showCallouts ? "translate-y-0 opacity-100" : "translate-y-3 opacity-35"
            }`}
          >
            <div className="font-mono-tech text-[10px] tracking-[0.14em] text-[#38BDF8]">
              03 // ZERO-COPY DMA
            </div>
            <div className="font-display mt-1 text-xl font-bold text-[#F4F5F7]">
              AXI4-Stream
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#8A909E]">
              Shared DDR bus keeps ARM Cortex-A9 unblocked during PL extraction.
            </p>
          </div>

          <div
            className={`rounded-xl border border-[#E5B869]/35 bg-[#E5B869]/[0.06] p-4 transition-all duration-[1000ms] delay-150 ${
              showCallouts ? "translate-y-0 opacity-100" : "translate-y-3 opacity-35"
            }`}
          >
            <div className="font-mono-tech text-[10px] tracking-[0.14em] text-[#E5B869]">
              04 // CLINICAL CASCADE
            </div>
            <div className="font-display mt-1 text-xl font-bold text-[#E5B869]">
              AUC 0.903
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#8A909E]">
              17s total screening across 3,436 ADNI scans on a $269 PYNQ-Z2.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
