import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Gauge,
  Trophy,
  Shield,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Zap,
} from "lucide-react";
import { SubtestCode, UCATQuestion } from "../types/ucat";
import { buildQuestionBatch, evaluateQuestionAttempt } from "../data/questionEngine";
import { QuestionStimulusView } from "./QuestionStimulusView";

interface CarGameModeProps {
  bestScore: number;
  onScoreUpdate: (newScore: number) => void;
}

export const CarGameMode: React.FC<CarGameModeProps> = ({
  bestScore,
  onScoreUpdate,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [subtest, setSubtest] = useState<SubtestCode | "MIXED">("MIXED");
  const [gameState, setGameState] = useState<"ready" | "driving" | "question" | "gameover">(
    "ready"
  );
  const [score, setScore] = useState(0);
  const [distanceKm, setDistanceKm] = useState(0);
  const [speedKmh, setSpeedKmh] = useState(110);
  const [shields, setShields] = useState(3);
  const [combo, setCombo] = useState(0);
  const [gatesCleared, setGatesCleared] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [hudCollapsed, setHudCollapsed] = useState(false);

  // Active checkpoint question
  const [questionPool, setQuestionPool] = useState<UCATQuestion[]>(() =>
    buildQuestionBatch("MIXED", 20).filter((q) => q.kind !== "dm-syllogism")
  );
  const [qCursor, setQCursor] = useState(0);
  const [activeQ, setActiveQ] = useState<UCATQuestion | null>(null);
  const [pickedOpt, setPickedOpt] = useState<number | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  // Mutable refs read inside WebGL animation loop (zero re-init on state updates)
  const gameStateRef = useRef(gameState);
  const targetLaneRef = useRef<number>(0); // -1 left, 0 center, 1 right
  const speedRef = useRef<number>(0);
  const turboTimerRef = useRef<number>(0);
  const gateZRef = useRef<number>(-90);
  const scoreRef = useRef<number>(0);
  const distRef = useRef<number>(0);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  // Subtle Web Audio chime helper
  const playTone = (freq: number, duration = 0.14, type: OscillatorType = "triangle") => {
    if (!soundEnabled) return;
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
      setTimeout(() => ctx.close().catch(() => {}), 300);
    } catch {
      // audio context blocked
    }
  };

  const triggerNextQuestion = () => {
    setPickedOpt(null);
    setFeedbackBanner(null);
    let pool = questionPool;
    let nextIdx = qCursor;
    if (nextIdx >= pool.length) {
      pool = buildQuestionBatch(subtest, 20).filter((q) => q.kind !== "dm-syllogism");
      if (pool.length === 0) pool = buildQuestionBatch("QR", 12);
      setQuestionPool(pool);
      nextIdx = 0;
    }
    setActiveQ(pool[nextIdx]);
    setQCursor(nextIdx + 1);
    setGameState("question");
    playTone(520, 0.12, "sine");
  };

  const startRace = () => {
    const freshPool = buildQuestionBatch(subtest, 24).filter(
      (q) => q.kind !== "dm-syllogism"
    );
    setQuestionPool(freshPool.length > 0 ? freshPool : buildQuestionBatch("QR", 12));
    setQCursor(0);
    setScore(0);
    scoreRef.current = 0;
    setDistanceKm(0);
    distRef.current = 0;
    setShields(3);
    setCombo(0);
    setGatesCleared(0);
    setSpeedKmh(120);
    speedRef.current = 32;
    targetLaneRef.current = 0;
    gateZRef.current = -85;
    turboTimerRef.current = 0;
    setFeedbackBanner(null);
    setGameState("driving");
    playTone(440, 0.18, "triangle");
  };

  const shiftLane = (dir: -1 | 1) => {
    targetLaneRef.current = Math.max(-1, Math.min(1, targetLaneRef.current + dir));
  };

  // Keyboard steering (A/D or Left/Right) & 1-4 answer keys
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (gameStateRef.current === "driving") {
        if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") {
          e.preventDefault();
          shiftLane(-1);
        } else if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") {
          e.preventDefault();
          shiftLane(1);
        }
      } else if (
        gameStateRef.current === "question" &&
        activeQ?.options &&
        ["1", "2", "3", "4"].includes(e.key)
      ) {
        const idx = Number(e.key) - 1;
        if (idx < activeQ.options.length && pickedOpt === null) {
          handleAnswerQuestion(idx);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeQ, pickedOpt]);

  const handleAnswerQuestion = (optIdx: number) => {
    if (!activeQ || pickedOpt !== null) return;
    setPickedOpt(optIdx);

    const result = evaluateQuestionAttempt(activeQ, optIdx, undefined, 12, false);
    if (result.isCorrect) {
      playTone(740, 0.16, "triangle");
      const nextCombo = combo + 1;
      const gained = 150 + nextCombo * 50;
      const nextScore = scoreRef.current + gained;
      scoreRef.current = nextScore;
      setScore(nextScore);
      setCombo(nextCombo);
      setGatesCleared((g) => g + 1);
      turboTimerRef.current = 2.6;
      setFeedbackBanner({
        ok: true,
        text: `NITRO BOOST! +${gained} pts (x${nextCombo} streak)`,
      });
      onScoreUpdate(nextScore);

      setTimeout(() => {
        gateZRef.current = -95;
        speedRef.current = 54;
        setSpeedKmh(215);
        setGameState("driving");
      }, 900);
    } else {
      playTone(190, 0.24, "sawtooth");
      const nextShields = shields - 1;
      setShields(nextShields);
      setCombo(0);
      setFeedbackBanner({
        ok: false,
        text: `Shield hit! Correct: ${activeQ.options?.[activeQ.correctIndex ?? 0]} — ${activeQ.trapNote}`,
      });

      setTimeout(() => {
        if (nextShields <= 0) {
          onScoreUpdate(scoreRef.current);
          setGameState("gameover");
        } else {
          gateZRef.current = -90;
          speedRef.current = 26;
          setSpeedKmh(95);
          setGameState("driving");
        }
      }, 1700);
    }
  };

  // ==================== THREE.JS SCENE SETUP ====================
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 500;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });

    const gl = renderer.getContext();
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : "";
    const isSoftwareGl = /SwiftShader|llvmpipe|Software/i.test(rendererStr);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1220);
    scene.fog = new THREE.FogExp2(0x0b1220, 0.011);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(56, width / height, 0.1, 240);
    camera.position.set(0, 3.6, 8.2);
    camera.lookAt(0, 1.1, -18);

    // Three-point + hemisphere studio lighting
    const hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x1e293b, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    keyLight.position.set(16, 26, 14);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 80;
      keyLight.shadow.camera.left = -20;
      keyLight.shadow.camera.right = 20;
      keyLight.shadow.camera.top = 20;
      keyLight.shadow.camera.bottom = -20;
    }
    scene.add(keyLight);

    // Highway Ground + Asphalt Road + Side Shoulders
    const groundGeo = new THREE.PlaneGeometry(240, 260);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.95,
      metalness: 0.05,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.02, -80);
    ground.receiveShadow = true;
    scene.add(ground);

    const roadGeo = new THREE.PlaneGeometry(11.4, 260);
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.82,
      metalness: 0.08,
    });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -80);
    road.receiveShadow = true;
    scene.add(road);

    // Glowing side curb rails
    const railGeo = new THREE.BoxGeometry(0.24, 0.35, 260);
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.6,
    });
    const leftRail = new THREE.Mesh(railGeo, railMat);
    leftRail.position.set(-5.8, 0.17, -80);
    const rightRail = new THREE.Mesh(railGeo, railMat);
    rightRail.position.set(5.8, 0.17, -80);
    scene.add(leftRail, rightRail);

    // Dashed Lane Dividers (InstancedMesh)
    const dashCount = 44;
    const dashGeo = new THREE.BoxGeometry(0.14, 0.02, 2.8);
    const dashMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x94a3b8,
      emissiveIntensity: 0.2,
      roughness: 0.5,
    });
    const laneDashes = new THREE.InstancedMesh(dashGeo, dashMat, dashCount);
    scene.add(laneDashes);

    // Roadside Trees / Light Pylons (InstancedMesh)
    const pylonCount = 32;
    const pylonGeo = new THREE.CylinderGeometry(0.16, 0.22, 4.8, 10);
    const pylonMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.8,
      roughness: 0.3,
    });
    const pylons = new THREE.InstancedMesh(pylonGeo, pylonMat, pylonCount);
    scene.add(pylons);

    const lampGeo = new THREE.BoxGeometry(0.55, 0.18, 0.3);
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.5,
    });
    const lamps = new THREE.InstancedMesh(lampGeo, lampMat, pylonCount);
    scene.add(lamps);

    // ==================== MULTI-PART COMPOSITE 3D SPORTS CAR ====================
    const carGroup = new THREE.Group();

    const bodyPaint = new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      metalness: 0.55,
      roughness: 0.22,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    });
    const darkTrim = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.6,
      roughness: 0.45,
    });
    const cabinGlass = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      metalness: 0.2,
      roughness: 0.08,
      clearcoat: 1.0,
    });
    const alloyMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.9,
      roughness: 0.2,
    });
    const tireMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.05,
      roughness: 0.9,
    });
    const headLightMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfde047,
      emissiveIntensity: 1.8,
    });
    const tailLightMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 1.6,
    });

    // 1. Lower Chassis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.52, 4.25), bodyPaint);
    chassis.position.set(0, 0.56, 0);
    chassis.castShadow = !isSoftwareGl;
    carGroup.add(chassis);

    // 2. Sculpted Cabin Canopy
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.52, 2.05), cabinGlass);
    cabin.position.set(0, 1.02, 0.15);
    cabin.castShadow = !isSoftwareGl;
    carGroup.add(cabin);

    // 3. Front Hood Splitter
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.14, 0.55), darkTrim);
    splitter.position.set(0, 0.3, -1.96);
    carGroup.add(splitter);

    // 4. Rear Spoiler Wing + Struts
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.08, 0.42), darkTrim);
    wing.position.set(0, 1.12, 1.88);
    carGroup.add(wing);
    const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.2), darkTrim);
    strutL.position.set(-0.58, 0.94, 1.88);
    const strutR = strutL.clone();
    strutR.position.x = 0.58;
    carGroup.add(strutL, strutR);

    // 5. Dual Headlights & Taillights
    const hlLeft = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.08), headLightMat);
    hlLeft.position.set(-0.62, 0.6, -2.13);
    const hlRight = hlLeft.clone();
    hlRight.position.x = 0.62;
    carGroup.add(hlLeft, hlRight);

    const tlLeft = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.08), tailLightMat);
    tlLeft.position.set(-0.62, 0.64, 2.13);
    const tlRight = tlLeft.clone();
    tlRight.position.x = 0.62;
    carGroup.add(tlLeft, tlRight);

    // 6. 4 Wheels (Tire + Alloy Rim)
    const wheels: THREE.Group[] = [];
    const wheelPositions: [number, number, number][] = [
      [-1.0, 0.38, -1.3],
      [1.0, 0.38, -1.3],
      [-1.0, 0.38, 1.32],
      [1.0, 0.38, 1.32],
    ];
    const tireGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 18);
    tireGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.3, 12);
    rimGeo.rotateZ(Math.PI / 2);

    wheelPositions.forEach(([wx, wy, wz]) => {
      const wGrp = new THREE.Group();
      const tire = new THREE.Mesh(tireGeo, tireMat);
      const rim = new THREE.Mesh(rimGeo, alloyMat);
      wGrp.add(tire, rim);
      wGrp.position.set(wx, wy, wz);
      carGroup.add(wGrp);
      wheels.push(wGrp);
    });

    scene.add(carGroup);

    // ==================== UCAT CHECKPOINT GATE ARCH ====================
    const gateGroup = new THREE.Group();
    const gateMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 1.1,
      roughness: 0.25,
      metalness: 0.5,
    });
    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.2, 0.55), gateMat);
    pillarL.position.set(-5.6, 2.6, 0);
    const pillarR = pillarL.clone();
    pillarR.position.x = 5.6;
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.75, 0.75), gateMat);
    crossBar.position.set(0, 5.1, 0);
    gateGroup.add(pillarL, pillarR, crossBar);
    gateGroup.position.set(0, 0, gateZRef.current);
    scene.add(gateGroup);

    // Pre-allocated scratch math objects (zero allocations in animation loop)
    const dummy = new THREE.Object3D();
    let scrollOffset = 0;
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const state = gameStateRef.current;

      if (state === "driving") {
        if (turboTimerRef.current > 0) {
          turboTimerRef.current = Math.max(0, turboTimerRef.current - dt);
          speedRef.current = THREE.MathUtils.damp(speedRef.current, 54, 4, dt);
        } else {
          speedRef.current = THREE.MathUtils.damp(speedRef.current, 34, 3, dt);
        }

        const forward = speedRef.current * dt;
        scrollOffset = (scrollOffset + forward) % 10;
        distRef.current += forward * 0.015;
        gateZRef.current += forward;

        hudSyncAccum += dt;
        if (hudSyncAccum > 0.12) {
          hudSyncAccum = 0;
          setDistanceKm(Number(distRef.current.toFixed(2)));
          setSpeedKmh(Math.round(speedRef.current * 3.8));
          const bonusPts = Math.floor(forward * 1.2);
          if (bonusPts > 0) {
            scoreRef.current += bonusPts;
            setScore(scoreRef.current);
          }
        }

        // Check gate collision -> pop UCAT Checkpoint Question!
        if (gateZRef.current >= -1.8) {
          gateZRef.current = -1.8;
          triggerNextQuestion();
        }
      } else {
        speedRef.current = THREE.MathUtils.damp(speedRef.current, 0, 8, dt);
      }

      // Smooth lane steering & subtle body roll
      const targetX = targetLaneRef.current * 3.1;
      const prevX = carGroup.position.x;
      carGroup.position.x = THREE.MathUtils.damp(carGroup.position.x, targetX, 9, dt);
      const lateralVel = (carGroup.position.x - prevX) / Math.max(0.001, dt);
      carGroup.rotation.z = THREE.MathUtils.clamp(-lateralVel * 0.025, -0.14, 0.14);
      carGroup.rotation.y = THREE.MathUtils.clamp(-lateralVel * 0.018, -0.12, 0.12);

      // Spin wheels proportionally
      const wheelSpin = speedRef.current * dt * 1.9;
      for (let i = 0; i < wheels.length; i++) {
        wheels[i].rotation.x -= wheelSpin;
      }

      // Camera softly tracks car
      camera.position.x = THREE.MathUtils.damp(
        camera.position.x,
        carGroup.position.x * 0.45,
        6,
        dt
      );
      camera.fov = THREE.MathUtils.damp(
        camera.fov,
        turboTimerRef.current > 0 ? 66 : 56,
        5,
        dt
      );
      camera.updateProjectionMatrix();

      // Update Checkpoint Gate
      gateGroup.position.z = gateZRef.current;

      // Update Lane Dashes (2 lane lines * 22 dashes)
      let dIdx = 0;
      for (let row = 0; row < 22; row++) {
        const z = 14 - row * 10 + scrollOffset;
        for (const lx of [-1.6, 1.6]) {
          dummy.position.set(lx, 0.015, z);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          laneDashes.setMatrixAt(dIdx++, dummy.matrix);
        }
      }
      laneDashes.instanceMatrix.needsUpdate = true;

      // Update Roadside Light Pylons
      let pIdx = 0;
      for (let row = 0; row < 16; row++) {
        const z = 12 - row * 14 + ((scrollOffset * 1.4) % 14);
        for (const side of [-7.5, 7.5]) {
          dummy.position.set(side, 2.4, z);
          dummy.updateMatrix();
          pylons.setMatrixAt(pIdx, dummy.matrix);

          dummy.position.set(side > 0 ? side - 0.35 : side + 0.35, 4.75, z);
          dummy.updateMatrix();
          lamps.setMatrixAt(pIdx, dummy.matrix);
          pIdx++;
        }
      }
      pylons.instanceMatrix.needsUpdate = true;
      lamps.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="space-y-4">
      {/* Top Subtest + Audio Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            VeloDrive UCAT 3D — Checkpoint Highway
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Steer with A/D or Arrow keys. Solve each checkpoint question to trigger Nitro Boost!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["MIXED", "VR", "DM", "QR", "SJT"] as const).map((code) => (
            <button
              key={code}
              type="button"
              disabled={gameState === "driving" || gameState === "question"}
              onClick={() => setSubtest(code)}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors disabled:opacity-50 ${
                subtest === code
                  ? "bg-sky-600 border-sky-600 text-white"
                  : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
              }`}
            >
              {code}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
            title={soundEnabled ? "Mute game sound" : "Enable game sound"}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* 3D Viewport Container */}
      <div className="relative w-full h-[540px] rounded-xl overflow-hidden border border-slate-300 dark:border-slate-800 bg-slate-950">
        <div ref={mountRef} className="w-full h-full" />

        {/* Ready Overlay */}
        {gameState === "ready" && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/70 p-6">
            <div className="max-w-md w-full bg-slate-900 border border-slate-700 rounded-xl p-6 text-center space-y-4">
              <div className="text-xs font-mono uppercase tracking-widest text-sky-400 font-semibold">
                3D Study Arcade · Best: {bestScore}
              </div>
              <h3 className="text-xl font-bold text-white">
                Drive & Solve Under Pressure
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Every highway checkpoint gate pops a real post-2025 UCAT question. Answer
                correctly to engage Nitro Boost and build combo multipliers.
              </p>
              <button
                type="button"
                onClick={startRace}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold transition-colors"
              >
                <Play className="w-4 h-4" />
                Start Highway Run
              </button>
            </div>
          </div>
        )}

        {/* Checkpoint Question Overlay */}
        {gameState === "question" && activeQ && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/85 p-4 overflow-y-auto">
            <div className="max-w-2xl w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-2xl space-y-4 max-h-full overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  <Zap className="w-4 h-4" />
                  CHECKPOINT GATE · {activeQ.subtest}
                </span>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  Press 1–4 or tap answer
                </span>
              </div>

              <QuestionStimulusView question={activeQ} compact />

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {activeQ.prompt}
                </p>
                <div className="grid gap-2">
                  {activeQ.options?.map((opt, idx) => {
                    const isPicked = pickedOpt === idx;
                    const isAns = activeQ.correctIndex === idx;
                    let cls =
                      "border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-sky-500";
                    if (pickedOpt !== null) {
                      if (isAns) {
                        cls =
                          "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200";
                      } else if (isPicked) {
                        cls =
                          "border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200";
                      }
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={pickedOpt !== null}
                        onClick={() => handleAnswerQuestion(idx)}
                        className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm transition-colors flex items-start gap-2.5 ${cls}`}
                      >
                        <span className="font-mono font-bold opacity-60">{idx + 1}.</span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {feedbackBanner && (
                <div
                  className={`px-3.5 py-2.5 rounded-lg text-xs font-semibold ${
                    feedbackBanner.ok
                      ? "bg-emerald-600 text-white"
                      : "bg-rose-600 text-white"
                  }`}
                >
                  {feedbackBanner.text}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Game Over Overlay */}
        {gameState === "gameover" && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/80 p-6">
            <div className="max-w-md w-full bg-slate-900 border border-slate-700 rounded-xl p-6 text-center space-y-4">
              <Trophy className="w-8 h-8 text-amber-400 mx-auto" />
              <h3 className="text-xl font-bold text-white">Run Complete</h3>
              <div className="grid grid-cols-3 gap-2 text-center font-mono">
                <div className="p-2.5 rounded-lg bg-slate-800">
                  <div className="text-[10px] text-slate-400">SCORE</div>
                  <div className="text-base font-bold text-white">{score}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-800">
                  <div className="text-[10px] text-slate-400">GATES</div>
                  <div className="text-base font-bold text-emerald-400">{gatesCleared}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-800">
                  <div className="text-[10px] text-slate-400">BEST</div>
                  <div className="text-base font-bold text-sky-400">
                    {Math.max(bestScore, score)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={startRace}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold"
              >
                <RotateCcw className="w-4 h-4" />
                Race Again
              </button>
            </div>
          </div>
        )}

        {/* Collapsible Bottom Telemetry Dock (<=15% height, solid opaque bg — no backdrop-filter) */}
        <div className="absolute bottom-3 left-3 right-3 bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-slate-100">
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5 text-sky-400" />
                {speedKmh} km/h
              </span>
              <span>Score: {score}</span>
              <span>Dist: {distanceKm.toFixed(2)} km</span>
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <Shield className="w-3.5 h-3.5" />
                {shields}/3
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {gameState === "driving" && !hudCollapsed && (
                <>
                  <button
                    type="button"
                    onClick={() => shiftLane(-1)}
                    aria-label="Steer left"
                    className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-white"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => shiftLane(1)}
                    aria-label="Steer right"
                    className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-white"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setHudCollapsed((c) => !c)}
                aria-label="Toggle telemetry dock"
                className="p-1 rounded hover:bg-slate-800 text-slate-400"
              >
                {hudCollapsed ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
