import React from 'react';
import { OrbitControls } from '@react-three/drei';

/* eslint-disable react/no-unknown-property */

function ConstrainedOrbitControls() {
    return (
        <OrbitControls
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            minDistance={20}
            maxDistance={140}
            target={[0, 0, 0]}
            zoomSpeed={1.5}
            minPolarAngle={Math.PI / 2 - 0.15}
            maxPolarAngle={Math.PI / 2 + 0.15}
            minAzimuthAngle={-Math.PI / 6}
            maxAzimuthAngle={Math.PI / 6}
            dampingFactor={0.05}
            enableDamping={true}
            panSpeed={0.3}
            screenSpacePanning={true}
            makeDefault={true}
            rotateSpeed={0.3}
        />
    );
}

export default ConstrainedOrbitControls;
