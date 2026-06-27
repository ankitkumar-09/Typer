import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Stars, Float, Environment } from '@react-three/drei';
import Clock3D from './Clock3D';

export default function Scene3D({ gameState, timeLeft }) {
  const groupRef = useRef();

  useFrame(({ clock }) => {
    if (groupRef.current) {
      const t = clock.getElapsedTime();
      // More dramatic sway on home screen, subtle during gameplay
      const intensity = gameState === 'home' ? 1.5 : 1;
      groupRef.current.rotation.x = Math.sin(t * 0.15 * intensity) * 0.04;
      groupRef.current.rotation.y = Math.cos(t * 0.12 * intensity) * 0.06;
    }
  });

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.3} />
      <directionalLight position={[10, 10, 5]} intensity={1} />

      {/* Starfield background */}
      <Stars
        radius={100}
        depth={50}
        count={5000}
        factor={4}
        fade
        speed={1}
      />

      {/* Environment for premium reflections */}
      <Environment preset="sunset" />

      {/* Gently swaying group */}
      <group ref={groupRef}>
        {/* 3D Clock – visible during gameplay (positioned above panel) */}
        {gameState === 'playing' && <Clock3D timeLeft={timeLeft} />}

        {/* Decorative clock ring on home/start/end (no hand, just ring) */}
        {gameState !== 'playing' && (
          <group position={[0, 4.2, -2]} scale={0.85}>
            <mesh>
              <torusGeometry args={[2.2, 0.08, 16, 64]} />
              <meshStandardMaterial
                wireframe
                color="#ff5e36"
                emissive="#ffbe3b"
                emissiveIntensity={0.4}
                transparent
                opacity={0.6}
              />
            </mesh>
            <mesh>
              <torusGeometry args={[2.5, 0.03, 16, 64]} />
              <meshStandardMaterial
                wireframe
                color="#ffbe3b"
                emissive="#ffbe3b"
                emissiveIntensity={0.3}
                transparent
                opacity={0.4}
              />
            </mesh>
          </group>
        )}

        {/* Floating Icosahedron — left side */}
        <Float
          speed={1.8}
          rotationIntensity={0.6}
          floatIntensity={1.2}
          floatingRange={[-0.3, 0.3]}
        >
          <mesh position={[-5, -1, -3]}>
            <icosahedronGeometry args={[0.9, 0]} />
            <meshStandardMaterial
              wireframe
              color="#ff5e36"
              emissive="#ff5e36"
              emissiveIntensity={0.8}
              transparent
              opacity={0.85}
            />
          </mesh>
        </Float>

        {/* Floating Octahedron — right side */}
        <Float
          speed={1.4}
          rotationIntensity={0.8}
          floatIntensity={1.0}
          floatingRange={[-0.25, 0.25]}
        >
          <mesh position={[5.5, 1.5, -3]}>
            <octahedronGeometry args={[0.8, 0]} />
            <meshStandardMaterial
              wireframe
              color="#ffbe3b"
              emissive="#ffbe3b"
              emissiveIntensity={0.8}
              transparent
              opacity={0.85}
            />
          </mesh>
        </Float>

        {/* Floating Torus — top-left */}
        <Float
          speed={1.2}
          rotationIntensity={0.5}
          floatIntensity={1.4}
          floatingRange={[-0.35, 0.35]}
        >
          <mesh position={[-5.5, 3, -4]}>
            <torusGeometry args={[0.7, 0.25, 16, 32]} />
            <meshStandardMaterial
              wireframe
              color="#d9217d"
              emissive="#d9217d"
              emissiveIntensity={0.8}
              transparent
              opacity={0.85}
            />
          </mesh>
        </Float>

        {/* Additional: Dodecahedron — bottom-right */}
        <Float
          speed={1.6}
          rotationIntensity={0.7}
          floatIntensity={0.9}
          floatingRange={[-0.2, 0.2]}
        >
          <mesh position={[5, -2.5, -4]}>
            <dodecahedronGeometry args={[0.65, 0]} />
            <meshStandardMaterial
              wireframe
              color="#9b59b6"
              emissive="#9b59b6"
              emissiveIntensity={0.6}
              transparent
              opacity={0.7}
            />
          </mesh>
        </Float>

        {/* Additional: Small tetrahedron — far left */}
        <Float
          speed={2.0}
          rotationIntensity={1.0}
          floatIntensity={0.8}
          floatingRange={[-0.15, 0.15]}
        >
          <mesh position={[-3.5, 3.5, -5]}>
            <tetrahedronGeometry args={[0.5, 0]} />
            <meshStandardMaterial
              wireframe
              color="#ffbe3b"
              emissive="#ffbe3b"
              emissiveIntensity={0.5}
              transparent
              opacity={0.6}
            />
          </mesh>
        </Float>

        {/* Additional: TorusKnot — far right bottom */}
        <Float
          speed={0.8}
          rotationIntensity={0.4}
          floatIntensity={1.0}
          floatingRange={[-0.3, 0.3]}
        >
          <mesh position={[3.5, -3.5, -5]}>
            <torusKnotGeometry args={[0.4, 0.12, 64, 16]} />
            <meshStandardMaterial
              wireframe
              color="#2ecc71"
              emissive="#2ecc71"
              emissiveIntensity={0.5}
              transparent
              opacity={0.6}
            />
          </mesh>
        </Float>
      </group>
    </>
  );
}
