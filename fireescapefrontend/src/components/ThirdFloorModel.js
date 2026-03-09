import React, { useEffect, useMemo, useState } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import PropTypes from 'prop-types';
import SensorRingEffect from './SensorRingEffect';
import EvacuationRoute from './EvacuationRoute';
import { FIRE_EXTINGUISHERS } from '../constants/sensorConfig';

const HIDDEN_PREFIXES = ['3FR', '3FMR', '3FMRA', '3FSTR', 'STR'];

function ThirdFloorModel({ fireSource, activeFireSources }) {
    const { scene: originalScene } = useGLTF('/model/10DOffice3rdFloor.glb');
    const [blinkState, setBlinkState] = useState(false);
    const [fireEquipment, setFireEquipment] = useState([]);

    const processedScene = useMemo(() => {
        const scene = originalScene.clone();
        const equipment = [];

        scene.traverse((child) => {
            const name = child?.name || '';

            if (HIDDEN_PREFIXES.some(prefix => name.startsWith(prefix))) {
                child.visible = false;
                return;
            }

            if (child.isMesh) {
                const newMaterial = new THREE.MeshStandardMaterial({
                    color: 0x808080,
                    side: THREE.FrontSide,
                    transparent: false,
                    depthWrite: true,
                    depthTest: true
                });

                if (child.material?.color) {
                    newMaterial.color = child.material.color.clone();
                }

                if (child.material?.map) {
                    newMaterial.map = child.material.map;
                    newMaterial.map.needsUpdate = true;
                }

                if (FIRE_EXTINGUISHERS.includes(child.name)) {
                    const blinkMaterial = new THREE.MeshStandardMaterial({
                        color: 0xff0000,
                        emissive: 0xff0000,
                        emissiveIntensity: 0.8,
                        metalness: 0.5,
                        roughness: 0.5
                    });
                    child.userData = {
                        originalMaterial: newMaterial.clone(),
                        blinkMaterial: blinkMaterial
                    };
                    equipment.push(child);
                }

                child.material = newMaterial;
                child.castShadow = false;
                child.receiveShadow = false;
                child.frustumCulled = true;
            }
        });

        const box = new THREE.Box3().setFromObject(scene);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxSize = Math.max(size.x, size.y, size.z);
        const desiredSize = 18;

        if (maxSize > 0) {
            const scale = desiredSize / maxSize;
            scene.scale.setScalar(scale);

            const scaledBox = new THREE.Box3().setFromObject(scene);
            const scaledCenter = new THREE.Vector3();
            scaledBox.getCenter(scaledCenter);
            scene.position.sub(scaledCenter);
        }

        setFireEquipment(equipment);
        return scene;
    }, [originalScene]);

    useEffect(() => {
        const interval = setInterval(() => setBlinkState(prev => !prev), 500);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        if (fireSource) {
            fireEquipment.forEach(eq => {
                eq.material = blinkState ? eq.userData.blinkMaterial : eq.userData.originalMaterial;
                eq.material.needsUpdate = true;
            });
        } else {
            fireEquipment.forEach(eq => {
                eq.material = eq.userData.originalMaterial;
                eq.material.needsUpdate = true;
            });
        }
    }, [fireSource, blinkState, fireEquipment]);

    useEffect(() => {
        return () => {
            processedScene.traverse((child) => {
                if (child.isMesh && child.material) {
                    if (child.material.map) child.material.map.dispose();
                    child.material.dispose();
                }
            });
        };
    }, [processedScene]);

    return (
        <>
            {/* eslint-disable react/no-unknown-property */}
            <primitive object={processedScene} />
            {activeFireSources.map((sensorId) => {
                const sensorObj = processedScene.getObjectByName(sensorId);
                if (!sensorObj) return null;

                const pos = new THREE.Vector3();
                sensorObj.getWorldPosition(pos);

                return <SensorRingEffect key={sensorId} position={pos} />;
            })}
            <EvacuationRoute
                fireSource={null}
                highlightAllPaths={true}
                forceShowPaths={!!fireSource}
            />
            {/* eslint-enable react/no-unknown-property */}
        </>
    );
}

ThirdFloorModel.propTypes = {
    fireSource: PropTypes.string,
    activeFireSources: PropTypes.arrayOf(PropTypes.string).isRequired
};

ThirdFloorModel.defaultProps = {
    fireSource: null
};

export default ThirdFloorModel;
