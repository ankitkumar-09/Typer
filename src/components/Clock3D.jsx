import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';

export default function Clock3D({ timeLeft, maxTime = 60 }) {
  const handRef = useRef();

  // Pre-compute tick mark positions (12 marks around the face)
  const ticks = useMemo(() => {
    const items = [];
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const r = 1.9;
      items.push({
        x: Math.sin(angle) * r,
        y: Math.cos(angle) * r,
        rotation: -angle,
      });
    }
    return items;
  }, []);

  // Smoothly rotate the hand toward the target angle each frame
  useFrame(() => {
    if (handRef.current) {
      const targetAngle = (timeLeft / maxTime) * Math.PI * 2;
      handRef.current.rotation.z +=
        (targetAngle - handRef.current.rotation.z) * 0.08;
    }
  });

  return (
    <group position={[0, 4.2, -2]} scale={0.85}>
      {/* Clock face ring */}
      <mesh>
        <torusGeometry args={[2.2, 0.08, 16, 64]} />
        <meshStandardMaterial
          wireframe
          color="#ff5e36"
          emissive="#ffbe3b"
          emissiveIntensity={0.6}
        />
      </mesh>

      {/* Outer decorative ring */}
      <mesh>
        <torusGeometry args={[2.5, 0.03, 16, 64]} />
        <meshStandardMaterial
          wireframe
          color="#ffbe3b"
          emissive="#ffbe3b"
          emissiveIntensity={0.4}
          transparent
          opacity={0.6}
        />
      </mesh>

      {/* 12 tick marks */}
      {ticks.map((tick, i) => (
        <mesh
          key={i}
          position={[tick.x, tick.y, 0]}
          rotation={[0, 0, tick.rotation]}
        >
          <boxGeometry args={[0.06, 0.2, 0.04]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#ffffff"
            emissiveIntensity={0.9}
          />
        </mesh>
      ))}

      {/* Center hub */}
      <mesh>
        <cylinderGeometry args={[0.15, 0.15, 0.08, 24]} />
        <meshStandardMaterial
          color="#ffd700"
          emissive="#ffd700"
          emissiveIntensity={0.7}
          metalness={0.6}
          roughness={0.25}
        />
      </mesh>

      {/* Clock hand (pivots from center) */}
      <group ref={handRef}>
        <mesh position={[0, 0.8, 0.02]}>
          <boxGeometry args={[0.06, 1.6, 0.04]} />
          <meshStandardMaterial
            color="#e63946"
            emissive="#e63946"
            emissiveIntensity={1}
          />
        </mesh>
      </group>

      {/* Digital seconds readout */}
      <Text
        position={[0, -0.6, 0.05]}
        fontSize={0.45}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
        font={undefined}
      >
        {timeLeft}s
      </Text>
    </group>
  );
}
