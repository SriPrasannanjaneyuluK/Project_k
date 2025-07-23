import React, { useState, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import ModelScene from '../components/ModelScene';
import CameraController from '../components/CameraController';
import FireSensorHandler from '../components/FireSensorHandler';
import { useNavigate } from 'react-router-dom';
import '../styles/ModelPage.css';

function ModelPage() {
    const navigate = useNavigate();
    const [fireSource, setFireSource] = useState(null);
    const [cameraTarget, setCameraTarget] = useState({
        position: null,
        lookAt: null
    });

    const handleSensorClick = useCallback((sensorId) => {
        setFireSource(sensorId === fireSource ? null : sensorId);
    }, [fireSource]);

    const handleCameraTarget = useCallback((position, lookAt) => {
        setCameraTarget({ position, lookAt });
    }, []);

    return (
        <div className="model-page">
            <div className="header">
                <button className="back-button" onClick={() => navigate('/')}>
                    ← Back to Home
                </button>
                <h2>Fire Escape Model</h2>
            </div>
            <div className="model-container">
                <Canvas shadows camera={{ position: [0, 10, -20], fov: 50 }}>
                    <ambientLight intensity={0.5} />
                    <directionalLight
                        position={[10, 10, 5]}
                        intensity={1}
                        castShadow
                        shadow-mapSize={{ width: 2048, height: 2048 }}
                        shadow-camera-near={1}
                        shadow-camera-far={100}
                        shadow-camera-left={-10}
                        shadow-camera-right={10}
                        shadow-camera-top={10}
                        shadow-camera-bottom={-10}
                    />
                    <ModelScene 
                        fireSource={fireSource}
                        setCameraTarget={handleCameraTarget}
                    />
                    <CameraController
                        targetCameraPosition={cameraTarget.position}
                        targetLookAt={cameraTarget.lookAt}
                    />
                </Canvas>
            </div>
            <div className="controls-panel">
                <div className="sensor-controls">
                    <button
                        className={`sensor-button ${fireSource === '3FS1' ? 'active' : ''}`}
                        onClick={() => handleSensorClick('3FS1')}
                    >
                        Sensor 1
                    </button>
                    <button
                        className={`sensor-button ${fireSource === '3FS2' ? 'active' : ''}`}
                        onClick={() => handleSensorClick('3FS2')}
                    >
                        Sensor 2
                    </button>
                </div>
                <FireSensorHandler onSensorTriggered={handleSensorClick} />
            </div>
        </div>
    );
}

export default ModelPage;
