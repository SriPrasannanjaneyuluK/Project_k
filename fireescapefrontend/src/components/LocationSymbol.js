import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import PropTypes from 'prop-types';
import { sensorConfig } from './ModelScene';

const LocationSymbol = ({ sensorId }) => {
    const { scene } = useThree();

    useEffect(() => {
        if (!sensorId || !sensorConfig[sensorId]) {
            console.log('Invalid sensorId or sensor not found in config:', sensorId);
            return;
        }

        // Get the first arrow name from the sensor config
        const firstArrowName = sensorConfig[sensorId].firstArrow;
        console.log('Using first arrow from config:', firstArrowName);
        
        const arrow = scene.getObjectByName(firstArrowName);
        console.log('Found arrow:', arrow);

        if (arrow) {
            // Create a location symbol (a sphere with a pulsing animation)
            const geometry = new THREE.SphereGeometry(0.3, 32, 32);
            const material = new THREE.MeshBasicMaterial({
                color: 0x00ff00,
                transparent: true,
                opacity: 1.0,
                depthTest: true,
                depthWrite: true
            });

            const symbol = new THREE.Mesh(geometry, material);
            
            // Instead of positioning above, make the symbol a child of the arrow
            // This will make it move and rotate with the arrow
            arrow.add(symbol);
            
            // Position the symbol relative to the arrow's local space
            symbol.position.set(0, 0, 0); // Center of the arrow

            // Add pulsing animation
            const animate = () => {
                const scale = 1 + Math.sin(Date.now() * 0.003) * 0.2;
                symbol.scale.set(scale, scale, scale);
                requestAnimationFrame(animate);
            };
            animate();

            console.log('Added location symbol as child of arrow:', firstArrowName);

            // Cleanup
            return () => {
                console.log('Cleaning up location symbol');
                arrow.remove(symbol);
                geometry.dispose();
                material.dispose();
            };
        } else {
            console.log('Could not find arrow object in scene:', firstArrowName);
            // Log all object names in the scene for debugging
            const allObjects = [];
            scene.traverse((object) => {
                if (object.name) {
                    allObjects.push(object.name);
                }
            });
            console.log('Available objects in scene:', allObjects);
        }
    }, [scene, sensorId]);

    return null;
};

LocationSymbol.propTypes = {
    sensorId: PropTypes.string.isRequired
};

export default LocationSymbol; 