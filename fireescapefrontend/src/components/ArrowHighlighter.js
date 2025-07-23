// FireEscapeFrontend/src/ArrowHighlighter.js
import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { useThree, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const ArrowHighlighter = ({ 
    path, 
    count, 
    isActive, 
    currentIndex, 
    startIndex, 
    totalArrows,
    highlightAll = false 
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

    // Determine which color set to use based on path type
    const getPathType = (pathName) => {
        if (pathName.startsWith('3FR1A') || pathName.startsWith('3FR2A')) return 'first';
        if (pathName.startsWith('3FMR1A')) return 'main';
        if (pathName.startsWith('STR1A')) return 'staircase';
        return 'first'; // default
    };

    // Initialize arrows
    useEffect(() => {
        // Find all arrows for this path
        const arrows = [];
        for (let i = 1; i <= count; i++) {
            const arrowName = `${path}${i}`;
            const arrow = scene.getObjectByName(arrowName);
            if (arrow) {
                arrow.traverse((child) => {
                    if (child.isMesh) {
                        const pathType = getPathType(arrowName);
                        const colors = pathColors[pathType];
                        
                        // Create new material for each arrow with appropriate color
                        child.material = new THREE.MeshStandardMaterial({
                            color: colors.base,
                            emissive: colors.base,
                            emissiveIntensity: pathType === 'staircase' ? 4.0 : 1.8, // Increased intensity for staircase
                            transparent: true,
                            opacity: 1.0,
                            metalness: pathType === 'staircase' ? 0.3 : 0.0, // Added metalness for staircase
                            roughness: pathType === 'staircase' ? 0.3 : 0.4, // Reduced roughness for staircase
                            toneMapped: false
                        });
                        arrows.push(child);
                    }
                });
            }
        }
        arrowsRef.current = arrows;

        // Reset timer
        animationTimer.current = 0;

        // Cleanup function
        return () => {
            arrows.forEach(arrow => {
                if (arrow && arrow.material) {
                    const pathType = getPathType(arrow.name);
                    const colors = pathColors[pathType];
                    arrow.material.color.copy(colors.base);
                    arrow.material.emissive.copy(colors.base);
                    arrow.material.emissiveIntensity = pathType === 'staircase' ? 4.0 : 1.8;
                    arrow.material.opacity = 1.0;
                }
            });
        };
    }, [scene, path, count]);

    // Update arrow materials based on active state and current index
    useFrame((_, delta) => {
        if (!isActive || arrowsRef.current.length === 0) return;

        // Update timer
        animationTimer.current += delta * moveSpeed;

        // Calculate the current position in the animation cycle (0 to 1)
        const cyclePosition = (animationTimer.current % 1);

        arrowsRef.current.forEach((arrow, index) => {
            const pathType = getPathType(arrow.name);
            const colors = pathColors[pathType];
            
            // Use the same group-based animation for all arrows
            const arrowGlobalIndex = startIndex + index;
            let relativeIndex = (arrowGlobalIndex - currentIndex) % totalArrows;
            if (relativeIndex < 0) relativeIndex += totalArrows;

            const positionInGroup = relativeIndex % (arrowGroupSize + groupSpacing);
            const isInGroup = positionInGroup < arrowGroupSize;
            
            if (isInGroup) {
                const groupPosition = positionInGroup / arrowGroupSize;
                const pulse = Math.sin((cyclePosition - groupPosition) * Math.PI * 2) * 0.4 + 0.6;
                
                // Adjust base intensity based on path type
                const baseIntensity = pathType === 'staircase' 
                    ? 4.0 - (groupPosition * 0.4)  // Higher base intensity for staircase
                    : 2.2 - (groupPosition * 0.3); // Original intensity for other paths
                
                arrow.material.emissiveIntensity = baseIntensity * pulse;
                arrow.material.opacity = 1.0;

                // Adjust color mix based on path type
                const colorMix = pulse * (pathType === 'staircase' ? 0.9 : 0.45);
                const glowMix = pulse * (pathType === 'staircase' ? 0.7 : 0.25);

                const finalColor = new THREE.Color().lerpColors(
                    colors.base,
                    colors.bright,
                    colorMix
                );

                const finalGlow = new THREE.Color().lerpColors(
                    finalColor,
                    colors.glow,
                    glowMix
                );

                arrow.material.color.copy(finalColor);
                arrow.material.emissive.copy(finalGlow);
            } else {
                // Set base state for arrows not in the active group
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
    isActive: PropTypes.bool.isRequired,
    currentIndex: PropTypes.number.isRequired,
    startIndex: PropTypes.number.isRequired,
    totalArrows: PropTypes.number.isRequired,
    highlightAll: PropTypes.bool
};

ArrowHighlighter.defaultProps = {
    highlightAll: false
};

export default ArrowHighlighter;
