import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  Float,
  Grid,
  Html,
  Lightformer,
  OrbitControls,
} from '@react-three/drei';
import * as THREE from 'three';
import { SEVERITY_META, formatTime } from '../data/cases.js';

class WebGLErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center rounded-3xl bg-white/70 border border-slate-200/80 text-center p-8">
          <div className="w-12 h-12 rounded-2xl prismatic-ring flex items-center justify-center mb-3 border border-white">
            <div className="w-4 h-4 rounded-full bg-slate-900" />
          </div>
          <p className="text-sm font-semibold text-slate-900">3D Timeline Preview Unavailable</p>
          <p className="text-xs text-slate-500 mt-1 max-w-xs">
            WebGL is disabled in this browser context. Use the interactive timeline rail below to inspect every event.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

function buildTimelineCurve() {
  return new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-6.2, 0.35, 1.35),
      new THREE.Vector3(-3.8, 0.55, 0.4),
      new THREE.Vector3(-1.3, 0.42, -0.55),
      new THREE.Vector3(1.2, 0.62, -0.35),
      new THREE.Vector3(3.6, 0.45, 0.55),
      new THREE.Vector3(6.2, 0.35, 1.15),
    ],
    false,
    'catmullrom',
    0.45
  );
}

function RibbonSegments({ curve, skippedRanges, duration, scanProgress }) {
  const { mainGeo, skippedGeos } = useMemo(() => {
    const main = new THREE.TubeGeometry(curve, 120, 0.065, 16, false);

    const skipped = (skippedRanges || []).map(([start, end]) => {
      const t0 = Math.max(0, Math.min(1, start / duration));
      const t1 = Math.max(t0 + 0.01, Math.min(1, end / duration));
      const pts = [];
      const steps = 16;
      for (let i = 0; i <= steps; i += 1) {
        const t = t0 + ((t1 - t0) * i) / steps;
        pts.push(curve.getPointAt(t));
      }
      const subCurve = new THREE.CatmullRomCurve3(pts);
      return new THREE.TubeGeometry(subCurve, 18, 0.09, 12, false);
    });

    return { mainGeo: main, skippedGeos: skipped };
  }, [curve, skippedRanges, duration]);

  // Subtle translucent base floor ribbon underneath the curve
  const railGeo = useMemo(() => {
    const pts = curve.getPoints(80).map((p) => new THREE.Vector3(p.x, 0.015, p.z));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.18, 8, false);
  }, [curve]);

  const scanPoint = useMemo(() => {
    const t = Math.max(0, Math.min(1, scanProgress ?? 1));
    return curve.getPointAt(t);
  }, [curve, scanProgress]);

  return (
    <group>
      {/* Projected shadow-like track on the floor */}
      <mesh geometry={railGeo} scale={[1, 0.1, 1]}>
        <meshStandardMaterial
          color="#cbd5e1"
          transparent
          opacity={0.45}
          roughness={0.8}
          metalness={0.05}
        />
      </mesh>

      {/* Primary frosted-prismatic glass ribbon */}
      <mesh geometry={mainGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#e2e8f0"
          roughness={0.2}
          metalness={0.15}
          transmission={0.35}
          thickness={0.4}
          transparent
          opacity={0.92}
        />
      </mesh>

      {/* Skipped / low-entropy ghost segments */}
      {skippedGeos.map((geo, idx) => (
        <mesh key={idx} geometry={geo}>
          <meshStandardMaterial
            color="#94a3b8"
            transparent
            opacity={0.18}
            roughness={0.6}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* Active agentic scan head during simulated analysis */}
      {scanProgress !== null && scanProgress < 1 && (
        <group position={[scanPoint.x, scanPoint.y, scanPoint.z]}>
          <mesh>
            <sphereGeometry args={[0.16, 20, 20]} />
            <meshStandardMaterial
              color="#0ea5e9"
              emissive="#0ea5e9"
              emissiveIntensity={1.6}
              roughness={0.15}
            />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.24, 0.34, 32]} />
            <meshBasicMaterial color="#0ea5e9" transparent opacity={0.45} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function EventNode({ event, curve, duration, isSelected, onSelect, compact }) {
  const [hovered, setHovered] = useState(false);
  const pulseRef = useRef(null);
  const headRef = useRef(null);

  const meta = SEVERITY_META[event.severity] || SEVERITY_META.routine;
  const midT = Math.max(0.03, Math.min(0.97, (event.start + event.end) / 2 / duration));
  const basePos = useMemo(() => curve.getPointAt(midT), [curve, midT]);

  const heightMap = {
    routine: 0.72,
    moderate: 1.28,
    critical: 1.88,
  };
  const pillarHeight = heightMap[event.severity] || 0.9;
  const radius = event.severity === 'critical' ? 0.2 : event.severity === 'moderate' ? 0.165 : 0.135;

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (pulseRef.current) {
      const pulse = 1 + Math.sin(t * (event.severity === 'critical' ? 3.8 : 2.2) + midT * 10) * 0.18;
      const scale = isSelected ? pulse * 1.25 : pulse;
      pulseRef.current.scale.set(scale, scale, 1);
      pulseRef.current.material.opacity = isSelected
        ? 0.55
        : event.severity === 'critical'
        ? 0.42
        : 0.25;
    }
    if (headRef.current) {
      const targetScale = hovered || isSelected ? 1.28 : 1.0;
      headRef.current.scale.lerp(
        new THREE.Vector3(targetScale, targetScale, targetScale),
        Math.min(1, delta * 10)
      );
    }
  });

  return (
    <group position={[basePos.x, basePos.y, basePos.z]}>
      {/* Ground anchor dot on the ribbon */}
      <mesh>
        <sphereGeometry args={[0.095, 16, 16]} />
        <meshStandardMaterial color={meta.color} roughness={0.25} metalness={0.1} />
      </mesh>

      {/* Expanding halo ring on ribbon */}
      <mesh ref={pulseRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[0.16, 0.25, 32]} />
        <meshBasicMaterial
          color={meta.color}
          transparent
          opacity={0.35}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Vertical translucent severity pillar */}
      <mesh position={[0, pillarHeight / 2, 0]} castShadow>
        <cylinderGeometry args={[0.032, 0.052, pillarHeight, 16]} />
        <meshPhysicalMaterial
          color={meta.color}
          transparent
          opacity={isSelected || hovered ? 0.85 : 0.42}
          roughness={0.18}
          metalness={0.05}
        />
      </mesh>

      {/* Interactive spherical node */}
      <mesh
        ref={headRef}
        position={[0, pillarHeight, 0]}
        castShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelect?.(event);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <sphereGeometry args={[radius, 32, 32]} />
        <meshPhysicalMaterial
          color={meta.color}
          roughness={0.16}
          metalness={0.1}
          clearcoat={0.9}
          clearcoatRoughness={0.12}
          emissive={meta.color}
          emissiveIntensity={isSelected || hovered ? 0.45 : 0.16}
        />
      </mesh>

      {/* White outer halo ring when selected */}
      {(isSelected || hovered) && (
        <mesh position={[0, pillarHeight, 0]} rotation={[0, 0, 0]}>
          <torusGeometry args={[radius + 0.09, 0.022, 12, 36]} />
          <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.3} />
        </mesh>
      )}

      {/* Floating frosted HTML label */}
      {(hovered || isSelected || (!compact && event.severity === 'critical')) && (
        <Html
          position={[0, pillarHeight + 0.48, 0]}
          center
          distanceFactor={compact ? 11 : 10}
          zIndexRange={[20, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="whitespace-nowrap px-3 py-1.5 rounded-xl bg-white/90 backdrop-blur-xl border border-slate-200/90 shadow-glass flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: meta.color }}
            />
            <div className="flex flex-col leading-tight">
              <span className="text-[11px] font-semibold text-slate-900">{event.title}</span>
              <span className="text-[10px] font-medium text-slate-500 tabular-nums">
                {formatTime(event.start)} – {formatTime(event.end)} · {meta.label}
              </span>
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

function PlayheadCursor({ curve, currentTime, duration }) {
  const ringRef = useRef(null);
  const t = Math.max(0, Math.min(1, duration > 0 ? currentTime / duration : 0));
  const pos = curve.getPointAt(t);

  useFrame((state) => {
    if (ringRef.current) {
      ringRef.current.rotation.z = state.clock.getElapsedTime() * 0.6;
    }
  });

  return (
    <group position={[pos.x, pos.y, pos.z]}>
      <mesh>
        <sphereGeometry args={[0.13, 24, 24]} />
        <meshStandardMaterial color="#0f172a" roughness={0.2} metalness={0.5} />
      </mesh>
      <mesh ref={ringRef}>
        <torusGeometry args={[0.25, 0.025, 12, 32]} />
        <meshStandardMaterial color="#0f172a" roughness={0.25} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 1.8, 8]} />
        <meshBasicMaterial color="#0f172a" transparent opacity={0.18} />
      </mesh>
    </group>
  );
}

function SubtleSceneRig({ autoRotate }) {
  const groupRef = useRef(null);
  useFrame((state) => {
    if (groupRef.current && autoRotate) {
      groupRef.current.position.y = Math.sin(state.clock.getElapsedTime() * 0.7) * 0.04;
    }
  });
  return <group ref={groupRef} />;
}

function TimelineScene({
  activeCase,
  selectedEventId,
  onSelectEvent,
  currentTime,
  compact,
  scanProgress,
}) {
  const curve = useMemo(() => buildTimelineCurve(), []);

  return (
    <>
      <color attach="background" args={['#f4f7fb']} />
      <fog attach="fog" args={['#f4f7fb', 15, 30]} />

      <ambientLight intensity={0.75} />
      <hemisphereLight intensity={0.65} color="#ffffff" groundColor="#cbd5e1" />
      <directionalLight
        position={[6, 10, 6]}
        intensity={1.15}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-6, 4, -5]} intensity={0.45} color="#dbeafe" />

      {/* Offline-safe procedural studio environment */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={2}
          position={[0, 6, 4]}
          scale={[12, 4, 1]}
          color="#ffffff"
        />
        <Lightformer
          form="circle"
          intensity={1.4}
          position={[-6, 3, -2]}
          scale={5}
          color="#e0f2fe"
        />
        <Lightformer
          form="circle"
          intensity={1.2}
          position={[6, 2, 2]}
          scale={4}
          color="#fef3c7"
        />
      </Environment>

      <SubtleSceneRig autoRotate={compact} />

      <Float
        speed={compact ? 1.4 : 0.8}
        rotationIntensity={compact ? 0.04 : 0.015}
        floatIntensity={compact ? 0.08 : 0.03}
      >
        <group position={[0, -0.35, 0]}>
          <RibbonSegments
            curve={curve}
            skippedRanges={activeCase.skippedRanges}
            duration={activeCase.duration}
            scanProgress={scanProgress}
          />

          <PlayheadCursor
            curve={curve}
            currentTime={currentTime}
            duration={activeCase.duration}
          />

          {activeCase.events.map((event) => (
            <EventNode
              key={event.id}
              event={event}
              curve={curve}
              duration={activeCase.duration}
              isSelected={event.id === selectedEventId}
              onSelect={onSelectEvent}
              compact={compact}
            />
          ))}

          {/* Floating start / end timestamp markers */}
          <Html
            position={[-6.45, -0.15, 1.45]}
            center
            style={{ pointerEvents: 'none' }}
          >
            <span className="px-2 py-0.5 rounded-full bg-white/80 border border-slate-200 text-[10px] font-medium text-slate-500 tabular-nums backdrop-blur-sm">
              00:00
            </span>
          </Html>
          <Html
            position={[6.45, -0.15, 1.25]}
            center
            style={{ pointerEvents: 'none' }}
          >
            <span className="px-2 py-0.5 rounded-full bg-white/80 border border-slate-200 text-[10px] font-medium text-slate-500 tabular-nums backdrop-blur-sm">
              {formatTime(activeCase.duration)}
            </span>
          </Html>
        </group>
      </Float>

      {/* Architectural spatial grid floor */}
      <Grid
        position={[0, -0.82, 0]}
        args={[28, 28]}
        cellSize={0.75}
        cellThickness={0.5}
        cellColor="#dbe3ee"
        sectionSize={3}
        sectionThickness={0.9}
        sectionColor="#cbd5e1"
        fadeDistance={20}
        fadeStrength={1.6}
        infiniteGrid
      />

      <ContactShadows
        position={[0, -0.81, 0]}
        opacity={0.22}
        scale={18}
        blur={2.4}
        far={5}
        color="#334155"
      />

      <OrbitControls
        enablePan={false}
        enableZoom={!compact}
        minDistance={7}
        maxDistance={15}
        minPolarAngle={Math.PI / 5.5}
        maxPolarAngle={Math.PI / 2.25}
        autoRotate={compact}
        autoRotateSpeed={0.35}
        enableDamping
        dampingFactor={0.06}
      />
    </>
  );
}

export default function SpatialTimeline3D({
  activeCase,
  selectedEventId,
  onSelectEvent,
  currentTime = 0,
  compact = false,
  scanProgress = null,
}) {
  return (
    <WebGLErrorBoundary>
      <div className="w-full h-full relative">
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{
            position: compact ? [0, 3.6, 10.6] : [0, 3.8, 10.2],
            fov: 38,
            near: 0.1,
            far: 60,
          }}
          gl={{ antialias: true, alpha: true }}
        >
          <TimelineScene
            activeCase={activeCase}
            selectedEventId={selectedEventId}
            onSelectEvent={onSelectEvent}
            currentTime={currentTime}
            compact={compact}
            scanProgress={scanProgress}
          />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
