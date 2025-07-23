import React, { useEffect, useRef, useState } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import PropTypes from 'prop-types';

function CameraController({ targetCameraPosition, targetLookAt, onZoomDone }) {
    const { camera, gl } = useThree();
    const controls = useRef();
    const targetQuaternion = useRef();
    const [isAnimating, setIsAnimating] = useState(false);
    const userInteracted = useRef(false);
    const initialZoom = useRef(true);
    const animationProgress = useRef(0);

    // Add mobile detection
    const isMobile = useRef(window.innerWidth <= 600);

    // Update mobile detection on resize
    useEffect(() => {
        const handleResize = () => {
            isMobile.current = window.innerWidth <= 600;
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Define camera bounds with unrestricted rotation
    const CAMERA_BOUNDS = {
        minDistance: 0.1,    // Allow very close zoom
        maxDistance: Infinity, // Allow unlimited zoom out
        minPolarAngle: 0,    // Allow full vertical rotation
        maxPolarAngle: Math.PI, // Allow full vertical rotation
        minAzimuthAngle: -Infinity, // Allow unlimited horizontal rotation
        maxAzimuthAngle: Infinity,  // Allow unlimited horizontal rotation
        minY: -Infinity,     // Remove height restrictions
        maxY: Infinity,
        minX: -Infinity,     // Remove position restrictions
        maxX: Infinity,
        minZ: -Infinity,
        maxZ: Infinity
    };

    // Store initial camera position
    useEffect(() => {
        if (initialZoom.current) {
            initialZoom.current = false;
            camera.position.set(0, 10, 20);
            camera.lookAt(0, 0, 0);
            
            if (controls.current) {
                controls.current.target.set(0, 0, 0);
                controls.current.update();
            }
        }
    }, [camera]);

    // Handle new camera target
    useEffect(() => {
        if (targetCameraPosition && targetLookAt) {
            const dummyCam = new THREE.PerspectiveCamera();
            dummyCam.position.copy(targetCameraPosition);
            dummyCam.lookAt(targetLookAt);
            targetQuaternion.current = dummyCam.quaternion.clone();

            setIsAnimating(true);
            userInteracted.current = false;
            animationProgress.current = 0;

            if (controls.current) {
                controls.current.enableRotate = true;
                controls.current.enablePan = true;
                controls.current.enableZoom = true;
            }
        }
    }, [targetCameraPosition, targetLookAt]);

    // Handle user interaction
    useEffect(() => {
        if (!controls.current) return;

        const onStart = () => {
            if (isAnimating) return;
            userInteracted.current = true;
        };

        const onEnd = () => {
            // No position restrictions after interaction
            controls.current.update();
        };

        controls.current.addEventListener('start', onStart);
        controls.current.addEventListener('end', onEnd);

        return () => {
            if (controls.current) {
                controls.current.removeEventListener('start', onStart);
                controls.current.removeEventListener('end', onEnd);
            }
        };
    }, [camera, isAnimating]);

    // Animate camera movement
    useFrame((_, delta) => {
        if (!controls.current) return;

        if (isAnimating && targetCameraPosition && targetQuaternion.current && !userInteracted.current) {
            animationProgress.current += delta * 1.2;
            const t = Math.min(animationProgress.current, 1);
            const easeT = t < 0.5 
                ? 4 * t * t * t 
                : 1 - Math.pow(-2 * t + 2, 3) / 2;

            // Smooth camera movement
            const currentPos = new THREE.Vector3();
            currentPos.lerpVectors(camera.position, targetCameraPosition, easeT);

            camera.position.copy(currentPos);
            camera.quaternion.slerpQuaternions(
                camera.quaternion,
                targetQuaternion.current,
                easeT
            );

            if (t >= 1) {
                camera.position.copy(targetCameraPosition);
                camera.quaternion.copy(targetQuaternion.current);
                setIsAnimating(false);
                if (onZoomDone) onZoomDone();
            }
        }

        controls.current.update();
    });

    return (
        <OrbitControls
            ref={controls}
            args={[camera, gl.domElement]}
            rotateSpeed={isMobile.current ? 0.8 : 0.5}  // Increased rotation speed for mobile
            zoomSpeed={isMobile.current ? 1.2 : 1.0}    // Slightly faster zoom for mobile
            panSpeed={isMobile.current ? 1.2 : 1.0}     // Slightly faster pan for mobile
            enableDamping={true}
            dampingFactor={isMobile.current ? 0.15 : 0.1}  // Increased damping for smoother movement
            minDistance={CAMERA_BOUNDS.minDistance}
            maxDistance={CAMERA_BOUNDS.maxDistance}
            minPolarAngle={CAMERA_BOUNDS.minPolarAngle}
            maxPolarAngle={CAMERA_BOUNDS.maxPolarAngle}
            minAzimuthAngle={CAMERA_BOUNDS.minAzimuthAngle}
            maxAzimuthAngle={CAMERA_BOUNDS.maxAzimuthAngle}
            target={targetLookAt || new THREE.Vector3(0, 0, 0)}
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            screenSpacePanning={true}
            autoRotate={false}
            autoRotateSpeed={0}
            reverseOrbit={false}
        />
    );
}

CameraController.propTypes = {
    targetCameraPosition: PropTypes.object,
    targetLookAt: PropTypes.object,
    onZoomDone: PropTypes.func
};

export default CameraController;