import React, { useEffect, useState, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import PropTypes from 'prop-types';
import FireEffect from './FireEffect';
import EvacuationRoute from './EvacuationRoute';

// Configuration for fire locations and sensors
export const sensorConfig = {
    '3FS1': {
        fireLocations: ['FIRE1', 'FIRE3'],
        firstArrow: '3FR1A1',  // First arrow of the escape path
        mainRoute: { path: '3FR1A', count: 10 },    // Main route arrows
        secondaryRoute: { path: '3FMR1A', count: 2 }, // Secondary route arrows
        staircaseRoute: { path: 'STR1A', count: 42 }  // Staircase route arrows
    },
    '3FS2': {
        fireLocations: ['FIRE2', 'FIRE4'],
        firstArrow: '3FR2A1',  // First arrow of the escape path
        mainRoute: { path: '3FR2A', count: 10 },    // Main route arrows
        secondaryRoute: { path: '3FMR2A', count: 2 }, // Secondary route arrows
        staircaseRoute: { path: 'STR2A', count: 42 }  // Staircase route arrows
    }
};

// Fire extinguisher configuration
const fireExtinguishers = ['3FFE1', '3FFE2', '3FFE3'];

function ModelScene({ fireSource, setCameraTarget, showAllFireLocations = false }) {
    const gltf = useGLTF('/model/10DOfficeFireEscape.glb');
    const { scene } = useThree();
    const [blinkState, setBlinkState] = useState(false);
    const cameraPositionRef = useRef(null);
    const lookAtTimeoutRef = useRef(null);

    // Function to find object by name in the entire scene hierarchy
    const findObjectInScene = (name) => {
        let foundObject = null;
        scene.traverse((child) => {
            if (child.name === name) {
                foundObject = child;
            }
        });
        return foundObject;
    };

    // Function to log detailed object information
    const logObjectDetails = (obj, prefix = '') => {
        if (!obj) return;
        
        const worldPos = new THREE.Vector3();
        obj.getWorldPosition(worldPos);
        
        const localPos = obj.position.clone();
        const rotation = obj.rotation.clone();
        const scale = obj.scale.clone();
        
        console.log(`${prefix}Object: ${obj.name}`, {
            type: obj.type,
            uuid: obj.uuid,
            localPosition: {
                x: localPos.x.toFixed(2),
                y: localPos.y.toFixed(2),
                z: localPos.z.toFixed(2)
            },
            worldPosition: {
                x: worldPos.x.toFixed(2),
                y: worldPos.y.toFixed(2),
                z: worldPos.z.toFixed(2)
            },
            rotation: {
                x: rotation.x.toFixed(2),
                y: rotation.y.toFixed(2),
                z: rotation.z.toFixed(2)
            },
            scale: {
                x: scale.x.toFixed(2),
                y: scale.y.toFixed(2),
                z: scale.z.toFixed(2)
            },
            matrix: obj.matrix.toArray().map(v => v.toFixed(2)),
            matrixWorld: obj.matrixWorld.toArray().map(v => v.toFixed(2))
        });
    };

    // Function to log the complete hierarchy of an object
    const logObjectHierarchy = (obj, level = 0) => {
        if (!obj) return;
        
        const prefix = '  '.repeat(level);
        logObjectDetails(obj, prefix);
        
        if (obj.children && obj.children.length > 0) {
            console.log(`${prefix}Children of ${obj.name}:`);
            obj.children.forEach(child => logObjectHierarchy(child, level + 1));
        }
    };

    // Function to get the exact world position of a fire location
    const getFireLocationPosition = (fireLocation) => {
        if (!fireLocation) return null;

        // Get the exact world position of the fire location
        const worldPos = new THREE.Vector3();
        fireLocation.getWorldPosition(worldPos);

        // Log the exact position for debugging
        console.log(`Getting exact position for ${fireLocation.name}:`, {
            x: worldPos.x.toFixed(3),
            y: worldPos.y.toFixed(3),
            z: worldPos.z.toFixed(3),
            parent: fireLocation.parent ? fireLocation.parent.name : 'none',
            localPosition: {
                x: fireLocation.position.x.toFixed(3),
                y: fireLocation.position.y.toFixed(3),
                z: fireLocation.position.z.toFixed(3)
            }
        });

        // Return the exact world position
        return worldPos;
    };

    // Debug scene objects and their positions
    useEffect(() => {
        console.log('=== Detailed Fire Location Inspection ===');
        
        // First, find and log all fire location objects
        ['FIRE1', 'FIRE2', 'FIRE3', 'FIRE4'].forEach(name => {
            const obj = findObjectInScene(name);
            if (obj) {
                console.log(`\n=== ${name} Details ===`);
                
                // Get world position
                const worldPos = new THREE.Vector3();
                obj.getWorldPosition(worldPos);
                
                // Get local position
                const localPos = obj.position.clone();
                
                // Get parent's world position if it exists
                let parentWorldPos = null;
                if (obj.parent) {
                    parentWorldPos = new THREE.Vector3();
                    obj.parent.getWorldPosition(parentWorldPos);
                }

                console.log('Object Details:', {
                    name: obj.name,
                    type: obj.type,
                    worldPosition: {
                        x: worldPos.x.toFixed(3),
                        y: worldPos.y.toFixed(3),
                        z: worldPos.z.toFixed(3)
                    },
                    localPosition: {
                        x: localPos.x.toFixed(3),
                        y: localPos.y.toFixed(3),
                        z: localPos.z.toFixed(3)
                    },
                    parent: obj.parent ? {
                        name: obj.parent.name,
                        worldPosition: parentWorldPos ? {
                            x: parentWorldPos.x.toFixed(3),
                            y: parentWorldPos.y.toFixed(3),
                            z: parentWorldPos.z.toFixed(3)
                        } : 'none'
                    } : 'none',
                    matrix: obj.matrix.toArray().map(v => v.toFixed(3)),
                    matrixWorld: obj.matrixWorld.toArray().map(v => v.toFixed(3))
                });

                // Log the complete hierarchy
                console.log('\nComplete Object Hierarchy:');
                logObjectHierarchy(obj);
            } else {
                console.log(`\n${name} not found in scene`);
            }
        });
    }, [scene]);

    // Add debugging for fire positions
    useEffect(() => {
        console.log('=== Fire Position Debug ===');
        ['FIRE1', 'FIRE2', 'FIRE3', 'FIRE4'].forEach(name => {
            const obj = findObjectInScene(name);
            if (obj) {
                const pos = getFireLocationPosition(obj);
                console.log(`${name} position:`, {
                    x: pos.x.toFixed(2),
                    y: pos.y.toFixed(2),
                    z: pos.z.toFixed(2)
                });
            }
        });
    }, [scene]);

    // Add debugging for fire source and camera changes
    useEffect(() => {
        console.log('=== Main Model Fire Source Debug ===');
        console.log('Current fireSource:', fireSource);
        console.log('showAllFireLocations:', showAllFireLocations);
    }, [fireSource, showAllFireLocations]);

    // Debug camera target changes
    useEffect(() => {
        if (fireSource) {
            console.log('=== Main Model Camera Debug ===');
            console.log('Fire source changed to:', fireSource);
            
            const sensorId = Array.isArray(fireSource) ? fireSource[0] : fireSource;
            if (sensorConfig[sensorId]) {
                const config = sensorConfig[sensorId];
                console.log('Sensor config:', config);
                
                const fireLocation = findObjectInScene(config.fireLocations[0]);
                if (fireLocation) {
                    const firePos = getFireLocationPosition(fireLocation);
                    console.log('Fire location found at:', firePos);
                    
                    if (firePos) {
                        const cameraPos = firePos.clone().add(new THREE.Vector3(0, 1.7, -1.5));
                        console.log('Setting camera to:', cameraPos);
                        console.log('Looking at:', firePos);
                        setCameraTarget(cameraPos, firePos);
                    }
                } else {
                    console.log('Fire location not found for sensor:', sensorId);
                }
            }
        }
    }, [fireSource, scene, setCameraTarget]);

    // Default view position with better angle
    const defaultView = {
        position: new THREE.Vector3(0, 12, -25),  // Higher and closer for better overview
        target: new THREE.Vector3(0, 8, 0)        // Looking at center of the scene
    };

    // Initialize scene
    useEffect(() => {
        // Initialize fire extinguishers and floor objects
        scene.traverse((child) => {
            if (child.isMesh) {
                // Handle fire extinguishers
                if (fireExtinguishers.includes(child.name)) {
                    child.userData.originalMaterial = child.material.clone();
                }
                
                // Handle ThirdFloor objects - store original material
                if (child.name.startsWith('ThirdFloor')) {
                    // Store original material
                    child.userData.originalMaterial = child.material.clone();
                }
            }
        });

        // Start blinking effect for fire extinguishers
        const blinkInterval = setInterval(() => {
            setBlinkState(prev => !prev);
        }, 500);

        // Set default camera position
        setCameraTarget(defaultView.position, defaultView.target);

        return () => {
            clearInterval(blinkInterval);
            if (lookAtTimeoutRef.current) {
                clearTimeout(lookAtTimeoutRef.current);
            }
        };
    }, [scene, setCameraTarget]);

    // Handle fire source changes and update floor colors
    useEffect(() => {
        // Create red material for floor objects
        const redMaterial = new THREE.MeshStandardMaterial({
            color: 0xff0000,
            emissive: 0xff0000,
            emissiveIntensity: 0.2,
            metalness: 0.5,
            roughness: 0.5
        });

        // Update floor colors based on fire detection
        scene.traverse((child) => {
            if (child.isMesh && child.name.startsWith('ThirdFloor')) {
                if (fireSource) {
                    // Apply red material when fire is detected
                    child.material = redMaterial;
                } else {
                    // Restore original material when no fire
                    child.material = child.userData.originalMaterial;
                }
                child.material.needsUpdate = true;
            }
        });

        // Handle camera positioning based on fire source and showAllFireLocations
        if (showAllFireLocations && Array.isArray(fireSource) && fireSource.length > 1) {
            // Use a higher and further position for overview of all fires
            const overviewPosition = new THREE.Vector3(0, 20, -40);  // Higher and further back
            const overviewTarget = new THREE.Vector3(0, 10, 0);      // Looking at center, slightly elevated
            cameraPositionRef.current = overviewPosition;
            setCameraTarget(overviewPosition, overviewTarget);
        } else if (fireSource) {
            const sensorId = Array.isArray(fireSource) ? fireSource[0] : fireSource;
            if (sensorConfig[sensorId]) {
                const config = sensorConfig[sensorId];
                const fireLocation = findObjectInScene(config.fireLocations[0]);
                
                if (fireLocation) {
                    // Get fire location position
                    const firePos = getFireLocationPosition(fireLocation);

                    // Calculate optimal camera position for fire view
                    const cameraOffset = new THREE.Vector3(
                        sensorId === '3FS1' ? -4 : 4,    // Side offset based on sensor
                        3.0,                             // Higher position for better view
                        -5.0                            // Distance to see fire and path
                    );
                    const cameraPos = firePos.clone().add(cameraOffset);
                    cameraPositionRef.current = cameraPos;

                    // Set camera to optimal position
                    setCameraTarget(cameraPos, firePos);
                }
            }
        } else {
            // Reset to default view when no fire
            cameraPositionRef.current = defaultView.position;
            setCameraTarget(defaultView.position, defaultView.target);
        }

        return () => {
            if (lookAtTimeoutRef.current) {
                clearTimeout(lookAtTimeoutRef.current);
            }
        };
    }, [fireSource, showAllFireLocations, setCameraTarget, scene]);

    // Set initial camera position for full model view
    useEffect(() => {
        if (!fireSource) {
            cameraPositionRef.current = defaultView.position;
            setCameraTarget(defaultView.position, defaultView.target);
        }
    }, []); // Run only once on component mount

    // Update the fire effect rendering logic for better visibility
    const renderFireEffects = () => {
        if (!fireSource) {
            console.log('No fire source, not rendering fire effects');
            return null;
        }

        console.log('=== Rendering Fire Effects ===');
        const fireSources = Array.isArray(fireSource) ? fireSource : [fireSource];
        console.log('Processing fire sources:', fireSources);
        
        const effects = fireSources.flatMap((sensorId) => {
            const config = sensorConfig[sensorId];
            if (!config || !config.fireLocations) {
                console.log(`No config found for sensor ${sensorId}`);
                return [];
            }

            console.log(`\nProcessing sensor ${sensorId} with locations:`, config.fireLocations);
            return config.fireLocations.map((fireLocationName) => {
                const fireLocation = findObjectInScene(fireLocationName);
                if (!fireLocation) {
                    console.log(`Fire location ${fireLocationName} not found`);
                    return null;
                }

                const worldPos = getFireLocationPosition(fireLocation);
                if (!worldPos) {
                    console.log(`Could not get world position for ${fireLocationName}`);
                    return null;
                }

                console.log(`Creating fire effect for ${fireLocationName} at:`, {
                    x: worldPos.x.toFixed(3),
                    y: worldPos.y.toFixed(3),
                    z: worldPos.z.toFixed(3)
                });

                return (
                    <FireEffect
                        key={`${sensorId}-${fireLocationName}`}
                        position={worldPos}
                        scale={1.0}  // Adjusted scale for better visibility at the new distance
                    />
                );
            });
        }).filter(Boolean);

        console.log('Generated fire effects:', effects.length);
        return effects;
    };

    return (
        <>
            {/* eslint-disable-next-line react/no-unknown-property */}
            <primitive object={gltf.scene} />
            {renderFireEffects()}
            {/* Only show evacuation routes when there's a fire */}
            {fireSource && (
                <EvacuationRoute 
                    fireSource={Array.isArray(fireSource) ? fireSource[0] : fireSource}
                    showAllRoutes={true}  // Show all routes when fire is detected
                    highlightAllPaths={true}  // Highlight all paths when fire is detected
                    forceShowPaths={true}  // Force show paths when fire is detected
                    isMainModel={true}  // This is the main model
                />
            )}
        </>
    );
}

ModelScene.propTypes = {
    fireSource: PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.arrayOf(PropTypes.string)
    ]),
    setCameraTarget: PropTypes.func.isRequired,
    showAllFireLocations: PropTypes.bool
};

ModelScene.defaultProps = {
    fireSource: null
};

export default ModelScene;