import React, { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import PropTypes from 'prop-types';

function FireEffect({ position, scale = 1 }) {
    const particlesRef = useRef();
    const timeRef = useRef(0);

    const count = 500; // Further increased particle count for more density
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const lifetimes = new Float32Array(count);
    const ages = new Float32Array(count);
    const turbulence = new Float32Array(count * 3);

    const geometry = new THREE.BufferGeometry();

    // Initialize particles with even wider distribution
    for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        // Create an even wider base distribution
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * 0.8 * scale; // Significantly increased radius for wider spread
        positions[i3] = Math.cos(angle) * radius;
        positions[i3 + 1] = Math.random() * 0.03 * scale; // Even lower starting position
        positions[i3 + 2] = Math.sin(angle) * radius;

        // More varied initial velocities with wider spread
        const speed = 0.02 + Math.random() * 0.03;
        const spread = 0.035; // Increased spread for wider movement
        velocities[i3] = (Math.random() - 0.5) * spread * scale;
        velocities[i3 + 1] = speed * scale;
        velocities[i3 + 2] = (Math.random() - 0.5) * spread * scale;

        // Varied lifetimes for more natural movement
        lifetimes[i] = 0.8 + Math.random() * 0.7;
        ages[i] = Math.random() * lifetimes[i]; // Stagger initial ages

        // Initialize turbulence with wider movement
        turbulence[i3] = (Math.random() - 0.5) * 0.04; // Increased turbulence
        turbulence[i3 + 1] = (Math.random() - 0.5) * 0.03;
        turbulence[i3 + 2] = (Math.random() - 0.5) * 0.04;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    // Create a more detailed fire texture
    const canvas = document.createElement('canvas');
    canvas.width = 128; // Increased resolution
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    
    // Create multiple gradient layers for more realistic fire with red-orange colors
    const gradient1 = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient1.addColorStop(0, 'rgba(255, 255, 255, 1)');  // White hot core
    gradient1.addColorStop(0.1, 'rgba(255, 200, 100, 0.8)');  // Bright orange
    gradient1.addColorStop(0.2, 'rgba(255, 100, 50, 0.6)');  // Orange-red
    gradient1.addColorStop(0.4, 'rgba(255, 50, 0, 0.4)');  // Deep orange
    gradient1.addColorStop(0.6, 'rgba(255, 0, 0, 0.2)');  // Red
    gradient1.addColorStop(1, 'rgba(0, 0, 0, 0)');  // Transparent

    ctx.fillStyle = gradient1;
    ctx.fillRect(0, 0, 128, 128);

    // Add some noise to the texture
    const imageData = ctx.getImageData(0, 0, 128, 128);
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
        const noise = Math.random() * 30;
        data[i] = Math.min(255, data[i] + noise);
        data[i + 1] = Math.min(255, data[i + 1] + noise);
        data[i + 2] = Math.min(255, data[i + 2] + noise);
    }
    ctx.putImageData(imageData, 0, 0);

    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;

    const material = new THREE.PointsMaterial({
        size: 0.5 * scale,
        map: texture,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexColors: true,
        sizeAttenuation: true,
    });

    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    useEffect(() => {
        if (particlesRef.current && position) {
            // Create a new position significantly lower than the original
            const adjustedPosition = position.clone();
            adjustedPosition.y -= 0.4 * scale; // Significantly lower the fire position
            particlesRef.current.position.copy(adjustedPosition);
        }
    }, [position, scale]);

    // Simplex-like noise function for more natural movement
    const noise = (x, y) => {
        return Math.sin(x * 0.06) * Math.cos(y * 0.06) * 0.5 + 0.5; // Further reduced frequency for wider movement
    };

    useFrame((_, delta) => {
        timeRef.current += delta;
        const posAttr = geometry.attributes.position;
        const colorAttr = geometry.attributes.color;
        const sizeAttr = geometry.attributes.size;

        for (let i = 0; i < count; i++) {
            const i3 = i * 3;

            ages[i] += delta;
            if (ages[i] >= lifetimes[i]) {
                // Reset particle with wider distribution
                const angle = Math.random() * Math.PI * 2;
                const radius = Math.random() * 0.8 * scale; // Increased radius
                positions[i3] = Math.cos(angle) * radius;
                positions[i3 + 1] = Math.random() * 0.03 * scale; // Lower starting position
                positions[i3 + 2] = Math.sin(angle) * radius;

                // Reset with wider spread velocities
                const speed = 0.02 + Math.random() * 0.03;
                const spread = 0.035; // Increased spread
                velocities[i3] = (Math.random() - 0.5) * spread * scale;
                velocities[i3 + 1] = speed * scale;
                velocities[i3 + 2] = (Math.random() - 0.5) * spread * scale;

                lifetimes[i] = 0.8 + Math.random() * 0.7;
                ages[i] = 0;

                // Reset turbulence with wider movement
                turbulence[i3] = (Math.random() - 0.5) * 0.04;
                turbulence[i3 + 1] = (Math.random() - 0.5) * 0.03;
                turbulence[i3 + 2] = (Math.random() - 0.5) * 0.04;
            }

            // Update turbulence with wider movement
            turbulence[i3] += (Math.random() - 0.5) * 0.02;
            turbulence[i3 + 1] += (Math.random() - 0.5) * 0.015;
            turbulence[i3 + 2] += (Math.random() - 0.5) * 0.02;

            // Add noise-based movement with wider spread
            const noiseX = noise(timeRef.current + i, positions[i3 + 1]) * 0.04;
            const noiseZ = noise(timeRef.current + i + 1000, positions[i3 + 1]) * 0.04;

            // Update positions with turbulence and noise
            positions[i3] += velocities[i3] + turbulence[i3] + noiseX;
            positions[i3 + 1] += velocities[i3 + 1] + turbulence[i3 + 1];
            positions[i3 + 2] += velocities[i3 + 2] + turbulence[i3 + 2] + noiseZ;

            // Age factor with easing
            const ageFactor = 1 - Math.pow(ages[i] / lifetimes[i], 2);

            // Dynamic color based on height and age
            const heightFactor = 1 - (positions[i3 + 1] / (2.0 * scale)); // Adjusted for wider spread
            const flicker = 0.8 + Math.random() * 0.2;

            // White-hot core to orange-red edges with adjusted height factors
            if (heightFactor > 0.5) { // Core of the fire
                // White-hot core
                colorAttr.array[i3] = 1.0;  // Red
                colorAttr.array[i3 + 1] = 0.9 * ageFactor * flicker;  // Green
                colorAttr.array[i3 + 2] = 0.7 * ageFactor * flicker;  // Blue
            } else if (heightFactor > 0.25) { // Middle of the fire
                // Bright orange
                colorAttr.array[i3] = 1.0;  // Red
                colorAttr.array[i3 + 1] = 0.4 * ageFactor * flicker;  // Green (more orange)
                colorAttr.array[i3 + 2] = 0.1 * ageFactor * flicker;  // Blue (more orange)
            } else { // Outer parts of the fire
                // Deep orange-red
                colorAttr.array[i3] = 1.0;  // Red
                colorAttr.array[i3 + 1] = 0.2 * ageFactor * flicker;  // Green (more red)
                colorAttr.array[i3 + 2] = 0.0 * ageFactor * flicker;  // Blue (pure red)
            }

            // Dynamic size based on age and height with wider spread
            const sizeFactor = (0.3 + heightFactor * 0.7) * ageFactor;
            sizes[i] = (0.35 + Math.random() * 0.35) * scale * sizeFactor; // Adjusted base size
        }

        posAttr.needsUpdate = true;
        colorAttr.needsUpdate = true;
        sizeAttr.needsUpdate = true;
    });

    return (
        <points ref={particlesRef}>
            <bufferGeometry {...geometry} />
            <pointsMaterial {...material} />
        </points>
    );
}

FireEffect.propTypes = {
    position: PropTypes.instanceOf(THREE.Vector3).isRequired,
    scale: PropTypes.number
};

FireEffect.defaultProps = {
    scale: 1
};

export default FireEffect;