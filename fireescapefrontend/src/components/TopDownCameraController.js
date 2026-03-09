import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

function TopDownCameraController() {
    const { camera, scene } = useThree();

    useEffect(() => {
        if (!scene) return;

        const box = new THREE.Box3().setFromObject(scene);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxSize = Math.max(size.x, size.y, size.z);
        if (maxSize <= 0) return;

        const distance = maxSize * 2.0;
        camera.position.set(center.x, distance, center.z);
        camera.lookAt(center);
        camera.up.set(0, 0, -1);
    }, [camera, scene]);

    return null;
}

export default TopDownCameraController;
