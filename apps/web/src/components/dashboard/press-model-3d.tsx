"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type * as THREE from "three";
import { movingPressParts } from "@/lib/press-model";

type Props = {
  temperatures: number[] | null;
  series: number[];
  selected: number;
  onSelect: (zone: number) => void;
};
type SceneState = {
  update: (values: number[] | null, selected: number, progress: number) => void;
};
const positions = ["Kiri depan", "Kanan depan", "Kiri belakang", "Kanan belakang"];
const label: CSSProperties = { color: "var(--muted)", fontSize: 14, lineHeight: 1.5 };
const control: CSSProperties = { minHeight: 44, padding: "8px 14px", border: "1px solid var(--line)", borderRadius: "14px 4px 14px 4px", background: "var(--surface-soft)", color: "var(--foreground)", font: "inherit", fontSize: 14, cursor: "pointer" };
const durationFor = (series: number[]) => Math.max(1, series.length - 1) * 1.1;
const sampleAt = (progress: number, series: number[]) => series[Math.min(series.length - 1, Math.floor(progress * (series.length - 1)))];

export function PressModel3D({ temperatures, series, selected, onSelect }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SceneState | null>(null);
  const latestRef = useRef({ temperatures, selected, onSelect, progress: 0, open: true });
  const progressRef = useRef(0);
  const reducedRef = useRef(false);
  const [fallback, setFallback] = useState(false);
  const [open, setOpen] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const hasData = temperatures !== null && temperatures.some(Number.isFinite);
  const duration = durationFor(series);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => { reducedRef.current = media.matches; setReducedMotion(media.matches); };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    latestRef.current = { temperatures, selected, onSelect, progress, open };
    progressRef.current = progress;
    sceneRef.current?.update(temperatures, selected, progress);
  }, [temperatures, selected, onSelect, progress, open]);
  useEffect(() => {
    if (!hasData) queueMicrotask(() => setPlaying(false));
  }, [hasData]);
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
    let cleanup = () => {};
    let renderer: THREE.WebGLRenderer | undefined;
    async function setup() {
      const mount = mountRef.current;
      if (!mount) return;
      try {
        const [T, { GLTFLoader }, { OrbitControls }] = await Promise.all([
          import("three"),
          import("three/addons/loaders/GLTFLoader.js"),
          import("three/addons/controls/OrbitControls.js"),
        ]);
        if (cancelled) return;
        const scene = new T.Scene();
        const camera = new T.PerspectiveCamera(40, 1, 0.01, 30);
        camera.position.set(2.9, 2.5, 3.9);
        const targetPoint = new T.Vector3(0.15, 0.93, 0);
        camera.lookAt(targetPoint);
        renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputColorSpace = T.SRGBColorSpace;
        renderer.domElement.style.cssText = "display:block;width:100%;height:100%;cursor:grab;touch-action:none";
        renderer.domElement.setAttribute("aria-hidden", "true");
        mount.appendChild(renderer.domElement);
        const canvas = renderer.domElement;
        const controls = new OrbitControls(camera, canvas);
        controls.enablePan = false;
        controls.enableDamping = false;
        controls.minDistance = 2.7;
        controls.maxDistance = 9;
        controls.minPolarAngle = 0.2;
        controls.maxPolarAngle = 1.5;
        controls.target.copy(targetPoint);
        controls.update();
        scene.add(new T.HemisphereLight(0xffffff, 0x647268, 2.4));
        const key = new T.DirectionalLight(0xfff6e9, 3);
        key.position.set(-3, 6, 4);
        scene.add(key);
        const fill = new T.DirectionalLight(0xd8e8ef, 1.5);
        fill.position.set(4, 2, -3);
        scene.add(fill);
        const gltf = await new GLTFLoader().loadAsync("/kalora-press.glb");
        if (cancelled) {
          gltf.scene.traverse((object) => {
            if (object instanceof T.Mesh) {
              object.geometry.dispose();
              const mats = Array.isArray(object.material) ? object.material : [object.material];
              mats.forEach((mat) => mat.dispose());
            }
          });
          return;
        }
        const model = gltf.scene;
        model.scale.setScalar(0.001);
        scene.add(model);
        const moving = movingPressParts(model);
        const neutral = new T.MeshStandardMaterial({ color: 0x9eaa9b, transparent: true, opacity: 0.42, depthWrite: false, side: T.DoubleSide });
        const warm = new T.MeshStandardMaterial({ color: 0xd7a45f, transparent: true, opacity: 0.55, depthWrite: false, side: T.DoubleSide });
        const active = new T.MeshStandardMaterial({ color: 0x56a979, transparent: true, opacity: 0.74, depthWrite: false, side: T.DoubleSide });
        const zoneGeometry = new T.PlaneGeometry(0.46, 0.45);
        zoneGeometry.rotateX(-Math.PI / 2);
        const zones = [[-0.275, 0.265], [0.275, 0.265], [-0.275, -0.265], [0.275, -0.265]].map(([x, z], index) => {
          const mesh = new T.Mesh(zoneGeometry, neutral);
          mesh.position.set(x, 1.055, z);
          mesh.userData.zone = index + 1;
          scene.add(mesh);
          return mesh;
        });
        const render = () => { if (!document.hidden) renderer?.render(scene, camera); };
        let cameraScale = 1;
        const resize = () => {
          const width = mount.clientWidth;
          const height = mount.clientHeight;
          if (!width || !height) return;
          const scale = width < 290 ? 1.45 : width < 420 ? 1.2 : 1;
          if (cameraScale !== scale) {
            camera.position.sub(controls.target).multiplyScalar(scale / cameraScale).add(controls.target);
            controls.update();
            cameraScale = scale;
          }
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          renderer?.setSize(width, height, false);
          render();
        };
        const observer = new ResizeObserver(resize);
        observer.observe(mount);
        controls.addEventListener("change", render);
        let frame = 0;
        let elapsed = 0;
        let previous = 0;
        let wasOpen = true;
        const position = () => {
          const phase = elapsed % 6;
          const smooth = (t: number) => t * t * (3 - 2 * t);
          const lift = reducedRef.current ? 0 : phase < 1.5 ? -0.28 * smooth(phase / 1.5) : phase < 3 ? -0.28 : phase < 4.5 ? -0.28 * (1 - smooth((phase - 3) / 1.5)) : 0;
          moving.forEach((object) => { object.position.y = (object.userData.baseY as number) + lift / 0.001; });
          const isOpen = lift > -0.14;
          if (isOpen !== wasOpen) { wasOpen = isOpen; latestRef.current.open = isOpen; setOpen(isOpen); }
          render();
        };
        moving.forEach((object) => { object.userData.baseY = object.position.y; });
        const animate = (now: number) => {
          if (previous) elapsed += Math.min((now - previous) / 1000, 0.1);
          previous = now;
          position();
          frame = requestAnimationFrame(animate);
        };
        const state: SceneState = {
          update(values, selectedZone, sample) {
            const available = values !== null && values.some(Number.isFinite);
            zones.forEach((zone, index) => {
              zone.visible = available;
              zone.material = index + 1 === selectedZone ? active : index === 2 && sample > 0 ? warm : neutral;
            });
            render();
          },
        };
        sceneRef.current = state;
        state.update(latestRef.current.temperatures, latestRef.current.selected, latestRef.current.progress);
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
          const hit = raycaster.intersectObjects(zones)[0];
          if (hit) latestRef.current.onSelect(hit.object.userData.zone as number);
        };
        canvas.addEventListener("pointerdown", pointerDown);
        canvas.addEventListener("pointerup", pointerUp);
        const themeObserver = new MutationObserver(render);
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"] });
        const visibility = () => {
          cancelAnimationFrame(frame);
          frame = 0;
          previous = 0;
          if (!document.hidden) frame = requestAnimationFrame(animate);
        };
        document.addEventListener("visibilitychange", visibility);
        const contextLost = (event: Event) => { event.preventDefault(); setFallback(true); };
        canvas.addEventListener("webglcontextlost", contextLost);
        cleanup = () => {
          observer.disconnect();
          themeObserver.disconnect();
          document.removeEventListener("visibilitychange", visibility);
          canvas.removeEventListener("pointerdown", pointerDown);
          canvas.removeEventListener("pointerup", pointerUp);
          canvas.removeEventListener("webglcontextlost", contextLost);
          controls.removeEventListener("change", render);
          controls.dispose();
          cancelAnimationFrame(frame);
          if (sceneRef.current === state) sceneRef.current = null;
          model.traverse((object) => {
            if (object instanceof T.Mesh) {
              object.geometry.dispose();
              const mats = Array.isArray(object.material) ? object.material : [object.material];
              mats.forEach((mat) => mat.dispose());
            }
          });
          zoneGeometry.dispose();
          [neutral, warm, active].forEach((mat) => mat.dispose());
          renderer?.dispose();
          canvas.remove();
        };
        resize();
        if (!document.hidden) frame = requestAnimationFrame(animate);
      } catch (error) {
        console.error("Gagal memuat model press Kalora", error);
        renderer?.dispose();
        if (!cancelled) setFallback(true);
      }
    }
    void setup();
    return () => { cancelled = true; cleanup(); };
  }, [series]);

  const shown = (index: number) => {
    const value = temperatures?.[index];
    return typeof value === "number" && Number.isFinite(value) ? `${value} °C` : "—";
  };
  return (
    <section aria-label="Model mesin press Kalora empat zona" style={{ minWidth: 0, width: "100%" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 10, ...label }}>
        <span>{hasData ? "Simulasi · seri suhu hanya tersedia untuk Z3" : "Tanpa data · pembacaan sensor tidak tersedia"}</span>
        <span>Model mesin press · bukan digital twin</span>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginBottom: 14 }}>
        <button type="button" style={{ ...control, opacity: hasData ? 1 : 0.55 }} disabled={!hasData} onClick={() => { if (playing) setPlaying(false); else if (reducedMotion) { progressRef.current = 1; setProgress(1); } else { if (progress >= 1) { progressRef.current = 0; setProgress(0); } setPlaying(true); } }}>{playing && hasData ? "Jeda sampel" : reducedMotion ? "Tampilkan S8" : "Putar sampel suhu"}</button>
        <span style={{ ...label, marginLeft: "auto" }}>{hasData ? `Suhu Z3 · S${Math.min(series.length, Math.floor(progress * (series.length - 1)) + 1)}/${series.length} · ${sampleAt(progress, series)} °C` : "Sampel — · tanpa data"}</span>
      </div>
      <div style={{ position: "relative", height: "clamp(280px, 38vw, 410px)", overflow: "hidden", border: "1px solid var(--line)", borderRadius: 16, background: "var(--platen-frame)" }}>
        <div ref={mountRef} style={{ width: "100%", height: "100%", visibility: fallback ? "hidden" : "visible" }} aria-hidden="true" />
        <div style={{ position: "absolute", left: 12, bottom: 12, pointerEvents: "none", padding: "7px 10px", background: "var(--surface-solid)", color: "var(--foreground)", border: "1px solid var(--line)", borderRadius: "12px 3px 12px 3px", fontSize: 14 }}>{reducedMotion ? "Model: diam (gerak dikurangi)" : `Animasi konsep: ${open ? "terbuka" : "tertutup"}`}</div>
        {fallback && <div role="status" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", padding: 20, textAlign: "center", color: "var(--foreground)", background: "var(--platen-frame)", fontSize: 14 }}>Model 3D tidak dapat dimuat. Pilih zona dan gunakan kontrol sampel di bawah.</div>}
      </div>
      <p style={{ ...label, margin: "10px 0 14px" }}>Model diadaptasi dari file Blender KALORA-Mesin-Press-dan-Alat. Gerakan press berulang otomatis dan terpisah dari sampel suhu; bukan fase siklus aktual. Seret untuk memutar, gulir atau cubit untuk memperbesar. Overlay zona hanya ilustrasi; posisi probe fisik belum divalidasi.</p>
      <label htmlFor="platen-thermal-seek" style={{ ...label, display: "block", marginBottom: 5 }}>Suhu sensor Z3 · sampel 1–8 berurutan tanpa cap waktu. Zona lain memakai cuplikan akhir.</label>
      <input id="platen-thermal-seek" type="range" min={0} max={series.length - 1} step={1} value={Math.floor(progress * (series.length - 1))} disabled={!hasData} onChange={(event) => { setPlaying(false); progressRef.current = Number(event.target.value) / (series.length - 1); setProgress(progressRef.current); }} aria-valuetext={hasData ? `Sampel ${Math.min(series.length, Math.floor(progress * (series.length - 1)) + 1)} dari ${series.length}, ${sampleAt(progress, series)} derajat Celsius` : "Tidak ada data"} style={{ width: "100%", minHeight: 44, accentColor: "var(--accent)", cursor: hasData ? "pointer" : "not-allowed", margin: "0 0 12px" }} />
      <div role="group" aria-label="Pilih zona platen, nilai cuplikan akhir" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 }}>
        {positions.map((position, index) => <button key={position} type="button" aria-pressed={selected === index + 1} aria-label={`Zona ${index + 1}, ${position}${hasData ? `, pembacaan sensor ${shown(index)}` : ", belum ada data"}`} onClick={() => onSelect(index + 1)} style={{ minWidth: 0, minHeight: 48, padding: "8px 12px", textAlign: "left", border: hasData && selected === index + 1 ? "2px solid var(--accent)" : "1px solid var(--zone-border)", borderRadius: "18px 4px 18px 4px", background: hasData ? "var(--zone-bg)" : "var(--surface-soft)", color: hasData ? "var(--zone-text)" : "var(--muted)", font: "inherit", fontSize: 14, cursor: "pointer" }}><strong>Z{index + 1}</strong> · {position} <span style={{ whiteSpace: "nowrap" }}>{shown(index)}</span></button>)}
      </div>
    </section>
  );
}
