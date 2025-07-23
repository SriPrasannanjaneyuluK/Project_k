import React, { useEffect, useState, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import FireEffect from './FireEffect';
import EvacuationRoute from './EvacuationRoute';

// Configuration for fire locations and sensors for the second model
const sensorConfig = {
    '3FS1': {
        fireLocations: ['FIRE1', 'FIRE3'],
        firstArrow: '3FR1A1'
    },
    '3FS2': {
        fireLocations: ['FIRE2', 'FIRE4'],
        firstArrow: '3FR2A1'
    }
};

// Fire extinguisher configuration for the second model
const fireExtinguishers = ['3FFE1', '3FFE2', '3FFE3'];

function ModelScene2({ fireSource, setCameraTarget }) {
    const gltf = useGLTF('/model/10DOffice3rdFloor.glb');
    const { scene } = useThree();
    const [blinkState, setBlinkState] = useState(false);
    const [activeFires, setActiveFires] = useState([]);
    const cameraPositionRef = useRef(null);
    const lookAtTimeoutRef = useRef(null);

    // Initialize scene
    useEffect(() => {
        // Initialize fire extinguishers
        fireExtinguishers.forEach(name => {
            const extinguisher = scene.getObjectByName(name);
            if (extinguisher) {
                extinguisher.userData.originalMaterial = extinguisher.material.clone();
            }
        });

        // Start blinking effect for fire extinguishers
        const blinkInterval = setInterval(() => {
            setBlinkState(prev => !prev);
        }, 500);

        return () => {
            clearInterval(blinkInterval);
            if (lookAtTimeoutRef.current) {
                clearTimeout(lookAtTimeoutRef.current);
            }
        };
    }, [scene]);

    // Handle blinking effect for fire extinguishers
    useEffect(() => {
        if (fireSource) {
            fireExtinguishers.forEach(name => {
                const extinguisher = scene.getObjectByName(name);
                if (extinguisher) {
                    if (blinkState) {
                        extinguisher.material = new THREE.MeshStandardMaterial({
                            color: 0xff0000,
                            emissive: 0xff0000,
                            emissiveIntensity: 0.5
                        });
                    } else {
                        extinguisher.material = extinguisher.userData.originalMaterial;
                    }
                }
            });
        } else {
            // Reset fire extinguishers to original state
            fireExtinguishers.forEach(name => {
                const extinguisher = scene.getObjectByName(name);
                if (extinguisher) {
                    extinguisher.material = extinguisher.userData.originalMaterial;
                }
            });
        }
    }, [fireSource, blinkState, scene]);

    // Handle fire source changes
    useEffect(() => {
        if (fireSource && sensorConfig[fireSource]) {
            const config = sensorConfig[fireSource];
            const fireLocation = scene.getObjectByName(config.fireLocations[0]);
            
            if (fireLocation) {
                // Get fire location position
                const firePos = new THREE.Vector3();
                fireLocation.getWorldPosition(firePos);

                // First person view position - at eye level (1.7 units high) and closer to the fire
                const cameraPos = firePos.clone().add(new THREE.Vector3(0, 1.7, -1.5));
                cameraPositionRef.current = cameraPos;

                // First move to fire location with first person view
                setCameraTarget(cameraPos, firePos);

                // After 2 seconds, rotate to look at the first arrow while maintaining first person position
                if (lookAtTimeoutRef.current) {
                    clearTimeout(lookAtTimeoutRef.current);
                }

                lookAtTimeoutRef.current = setTimeout(() => {
                    const firstArrow = scene.getObjectByName(config.firstArrow);
                    if (firstArrow) {
                        const arrowPos = new THREE.Vector3();
                        firstArrow.getWorldPosition(arrowPos);
                        // Keep the same first person camera position but update the look-at target
                        setCameraTarget(cameraPositionRef.current, arrowPos);
                    }
                }, 2000);

                // Set active fires
                setActiveFires(config.fireLocations);
            }
        } else {
            // Reset to overview position (slightly lower for better perspective)
            const overviewPos = new THREE.Vector3(0, 8, -15);
            cameraPositionRef.current = overviewPos;
            setCameraTarget(overviewPos, new THREE.Vector3(0, 0, 0));
            setActiveFires([]);
        }

        return () => {
            if (lookAtTimeoutRef.current) {
                clearTimeout(lookAtTimeoutRef.current);
            }
        };
    }, [fireSource, setCameraTarget, scene]);

    return (
        <>
            <primitive object={gltf.scene} />
            {activeFires.map((fireName) => {
                const fireObject = scene.getObjectByName(fireName);
                if (fireObject) {
                    const position = new THREE.Vector3();
                    fireObject.getWorldPosition(position);
                    return (
                        <FireEffect 
                            key={fireName}
                            position={position}
                            scale={0.5}
                        />
                    );
                }
                return null;
            })}
            <EvacuationRoute fireSource={fireSource} />
        </>
    );
}

export default ModelScene2; 