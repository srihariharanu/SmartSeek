import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  Grid,
  Html,
  Lightformer,
  OrbitControls,
} from '@react-three/drei';
import * as THREE from 'three';
import { SEVERITY_META, formatTime, severityKeyFromValue } from '../data/cases.js';

class WebGLBoundary extends React.Component {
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
        <div className="w-full h-full flex flex-col items-center justify-center bg-surface-container-low border border-outline-variant rounded-md p-6 text-center">
          <p className="text-label-lg font-body text-on-surface">3D Timeline Unavailable</p>
          <p className="text-body-md text-on-surface-variant mt-1">
            WebGL is disabled in this browser context. Use the Timeline view to inspect events.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

function buildCurve() {
  return new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-5.8, 0.25, 0.8),
      new THREE.Vector3(-3.2, 0.42, 0.15),
      new THREE.Vector3(-0.9, 0.3, -0.45),
      new THREE.Vector3(1.4, 0.48, -0.2),
      new THREE.Vector3(3.6, 0.32, 0.35),
      new THREE.Vector3(5.8, 0.25, 0.75),
    ],
    false,
    'catmullrom',
    0.45
  );
}

function Ribbon({ curve, progress }) {
  const fullGeo = useMemo(() => new THREE.TubeGeometry(curve, 100, 0.055, 16, false), [curve]);

  const activeGeo = useMemo(() => {
    const p = Math.max(0.02, Math.min(1, progress || 0.02));
    const pts = [];
    const steps = 32;
    for (let i = 0; i <= steps; i += 1) {
      pts.push(curve.getPointAt((p * i) / steps));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.068, 16, false);
  }, [curve, progress]);

  return (
    <group>
      <mesh geometry={fullGeo} receiveShadow>
        <meshStandardMaterial color="#E5E7EB" roughness={0.35} metalness={0.05} />
      </mesh>
      <mesh geometry={activeGeo}>
        <meshStandardMaterial color="#4F46E5" roughness={0.22} metalness={0.15} />
      </mesh>
    </group>
  );
}

function PinNode({ event, curve, duration, isSelected, onSelect, compact }) {
  const [hovered, setHovered] = useState(false);
  const sphereRef = useRef(null);
  const pillarRef = useRef(null);
  const pulseRef = useRef(null);
  // Spring pop-in state for newly streamed SSE nodes
  const springScale = useRef(0.01);
  const springVel = useRef(0);
  const pillarSpring = useRef(0.01);
  const pillarVel = useRef(0);

  const sevKey = severityKeyFromValue(event.severity);
  const meta = SEVERITY_META[sevKey];
  const t = Math.max(0.05, Math.min(0.95, duration > 0 ? event.seconds / duration : 0.5));
  const pos = useMemo(() => curve.getPointAt(t), [curve, t]);

  const height = sevKey === 'critical' ? 1.7 : sevKey === 'moderate' ? 1.18 : 0.72;
  const radius = sevKey === 'critical' ? 0.19 : sevKey === 'moderate' ? 0.155 : 0.125;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const target = isSelected ? 1.32 : hovered ? 1.24 : 1.0;

    // Under-damped elastic spring for sphere pop-in + hover/click bounce
    const stiffness = 260;
    const damping = 16;
    const force = (target - springScale.current) * stiffness;
    springVel.current = (springVel.current + force * dt) * Math.exp(-damping * dt);
    springScale.current = Math.max(0.01, springScale.current + springVel.current * dt);

    if (sphereRef.current) {
      sphereRef.current.scale.setScalar(springScale.current);
    }

    // Elastic rise for vertical pillar
    const pForce = (1.0 - pillarSpring.current) * 210;
    pillarVel.current = (pillarVel.current + pForce * dt) * Math.exp(-15 * dt);
    pillarSpring.current = Math.max(0.01, pillarSpring.current + pillarVel.current * dt);

    if (pillarRef.current) {
      pillarRef.current.scale.set(1, pillarSpring.current, 1);
      pillarRef.current.position.y = (height * pillarSpring.current) / 2;
    }

    if (pulseRef.current) {
      const s = 1 + Math.sin(state.clock.getElapsedTime() * 3.2 + t * 8) * 0.2;
      pulseRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group position={[pos.x, pos.y, pos.z]}>
      <mesh>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshStandardMaterial color={meta.color} roughness={0.3} />
      </mesh>

      <mesh ref={pulseRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[0.14, 0.22, 32]} />
        <meshBasicMaterial
          color={isSelected ? '#4F46E5' : meta.color}
          transparent
          opacity={isSelected ? 0.55 : 0.28}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh ref={pillarRef} position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.028, 0.042, height, 14]} />
        <meshStandardMaterial
          color={meta.color}
          transparent
          opacity={isSelected || hovered ? 0.9 : 0.5}
          roughness={0.25}
        />
      </mesh>

      <mesh
        ref={sphereRef}
        position={[0, height, 0]}
        castShadow
        onClick={(e) => {
          e.stopPropagation();
          // Tactile bounce kick on click
          springVel.current += 4.2;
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
        <sphereGeometry args={[radius, 28, 28]} />
        <meshPhysicalMaterial
          color={meta.color}
          roughness={0.18}
          metalness={0.08}
          clearcoat={0.85}
          emissive={meta.color}
          emissiveIntensity={isSelected || hovered ? 0.35 : 0.1}
        />
      </mesh>

      {isSelected && (
        <mesh position={[0, height, 0]}>
          <torusGeometry args={[radius + 0.085, 0.025, 12, 36]} />
          <meshStandardMaterial color="#4F46E5" roughness={0.25} metalness={0.2} />
        </mesh>
      )}

      {(hovered || isSelected || (!compact && sevKey === 'critical')) && (
        <Html position={[0, height + 0.45, 0]} center style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap px-2.5 py-1 rounded bg-primary text-on-primary shadow-md flex items-center gap-1.5 font-mono text-[11px]">
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
            <span>{event.timestamp || formatTime(event.seconds)}</span>
            <span className="text-outline">•</span>
            <span>{meta.label}</span>
            <span className="text-outline">({Math.round((event.is_real_match || 0.9) * 100)}%)</span>
          </div>
        </Html>
      )}
    </group>
  );
}

function Playhead({ curve, currentTime, duration }) {
  const t = Math.max(0, Math.min(1, duration > 0 ? currentTime / duration : 0));
  const pos = curve.getPointAt(t);

  return (
    <group position={[pos.x, pos.y, pos.z]}>
      <mesh>
        <sphereGeometry args={[0.115, 20, 20]} />
        <meshStandardMaterial color="#111827" roughness={0.25} metalness={0.4} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.19, 0.25, 32]} />
        <meshBasicMaterial color="#4F46E5" transparent opacity={0.7} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function SceneContent({ events, duration, currentTime, selectedEventId, onSelectEvent, compact }) {
  const curve = useMemo(() => buildCurve(), []);
  const progress = duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;

  return (
    <>
      <color attach="background" args={['#F9FAFB']} />
      <fog attach="fog" args={['#F9FAFB', 14, 28]} />
      <ambientLight intensity={0.85} />
      <hemisphereLight intensity={0.6} color="#FFFFFF" groundColor="#D1D5DB" />
      <directionalLight position={[5, 9, 5]} intensity={1.1} castShadow />

      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={1.8} position={[0, 6, 3]} scale={[10, 4, 1]} color="#FFFFFF" />
        <Lightformer form="circle" intensity={1.2} position={[-6, 3, -2]} scale={4} color="#EEF2FF" />
      </Environment>

      <group position={[0, -0.35, 0]}>
        <Ribbon curve={curve} progress={progress} />
        <Playhead curve={curve} currentTime={currentTime} duration={duration} />

        {events.map((ev) => (
          <PinNode
            key={ev.id}
            event={ev}
            curve={curve}
            duration={duration}
            isSelected={ev.id === selectedEventId}
            onSelect={onSelectEvent}
            compact={compact}
          />
        ))}

        <Html position={[-6.05, -0.1, 0.85]} center style={{ pointerEvents: 'none' }}>
          <span className="px-1.5 py-0.5 rounded bg-surface border border-outline-variant font-mono text-[10px] text-on-surface-variant tabular-nums">
            00:00
          </span>
        </Html>
        <Html position={[6.05, -0.1, 0.8]} center style={{ pointerEvents: 'none' }}>
          <span className="px-1.5 py-0.5 rounded bg-surface border border-outline-variant font-mono text-[10px] text-on-surface-variant tabular-nums">
            {formatTime(duration)}
          </span>
        </Html>
      </group>

      <Grid
        position={[0, -0.82, 0]}
        args={[26, 26]}
        cellSize={0.75}
        cellThickness={0.5}
        cellColor="#E5E7EB"
        sectionSize={3}
        sectionThickness={0.85}
        sectionColor="#D1D5DB"
        fadeDistance={18}
        fadeStrength={1.5}
        infiniteGrid
      />

      <ContactShadows position={[0, -0.81, 0]} opacity={0.18} scale={16} blur={2.4} far={4} color="#111827" />

      <OrbitControls
        enablePan={false}
        enableZoom={!compact}
        minDistance={6.5}
        maxDistance={14}
        minPolarAngle={Math.PI / 5.2}
        maxPolarAngle={Math.PI / 2.25}
        autoRotate={compact}
        autoRotateSpeed={0.4}
        enableDamping
        dampingFactor={0.06}
      />
    </>
  );
}

export default function TimelineScene3D({
  events = [],
  duration = 134,
  currentTime = 0,
  selectedEventId = null,
  onSelectEvent,
  compact = false,
}) {
  return (
    <WebGLBoundary>
      <div className="w-full h-full relative">
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: compact ? [0, 3.2, 9.8] : [0, 3.4, 9.6], fov: 38 }}
        >
          <SceneContent
            events={events}
            duration={duration}
            currentTime={currentTime}
            selectedEventId={selectedEventId}
            onSelectEvent={onSelectEvent}
            compact={compact}
          />
        </Canvas>
      </div>
    </WebGLBoundary>
  );
}
