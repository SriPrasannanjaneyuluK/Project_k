import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import PropTypes from 'prop-types';

/* eslint-disable react/no-unknown-property */

// Simple circular ring effect used to highlight an active sensor.
// Creates multiple expanding, fading rings around the given position.
function SensorRingEffect({ position, maxRadius = 3.5, ringCount = 6 }) {
    const groupRef = useRef();
    const timeRef = useRef(0);

    useFrame((_, delta) => {
        if (!groupRef.current) return;
        timeRef.current += delta;

        const t = timeRef.current;
        const children = groupRef.current.children;
        for (let i = 0; i < children.length; i++) {
            const mesh = children[i];
            const phase = (t + (i * 0.25)) % 1; // 0 → 1 with tighter phase spacing per ring

            const radius = 0.5 + phase * maxRadius;
            const opacity = 1.0 - phase; // fade out as it expands

            mesh.scale.set(radius, radius, radius);
            if (mesh.material) {
                mesh.material.opacity = 0.3 + 0.7 * opacity;
                mesh.material.needsUpdate = true;
            }
        }
    });

    const rings = [];
    for (let i = 0; i < ringCount; i++) {
        rings.push(
            <mesh key={i} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.4, 0.6, 64]} />
                <meshBasicMaterial
                    color={0xff0000}
                    transparent
                    opacity={0.6}
                    depthWrite={false}
                />
            </mesh>
        );
    }

    const sensorPos = position instanceof THREE.Vector3
        ? position
        : new THREE.Vector3(...position);

    return (
        <group ref={groupRef} position={sensorPos}>
            {rings}
        </group>
    );
}

SensorRingEffect.propTypes = {
    position: PropTypes.oneOfType([
        PropTypes.instanceOf(THREE.Vector3),
        PropTypes.arrayOf(PropTypes.number)
    ]).isRequired,
    maxRadius: PropTypes.number,
    ringCount: PropTypes.number
};

export default SensorRingEffect;

