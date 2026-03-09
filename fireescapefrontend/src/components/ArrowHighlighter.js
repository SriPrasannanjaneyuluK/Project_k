// FireEscapeFrontend/src/ArrowHighlighter.js
import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { useThree, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const ArrowHighlighter = ({ 
    path, 
    count, 
    arrowNames = null, 
    isActive, 
    currentIndex, 
    startIndex, 
    totalArrows
}) => {
    const { scene } = useThree();
    const arrowsRef = useRef([]);
    const animationTimer = useRef(0);
    const moveSpeed = 0.05; // Speed for arrow movement
    const arrowGroupSize = 5; // Number of arrows in each group
    const groupSpacing = 2; // Space between arrow groups

    // Define colors for different path types
    const pathColors = {
        first: {
            base: new THREE.Color('#ff0000'),      // Red for first path
            bright: new THREE.Color('#ff3333'),    // Brighter red
            glow: new THREE.Color('#ff6666')       // Glowing red
        },
        main: {
            base: new THREE.Color('#ff8c00'),      // Orange for main route
            bright: new THREE.Color('#ffa533'),    // Brighter orange
            glow: new THREE.Color('#ffbf66')       // Glowing orange
        },
        staircase: {
            base: new THREE.Color('#006400'),      // Dark green for staircase route
            bright: new THREE.Color('#00ff00'),    // Bright green
            glow: new THREE.Color('#7fff00')       // Light green glow
        }
    };

    // Determine which color set to use based on path type (supports 3FR, 3FMR, 3FSTR, STR)
    const getPathType = (pathName) => {
        if (pathName.startsWith('3FR')) return 'first';
        if (pathName.startsWith('3FMR')) return 'main';
        if (pathName.startsWith('3FSTR') || pathName.startsWith('STR')) return 'staircase';
        return 'first'; // default
    };

    // Resolve list of arrow object names: use arrowNames if provided, else path+1..path+count
    const namesToUse = React.useMemo(() => {
        if (arrowNames && arrowNames.length > 0) return arrowNames;
        const list = [];
        for (let i = 1; i <= count; i++) list.push(`${path}${i}`);
        return list;
    }, [path, count, arrowNames]);

    // Initialize arrows
    useEffect(() => {
        const arrows = [];
        namesToUse.forEach((arrowName) => {
            const obj = scene.getObjectByName(arrowName);
            if (obj) {
                obj.traverse((child) => {
                    if (child.isMesh) {
                        const pathType = getPathType(arrowName);
                        const colors = pathColors[pathType];
                        child.material = new THREE.MeshStandardMaterial({
                            color: colors.base,
                            emissive: colors.base,
                            emissiveIntensity: pathType === 'staircase' ? 4.0 : 1.8,
                            transparent: true,
                            opacity: 1.0,
                            metalness: pathType === 'staircase' ? 0.3 : 0.0,
                            roughness: pathType === 'staircase' ? 0.3 : 0.4,
                            toneMapped: false
                        });
                        arrows.push({ mesh: child, arrowName });
                    }
                });
            }
        });
        arrowsRef.current = arrows;
        animationTimer.current = 0;
        return () => {
            arrows.forEach(({ mesh, arrowName }) => {
                if (mesh && mesh.material) {
                    const pathType = getPathType(arrowName);
                    const colors = pathColors[pathType];
                    mesh.material.color.copy(colors.base);
                    mesh.material.emissive.copy(colors.base);
                    mesh.material.emissiveIntensity = pathType === 'staircase' ? 4.0 : 1.8;
                    mesh.material.opacity = 1.0;
                }
            });
        };
    }, [scene, path, count, namesToUse]);

    // Update arrow materials based on active state and current index
    useFrame((_, delta) => {
        if (!isActive || arrowsRef.current.length === 0) return;
        animationTimer.current += delta * moveSpeed;
        const cyclePosition = (animationTimer.current % 1);

        arrowsRef.current.forEach((entry, index) => {
            const arrow = entry.mesh;
            const pathType = getPathType(entry.arrowName);
            const colors = pathColors[pathType];
            const arrowGlobalIndex = startIndex + index;
            let relativeIndex = (arrowGlobalIndex - currentIndex) % totalArrows;
            if (relativeIndex < 0) relativeIndex += totalArrows;
            const positionInGroup = relativeIndex % (arrowGroupSize + groupSpacing);
            const isInGroup = positionInGroup < arrowGroupSize;

            if (isInGroup) {
                const groupPosition = positionInGroup / arrowGroupSize;
                const pulse = Math.sin((cyclePosition - groupPosition) * Math.PI * 2) * 0.4 + 0.6;
                const baseIntensity = pathType === 'staircase'
                    ? 4.0 - (groupPosition * 0.4)
                    : 2.2 - (groupPosition * 0.3);
                arrow.material.emissiveIntensity = baseIntensity * pulse;
                arrow.material.opacity = 1.0;
                const colorMix = pulse * (pathType === 'staircase' ? 0.9 : 0.45);
                const glowMix = pulse * (pathType === 'staircase' ? 0.7 : 0.25);
                const finalColor = new THREE.Color().lerpColors(colors.base, colors.bright, colorMix);
                const finalGlow = new THREE.Color().lerpColors(finalColor, colors.glow, glowMix);
                arrow.material.color.copy(finalColor);
                arrow.material.emissive.copy(finalGlow);
            } else {
                const baseIntensity = pathType === 'staircase' ? 3.0 : 1.8;
                arrow.material.emissiveIntensity = baseIntensity;
                arrow.material.opacity = 1.0;
                arrow.material.color.copy(colors.base);
                arrow.material.emissive.copy(colors.base);
            }
        });
    });

    return null; // This component only modifies existing objects in the scene
};

ArrowHighlighter.propTypes = {
    path: PropTypes.string.isRequired,
    count: PropTypes.number.isRequired,
    arrowNames: PropTypes.arrayOf(PropTypes.string),
    isActive: PropTypes.bool.isRequired,
    currentIndex: PropTypes.number.isRequired,
    startIndex: PropTypes.number.isRequired,
    totalArrows: PropTypes.number.isRequired
};

export default ArrowHighlighter;
