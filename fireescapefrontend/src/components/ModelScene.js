import React, { useEffect, useState, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import PropTypes from 'prop-types';
import EvacuationRoute from './EvacuationRoute';
import SensorRingEffect from './SensorRingEffect';
import { FIRE_EXTINGUISHERS } from '../constants/sensorConfig';

const DEFAULT_VIEW = {
    position: new THREE.Vector3(0, 12, -25),
    target: new THREE.Vector3(0, 8, 0)
};

function ModelScene({ fireSource, setCameraTarget, showAllFireLocations = false }) {
    const gltf = useGLTF('/model/10DOfficeFireEscape.glb');
    const { scene } = useThree();
    const cameraPositionRef = useRef(null);
    const lookAtTimeoutRef = useRef(null);

    const findObjectInScene = (name) => {
        let foundObject = null;
        scene.traverse((child) => {
            if (child.name === name) {
                foundObject = child;
            }
        });
        return foundObject;
    };

    // Initialize scene
    useEffect(() => {
        // Initialize fire extinguishers and floor objects
        scene.traverse((child) => {
            if (child.isMesh) {
                // Handle fire extinguishers
                if (FIRE_EXTINGUISHERS.includes(child.name)) {
                    child.userData.originalMaterial = child.material.clone();
                }
                
                // Handle ThirdFloor objects - store original material
                if (child.name.startsWith('ThirdFloor')) {
                    // Store original material
                    child.userData.originalMaterial = child.material.clone();
                }
            }
        });

        // Set default camera position
        setCameraTarget(DEFAULT_VIEW.position, DEFAULT_VIEW.target);

        return () => {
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
        } else {
            cameraPositionRef.current = DEFAULT_VIEW.position;
            setCameraTarget(DEFAULT_VIEW.position, DEFAULT_VIEW.target);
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
            cameraPositionRef.current = DEFAULT_VIEW.position;
            setCameraTarget(DEFAULT_VIEW.position, DEFAULT_VIEW.target);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Render circular ring effects around active sensors (instead of fire locations)
    const renderSensorEffects = () => {
        if (!fireSource) return null;

        const sensorIds = Array.isArray(fireSource) ? fireSource : [fireSource];

        return sensorIds.map((sensorId) => {
            const sensorObj = findObjectInScene(sensorId);
            if (!sensorObj) return null;

            const worldPos = new THREE.Vector3();
            sensorObj.getWorldPosition(worldPos);

            return (
                <SensorRingEffect
                    key={sensorId}
                    position={worldPos}
                />
            );
        });
    };

    return (
        <>
            {/* eslint-disable-next-line react/no-unknown-property */}
            <primitive object={gltf.scene} />
            {renderSensorEffects()}
            {/* Show evacuation routes only when there is at least one active fire sensor */}
            <EvacuationRoute 
                fireSource={Array.isArray(fireSource) ? (fireSource.length ? 'ANY' : null) : (fireSource ? 'ANY' : null)}
                highlightAllPaths={!!fireSource}
                forceShowPaths={!!fireSource}
            />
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