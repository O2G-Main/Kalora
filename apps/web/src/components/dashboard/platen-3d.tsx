"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type * as THREE from "three";

type Platen3DProps = {
  temperatures: number[] | null;
  series: number[];
  selected: number;
  onSelect: (zone: number) => void;
};

type SceneState = {
  update: (values: number[] | null, selected: number, progress: number) => void;
  setOpen: (open: boolean, immediate: boolean) => void;
};

const positions = ["Kiri atas", "Kanan atas", "Kiri bawah", "Kanan bawah"];
// The four quadrants are schematic. Their coordinates do not claim sensor placement.
const quadrants = [
  [-1.02, -0.62],
  [1.02, -0.62],
  [-1.02, 0.62],
  [1.02, 0.62],
] as const;
const playbackSeconds = (series: number[]) => Math.max(1, series.length - 1) * 1.1;
const label: CSSProperties = { color: "var(--muted)", fontSize: 14, lineHeight: 1.5 };

function sampleAt(progress: number, series: number[]) {
  const index = Math.min(series.length - 1, Math.floor(Math.max(0, progress) * (series.length - 1)));
  return series[index];
}

export function Platen3D({ temperatures, series, selected, onSelect }: Platen3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SceneState | null>(null);
  const latestRef = useRef({ temperatures, selected, onSelect, progress: 0, open: true, reducedMotion: false });
  const progressRef = useRef(0);
  const [fallback, setFallback] = useState(false);
  const [open, setOpen] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const hasData = temperatures !== null && temperatures.some((value) => Number.isFinite(value));
  const duration = playbackSeconds(series);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!hasData) queueMicrotask(() => setPlaying(false));
  }, [hasData]);

  useEffect(() => {
    latestRef.current = { temperatures, selected, onSelect, progress, open, reducedMotion };
    progressRef.current = progress;
    sceneRef.current?.update(temperatures, selected, progress);
  }, [temperatures, selected, onSelect, progress, open, reducedMotion]);

  useEffect(() => {
    sceneRef.current?.setOpen(open, reducedMotion);
  }, [open, reducedMotion]);

  useEffect(() => {
    if (!playing || !hasData) return;
    let frame = 0;
    let previous = 0;
    let elapsed = progressRef.current * duration;
    let lastStep = Math.floor(progressRef.current * (series.length - 1));
    const tick = (now: number) => {
      if (previous) elapsed += Math.min((now - previous) / 1000, 0.1);
      previous = now;
      const next = Math.min(1, elapsed / duration);
      const step = Math.floor(next * (series.length - 1));
      if (step !== lastStep) {
        progressRef.current = step / (series.length - 1);
        setProgress(progressRef.current);
        lastStep = step;
      }
      if (next < 1) frame = requestAnimationFrame(tick);
      else setPlaying(false);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, hasData, duration, series.length]);

  useEffect(() => {
    const pause = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener("visibilitychange", pause);
    return () => document.removeEventListener("visibilitychange", pause);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let dispose = () => {};

    async function setup() {
      const mount = mountRef.current;
      if (!mount) return;
      let renderer: THREE.WebGLRenderer | undefined;
      try {
        const [T, { OrbitControls }] = await Promise.all([
          import("three"),
          import("three/addons/controls/OrbitControls.js"),
        ]);
        if (cancelled) return;
        const scene = new T.Scene();
        const camera = new T.PerspectiveCamera(36, 1, 0.1, 40);
        camera.position.set(5.8, 5.2, 7.6);
        camera.lookAt(0, 0.8, 0);
        renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputColorSpace = T.SRGBColorSpace;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFShadowMap;
        renderer.domElement.style.cssText = "display:block;width:100%;height:100%;cursor:grab;touch-action:none";
        renderer.domElement.setAttribute("aria-hidden", "true");
        mount.appendChild(renderer.domElement);
        const canvas = renderer.domElement;
        const controls = new OrbitControls(camera, canvas);
        controls.enablePan = false;
        controls.enableDamping = false;
        controls.minDistance = 6;
        controls.maxDistance = 20;
        controls.minPolarAngle = 0.25;
        controls.maxPolarAngle = 1.48;
        controls.target.set(0, 0.8, 0);
        controls.update();

        scene.add(new T.HemisphereLight(0xf9f8ed, 0x576356, 2.1));
        const key = new T.DirectionalLight(0xfff7e7, 3.1);
        key.position.set(-3, 8, 5);
        key.castShadow = true;
        key.shadow.mapSize.set(1024, 1024);
        key.shadow.camera.left = -5;
        key.shadow.camera.right = 5;
        key.shadow.camera.top = 5;
        key.shadow.camera.bottom = -5;
        key.shadow.camera.near = 0.5;
        key.shadow.camera.far = 18;
        key.shadow.bias = -0.0004;
        scene.add(key);
        const fill = new T.DirectionalLight(0xd5e6d6, 1.1);
        fill.position.set(4, 3, -3);
        scene.add(fill);

        // Mid-tone metals so the press stays legible on both the light and dark panel surfaces.
        const steel = new T.MeshStandardMaterial({ color: 0x6d8278, metalness: 0.62, roughness: 0.44 });
        const darkSteel = new T.MeshStandardMaterial({ color: 0x445951, metalness: 0.55, roughness: 0.5 });
        const machined = new T.MeshStandardMaterial({ color: 0xc4cdbc, metalness: 0.68, roughness: 0.34 });
        const plate = new T.MeshStandardMaterial({ color: 0x9aa896, metalness: 0.5, roughness: 0.56 });
        const inset = new T.MeshStandardMaterial({ color: 0xaebaa6, metalness: 0.3, roughness: 0.68 });
        const accent = new T.MeshStandardMaterial({ color: 0x4a8a61, metalness: 0.34, roughness: 0.58 });
        const idleMarker = new T.MeshStandardMaterial({ color: 0x86988b, metalness: 0.4, roughness: 0.52 });
        const sand = new T.MeshStandardMaterial({ color: 0xd5b786, metalness: 0.44, roughness: 0.49 });
        const neutral = new T.MeshStandardMaterial({ color: 0x8b968c, metalness: 0.32, roughness: 0.72 });
        const thermalMaterials = series.map((value) => new T.MeshStandardMaterial({ color: new T.Color(0x77958a).lerp(new T.Color(0xd5b786), (value - series[0]) / (series.at(-1)! - series[0])), metalness: 0.2, roughness: 0.7 }));
        const materials = [steel, darkSteel, machined, plate, inset, accent, idleMarker, sand, neutral, ...thermalMaterials];
        const geometries: THREE.BufferGeometry[] = [];
        function box(parent: THREE.Object3D, size: [number, number, number], at: [number, number, number], material: THREE.Material) {
          const geometry = new T.BoxGeometry(...size);
          geometries.push(geometry);
          const mesh = new T.Mesh(geometry, material);
          mesh.position.set(...at);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          parent.add(mesh);
          return mesh;
        }
        function cylinder(parent: THREE.Object3D, radius: number, height: number, at: [number, number, number], material: THREE.Material, sides = 16) {
          const geometry = new T.CylinderGeometry(radius, radius, height, sides);
          geometries.push(geometry);
          const mesh = new T.Mesh(geometry, material);
          mesh.position.set(...at);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          parent.add(mesh);
          return mesh;
        }

        // Rigid frame, with an inset lower bed and four guide pillars.
        box(scene, [5, 0.28, 3.65], [0, -0.45, 0], darkSteel);
        box(scene, [4.7, 0.16, 3.35], [0, -0.23, 0], steel);
        box(scene, [4.25, 0.15, 2.6], [0, -0.065, 0], machined);
        box(scene, [4.02, 0.04, 2.4], [0, 0.03, 0], plate);
        for (const x of [-2.2, 2.2]) for (const z of [-1.47, 1.47]) {
          cylinder(scene, 0.105, 3.08, [x, 1.12, z], machined);
          cylinder(scene, 0.18, 0.13, [x, -0.21, z], darkSteel);
          cylinder(scene, 0.17, 0.1, [x, 2.68, z], darkSteel);
          cylinder(scene, 0.075, 0.025, [x, 2.74, z], sand, 6);
        }
        box(scene, [5, 0.22, 3.65], [0, 2.56, 0], darkSteel);
        box(scene, [0.76, 0.15, 0.76], [0, 2.39, 0], machined);
        const upper = new T.Group();
        scene.add(upper);
        box(upper, [4.32, 0.23, 2.7], [0, 1.58, 0], steel);
        box(upper, [4.09, 0.09, 2.47], [0, 1.42, 0], machined);
        const ram = cylinder(scene, 0.15, 1, [0, 2.2, 0], machined);
        for (const x of [-1.86, 1.86]) for (const z of [-1.08, 1.08]) {
          cylinder(upper, 0.067, 0.025, [x, 1.71, z], sand, 6);
          cylinder(scene, 0.06, 0.025, [x, 0.075, z], darkSteel, 6);
        }
        // An embossed leaf on the crown ties the schematic machine to Kalora.
        const leaf = new T.Shape();
        leaf.moveTo(0, -0.16);
        leaf.bezierCurveTo(-0.13, -0.08, -0.2, 0.1, 0, 0.18);
        leaf.bezierCurveTo(0.2, 0.1, 0.13, -0.08, 0, -0.16);
        const leafGeometry = new T.ShapeGeometry(leaf);
        geometries.push(leafGeometry);
        const emblem = new T.Mesh(leafGeometry, sand);
        emblem.rotation.x = -Math.PI / 2;
        emblem.position.set(0, 2.682, 0.84);
        scene.add(emblem);

        const pads: THREE.Mesh[] = [];
        const markers: THREE.Mesh[] = [];
        const rings: THREE.Mesh[] = [];
        const sampleTabs: THREE.Mesh[] = [];
        series.forEach((_, index) => {
          sampleTabs.push(box(scene, [0.28, 0.045, 0.045], [-0.75 + index * (1.5 / (series.length - 1)), -0.37, 1.845], neutral));
        });
        quadrants.forEach(([x, z], index) => {
          const pad = box(scene, [1.88, 0.035, 1.1], [x, 0.072, z], inset);
          pad.userData.zone = index + 1;
          pads.push(pad);
          const marker = cylinder(scene, 0.135, 0.035, [x, 0.112, z], idleMarker, 24);
          marker.userData.zone = index + 1;
          markers.push(marker);
          const ring = cylinder(scene, 0.18, 0.012, [x, 0.102, z], accent, 32);
          ring.visible = false;
          rings.push(ring);
        });

        const render = () => { if (!document.hidden) renderer?.render(scene, camera); };
        let cameraScale = 1;
        const resize = () => {
          const width = mount.clientWidth;
          const height = mount.clientHeight;
          if (!width || !height) return;
          const nextScale = width < 290 ? 1.45 : width < 420 ? 1.2 : 1;
          if (cameraScale !== nextScale) {
            const direction = camera.position.clone().sub(controls.target).multiplyScalar(nextScale / cameraScale);
            camera.position.copy(controls.target.clone().add(direction));
            controls.update();
            cameraScale = nextScale;
          }
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          renderer?.setSize(width, height, false);
          render();
        };
        const observer = new ResizeObserver(resize);
        observer.observe(mount);
        let frame = 0;
        let lift = 0.57;
        let from = lift;
        let target = lift;
        let started = 0;
        const positionUpper = () => {
          upper.position.y = lift;
          const top = 1.695 + lift;
          ram.scale.y = 2.39 - top;
          ram.position.y = (2.39 + top) / 2;
        };
        const animateLift = (now: number) => {
          const t = Math.min(1, (now - started) / 560);
          lift = from + (target - from) * (t * t * (3 - 2 * t));
          positionUpper();
          render();
          if (t < 1 && !document.hidden) frame = requestAnimationFrame(animateLift);
          else frame = 0;
        };
        const state: SceneState = {
          update(values, active, progressValue) {
            const available = values !== null && values.some((value) => Number.isFinite(value));
            pads.forEach((pad, index) => {
              const selectedPad = available && active === index + 1;
              // Only Z3 has an ordered temperature series; the other pads are static.
              pad.material = available && Number.isFinite(values?.[2]) && index === 2 ? thermalMaterials[Math.floor(progressValue * (series.length - 1))] : selectedPad ? plate : inset;
              markers[index].material = !available || !Number.isFinite(values?.[index]) ? neutral : selectedPad ? sand : idleMarker;
              rings[index].visible = selectedPad;
            });
            // The sand tab identifies the sample index, not a heat map or cycle phase.
            const index = Math.floor(progressValue * (series.length - 1));
            sampleTabs.forEach((tab, tabIndex) => { tab.material = available && tabIndex === index ? sand : neutral; });
            emblem.material = available ? sand : neutral;
            render();
          },
          setOpen(isOpen, immediate) {
            target = isOpen ? 0.57 : -1.22;
            cancelAnimationFrame(frame);
            frame = 0;
            if (immediate || document.hidden) {
              lift = target;
              positionUpper();
              render();
            } else if (Math.abs(lift - target) > 0.001) {
              from = lift;
              started = performance.now();
              frame = requestAnimationFrame(animateLift);
            }
          },
        };
        sceneRef.current = state;
        state.update(latestRef.current.temperatures, latestRef.current.selected, latestRef.current.progress);
        state.setOpen(latestRef.current.open, true);
        const themeObserver = new MutationObserver(render);
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"] });
        controls.addEventListener("change", render);
        const raycaster = new T.Raycaster();
        const pointer = new T.Vector2();
        let down: { x: number; y: number } | null = null;
        const pointerDown = (event: PointerEvent) => { down = event.button === 0 ? { x: event.clientX, y: event.clientY } : null; };
        const pointerUp = (event: PointerEvent) => {
          if (!down || event.button !== 0 || Math.hypot(event.clientX - down.x, event.clientY - down.y) > 5) { down = null; return; }
          down = null;
          if (!latestRef.current.open || latestRef.current.temperatures === null) return;
          const bounds = canvas.getBoundingClientRect();
          pointer.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1);
          raycaster.setFromCamera(pointer, camera);
          const hit = raycaster.intersectObjects([...markers, ...pads])[0];
          if (hit) latestRef.current.onSelect(hit.object.userData.zone as number);
        };
        canvas.addEventListener("pointerdown", pointerDown);
        canvas.addEventListener("pointerup", pointerUp);
        const visibility = () => {
          if (document.hidden) {
            cancelAnimationFrame(frame);
            frame = 0;
            lift = target;
            positionUpper();
          } else render();
        };
        document.addEventListener("visibilitychange", visibility);
        const cleanup = () => {
          observer.disconnect();
          themeObserver.disconnect();
          document.removeEventListener("visibilitychange", visibility);
          controls.removeEventListener("change", render);
          controls.dispose();
          canvas.removeEventListener("pointerdown", pointerDown);
          canvas.removeEventListener("pointerup", pointerUp);
          canvas.removeEventListener("webglcontextlost", contextLost);
          cancelAnimationFrame(frame);
          if (sceneRef.current === state) sceneRef.current = null;
          geometries.forEach((geometry) => geometry.dispose());
          materials.forEach((material) => material.dispose());
          renderer?.dispose();
          canvas.remove();
        };
        const contextLost = (event: Event) => { event.preventDefault(); cleanup(); setFallback(true); };
        canvas.addEventListener("webglcontextlost", contextLost);
        dispose = cleanup;
        resize();
        render();
      } catch {
        renderer?.dispose();
        if (!cancelled) setFallback(true);
      }
    }
    void setup();
    return () => { cancelled = true; dispose(); };
  }, [series]);

  const shown = (index: number) => {
    const value = temperatures?.[index];
    return typeof value === "number" && Number.isFinite(value) ? `${value} °C` : "—";
  };
  const control: CSSProperties = { minHeight: 44, padding: "8px 14px", border: "1px solid var(--line)", borderRadius: "14px 4px 14px 4px", background: "var(--surface-soft)", color: "var(--foreground)", font: "inherit", fontSize: 14, cursor: "pointer" };

  return (
    <section aria-label="Konsep press 3D empat zona" style={{ minWidth: 0, width: "100%" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 10, ...label }}>
        <span>{hasData ? "Simulasi · seri suhu hanya tersedia untuk Z3" : "Tanpa data · pembacaan sensor tidak tersedia"}</span>
        <span>Konsep press · bukan digital twin</span>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginBottom: 14 }}>
        <button type="button" style={{ ...control, opacity: hasData ? 1 : 0.55 }} disabled={!hasData} onClick={() => setOpen((value) => !value)} aria-label={open ? "Tutup press konsep" : "Buka press konsep"}>{open ? "Tutup press" : "Buka press"}</button>
        <button type="button" style={{ ...control, opacity: hasData ? 1 : 0.55 }} disabled={!hasData} onClick={() => { if (playing) setPlaying(false); else if (reducedMotion) { progressRef.current = 1; setProgress(1); } else { if (progress >= 1) { progressRef.current = 0; setProgress(0); } if (!open) setOpen(true); setPlaying(true); } }}>{playing && hasData ? "Jeda" : reducedMotion ? "Tampilkan S8" : "Putar simulasi"}</button>
        <span style={{ ...label, marginLeft: "auto" }}>{hasData ? `Suhu Z3 · S${Math.min(series.length, Math.floor(progress * (series.length - 1)) + 1)}/${series.length} · ${sampleAt(progress, series)} °C` : "Sampel — · tanpa data"}</span>
      </div>
      <div style={{ position: "relative", height: "clamp(280px, 38vw, 410px)", overflow: "hidden", border: "1px solid var(--line)", borderRadius: 16, background: "var(--platen-frame)" }}>
        <div ref={mountRef} style={{ width: "100%", height: "100%", visibility: fallback ? "hidden" : "visible" }} aria-hidden="true" />
        <div style={{ position: "absolute", left: 12, bottom: 12, pointerEvents: "none", padding: "7px 10px", background: "var(--surface-solid)", color: "var(--foreground)", border: "1px solid var(--line)", borderRadius: "12px 3px 12px 3px", fontSize: 14 }}>
          Model: {open ? "terbuka" : "tertutup"}
        </div>
        {fallback && <div role="status" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", padding: 20, textAlign: "center", color: "var(--foreground)", background: "var(--platen-frame)", fontSize: 14 }}>WebGL tidak tersedia. Pilih zona dan gunakan kontrol sampel di bawah.</div>}
      </div>
      <p style={{ ...label, margin: "10px 0 14px" }}>Seret untuk memutar, gulir atau cubit untuk memperbesar. Empat titik menunjukkan kuadran skematis, bukan letak fisik sensor. Gerakan press hanya ilustrasi, bukan fase siklus aktual.</p>
      <label htmlFor="platen-thermal-seek" style={{ ...label, display: "block", marginBottom: 5 }}>Suhu sensor Z3 · sampel 1–8 berurutan tanpa cap waktu. Zona lain memakai cuplikan akhir.</label>
      <input id="platen-thermal-seek" type="range" min={0} max={series.length - 1} step={1} value={Math.floor(progress * (series.length - 1))} disabled={!hasData} onChange={(event) => { setPlaying(false); progressRef.current = Number(event.target.value) / (series.length - 1); setProgress(progressRef.current); }} aria-valuetext={hasData ? `Sampel ${Math.min(series.length, Math.floor(progress * (series.length - 1)) + 1)} dari ${series.length}, ${sampleAt(progress, series)} derajat Celsius` : "Tidak ada data"} style={{ width: "100%", minHeight: 44, accentColor: "var(--accent)", cursor: hasData ? "pointer" : "not-allowed", margin: "0 0 12px" }} />
      <div role="group" aria-label="Pilih zona platen, nilai cuplikan akhir" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 }}>
        {positions.map((position, index) => (
          <button key={position} type="button" aria-pressed={selected === index + 1} aria-label={`Zona ${index + 1}, ${position}${hasData ? `, pembacaan sensor ${shown(index)}` : ", belum ada data"}`} onClick={() => onSelect(index + 1)} style={{ minWidth: 0, minHeight: 48, padding: "8px 12px", textAlign: "left", border: hasData && selected === index + 1 ? "2px solid var(--accent)" : "1px solid var(--zone-border)", borderRadius: "18px 4px 18px 4px", background: hasData ? "var(--zone-bg)" : "var(--surface-soft)", color: hasData ? "var(--zone-text)" : "var(--muted)", font: "inherit", fontSize: 14, cursor: "pointer" }}><strong>Z{index + 1}</strong> · {position} <span style={{ whiteSpace: "nowrap" }}>{shown(index)}</span></button>
        ))}
      </div>
    </section>
  );
}
