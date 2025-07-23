import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { useGLTF, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import PropTypes from 'prop-types';
import FireEffect from '../components/FireEffect';
import EvacuationRoute from '../components/EvacuationRoute';
import mqtt from 'mqtt';
import logo10D from '../assets/logos/10D.ico';
import StaircaseImg from '../images/StraiCaseViewFrom3rdFloor.png';
import styles from './ThirdFloorWorkStation3.module.css';

// MQTT Configuration
const MQTT_CONFIG = {
    broker: 'wss://broker.hivemq.com:8884/mqtt',
    options: {
        clientId: `fireescape_thirdfloor_ws3_${Math.random().toString(16).slice(3)}`,
        clean: true,
        connectTimeout: 10000,
        reconnectPeriod: 2000,
        rejectUnauthorized: false,
        keepalive: 60,
        protocolVersion: 4,
        will: {
            topic: 'fire/status',
            payload: 'offline',
            qos: 1,
            retain: true
        }
    }
};

// Configuration for fire locations and sensors
const sensorConfig = {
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

// Camera controller component
function CameraController({ onCameraReady }) {
    const { camera } = useThree();

    useEffect(() => {
        // Create a fixed camera control function that doesn't move
        const handleCameraMove = () => {
            // Do nothing - keep camera fixed
            return;
        };

        // Notify parent that camera is ready (but it won't move)
        onCameraReady(handleCameraMove);
    }, [camera, onCameraReady]);

    return null;
}

CameraController.propTypes = {
    onCameraReady: PropTypes.func.isRequired
};

// Component to load and display the 3D model
function ThirdFloorModel({ fireSource, activeFireSources }) {
    const { scene: originalScene } = useGLTF('/model/10DOffice3rdFloor.glb');
    const [blinkState, setBlinkState] = useState(false);
    const [activeFires, setActiveFires] = useState([]);
    const [fireEquipment, setFireEquipment] = useState([]);

    // Create a processed scene using useMemo to avoid recreating on every render
    const processedScene = useMemo(() => {
        const scene = originalScene.clone();
        const equipment = [];
        
        // Process all meshes and materials
        scene.traverse((child) => {
            if (child.isMesh) {
                // Create a basic material without any special uniforms
                const newMaterial = new THREE.MeshStandardMaterial({
                    color: 0x808080,
                    side: THREE.FrontSide,
                    transparent: false,
                    depthWrite: true,
                    depthTest: true
                });

                // If the original material has a color, use it
                if (child.material && child.material.color) {
                    newMaterial.color = child.material.color.clone();
                }

                // If the original material has a map, use it
                if (child.material && child.material.map) {
                    newMaterial.map = child.material.map.clone();
                    newMaterial.map.needsUpdate = true;
                }

                // Store original material for fire extinguishers
                if (fireExtinguishers.includes(child.name)) {
                    // Create a clone of the material for blinking state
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

                // Assign the new material
                child.material = newMaterial;
                
                // Basic mesh settings
                child.castShadow = false;
                child.receiveShadow = false;
                child.frustumCulled = true;
            }
        });

        setFireEquipment(equipment);
        return scene;
    }, [originalScene]);

    // Initialize blinking effect
    useEffect(() => {
        const blinkInterval = setInterval(() => {
            setBlinkState(prev => !prev);
        }, 500); // Blink every 500ms

        return () => clearInterval(blinkInterval);
    }, []);

    // Handle blinking effect for fire equipment
    useEffect(() => {
        if (fireSource) {
            fireEquipment.forEach(equipment => {
                if (blinkState) {
                    equipment.material = equipment.userData.blinkMaterial;
                } else {
                    equipment.material = equipment.userData.originalMaterial;
                }
                equipment.material.needsUpdate = true;
            });
        } else {
            fireEquipment.forEach(equipment => {
                equipment.material = equipment.userData.originalMaterial;
                equipment.material.needsUpdate = true;
            });
        }
    }, [fireSource, blinkState, fireEquipment]);

    // Handle fire source changes - Modified to only update active fires without moving camera
    useEffect(() => {
        if (activeFireSources.length > 0) {
            const allFireLocations = activeFireSources.flatMap(source => 
                sensorConfig[source].fireLocations
            );
            setActiveFires(allFireLocations);
        } else {
            setActiveFires([]);
        }
    }, [activeFireSources]);

    // Cleanup function
    useEffect(() => {
        return () => {
            processedScene.traverse((child) => {
                if (child.isMesh && child.material) {
                    if (child.material.map) {
                        child.material.map.dispose();
                    }
                    child.material.dispose();
                }
            });
        };
    }, [processedScene]);

    return (
        <>
            {/* eslint-disable react/no-unknown-property */}
            <primitive object={processedScene} />
            {activeFires.map((fireName) => {
                const fireObject = processedScene.getObjectByName(fireName);
                if (fireObject) {
                    const position = new THREE.Vector3();
                    fireObject.getWorldPosition(position);
                    return (
                        <FireEffect 
                            key={fireName}
                            position={position}
                            scale={1.0}
                        />
                    );
                }
                return null;
            })}
            <EvacuationRoute 
                fireSource={fireSource ? '3FS2' : null}
                isMainModel={true}  // Enable arrow highlighting effect
                highlightAllPaths={true}  // Enable highlighting for all paths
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

function ThirdFloorWorkStation3() {
    const [activeFireSources, setActiveFireSources] = useState(new Set());
    const clientRef = useRef(null);
    const reconnectTimeoutRef = useRef(null);
    const reconnectAttemptsRef = useRef(0);
    const MAX_RECONNECT_ATTEMPTS = 5;

    // Update getEvacuationMessage to handle multiple fires
    const getEvacuationMessage = useCallback(() => {
        if (activeFireSources.size === 0) return null;
        
        const getPathInfo = (source) => {
            if (source === '3FS1') {
                return {
                    location: 'Third Floor Conference Room',
                    distance: '3m'
                };
            }
            if (source === '3FS2') {
                return {
                    location: 'Third Floor Workstation 3',
                    distance: '9m'
                };
            }
            return {
                location: source,
                distance: 'unknown'
            };
        };

        const locations = Array.from(activeFireSources).map(source => {
            const info = getPathInfo(source);
            return `${info.location}`;
        });

        return {
            title: 'EMERGENCY ALERT',
            message: `FIRE DETECTED\n\nLocation: Workstation 3\n\nSHORTEST EXIT ROUTE: 9 METERS\n\nFOLLOW HIGHLIGHTED PATH TO EXIT`,
            location: locations.join(' and '),
            severity: 'high'
        };
    }, [activeFireSources]);

    const scheduleReconnect = useCallback(() => {
        if (reconnectTimeoutRef.current) {
            clearTimeout(reconnectTimeoutRef.current);
        }

        if (reconnectAttemptsRef.current >= MAX_RECONNECT_ATTEMPTS) {
            console.error('❌ Max reconnection attempts reached. Please refresh the page.');
            return;
        }

        const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 30000);
        reconnectAttemptsRef.current += 1;

        console.log(`🔄 Attempting to reconnect to MQTT broker (attempt ${reconnectAttemptsRef.current}/${MAX_RECONNECT_ATTEMPTS}) in ${delay/1000}s...`);
        
        reconnectTimeoutRef.current = setTimeout(() => {
            if (clientRef.current) {
                clientRef.current.end();
            }
            connectMQTT();
        }, delay);
    }, []);

    const connectMQTT = useCallback(() => {
        if (clientRef.current?.connected) {
            console.log('Already connected to MQTT broker');
            return;
        }

        try {
            console.log('🔄 Connecting to MQTT broker...');
            clientRef.current = mqtt.connect(MQTT_CONFIG.broker, MQTT_CONFIG.options);

            clientRef.current.on('connect', () => {
                console.log('✅ Connected to MQTT broker');
                reconnectAttemptsRef.current = 0;
                
                // Publish online status
                clientRef.current.publish('fire/status', 'online', { qos: 1, retain: true });
                
                // Subscribe to both sensor topics and fire alert
                clientRef.current.subscribe('fire/sensors/3FS1', { qos: 1 });
                clientRef.current.subscribe('fire/sensors/3FS2', { qos: 1 });
                clientRef.current.subscribe('fire/alert', { qos: 1 });
                clientRef.current.subscribe('60flvz9195/#', { qos: 1 });

                // Start sensor simulation after successful connection
                const simulateSensorData = () => {
                    const timestamp = Date.now();
                    
                    // Simulate 3FS1 data
                    const sensor1Data = {
                        sensor_id: '3FS1',
                        fire_detected: false,
                        gas_level: Math.floor(Math.random() * 10) + 1,
                        timestamp: timestamp
                    };
                    clientRef.current.publish('fire/sensors/3FS1', JSON.stringify(sensor1Data), { qos: 1 });
                    
                    // Simulate 3FS2 data
                    const sensor2Data = {
                        sensor_id: '3FS2',
                        fire_detected: false,
                        gas_level: Math.floor(Math.random() * 10) + 1,
                        timestamp: timestamp
                    };
                    clientRef.current.publish('fire/sensors/3FS2', JSON.stringify(sensor2Data), { qos: 1 });
                };

                // Start simulation interval
                const simulationInterval = setInterval(simulateSensorData, 1000);
                
                // Store interval ID for cleanup
                clientRef.current.simulationInterval = simulationInterval;
            });

            clientRef.current.on('message', (topic, message) => {
                try {
                    console.log(`📨 Received message on ${topic}:`, message.toString());
                    let data;
                    
                    try {
                        data = JSON.parse(message.toString());
                    } catch (e) {
                        // Handle non-JSON messages (like the fire alert format)
                        const messageStr = message.toString();
                        if (messageStr.includes('🔥 Fire detected!')) {
                            const detectedSensorId = messageStr.split(' ')[0];
                            console.log('🔥 Fire detected at:', detectedSensorId);
                            setActiveFireSources(prev => {
                                const newSet = new Set(prev);
                                newSet.add(detectedSensorId);
                                return newSet;
                            });
                        } else if (messageStr.includes('🔥 Fire cleared!')) {
                            const clearedSensorId = messageStr.split(' ')[0];
                            console.log('🔥 Fire cleared at:', clearedSensorId);
                            setActiveFireSources(prev => {
                                const newSet = new Set(prev);
                                newSet.delete(clearedSensorId);
                                return newSet;
                            });
                        }
                        return;
                    }

                    // Handle JSON messages
                    if (topic.startsWith('fire/sensors/')) {
                        const sensorId = topic.split('/')[2];
                        const isFireDetected = data.fire_detected || data.status === 'active';
                        
                        console.log(`🔥 Sensor ${sensorId} status:`, isFireDetected ? 'Fire detected' : 'No fire');
                        
                        setActiveFireSources(prev => {
                            const newSet = new Set(prev);
                            if (isFireDetected) {
                                newSet.add(sensorId);
                            } else if (data.status === 'inactive' || data.fire_cleared) {
                                newSet.delete(sensorId);
                            }
                            return newSet;
                        });
                    } else if (topic.startsWith('60flvz9195/')) {
                        // Handle messages from the original model's topic
                        const sensorId = data.sensor_id || data.sensor_name;
                        if (sensorId && (sensorId === '3FS1' || sensorId === '3FS2')) {
                            const isFireDetected = data.status === 'active' || data.fire_detected;
                            console.log(`🔥 Original model sensor ${sensorId} status:`, isFireDetected ? 'Fire detected' : 'No fire');
                            
                            setActiveFireSources(prev => {
                                const newSet = new Set(prev);
                                if (isFireDetected) {
                                    // Add to active fires
                                    newSet.add(sensorId);
                                } else if (data.status === 'inactive' || data.fire_cleared) {
                                    // Only remove when explicitly cleared
                                    newSet.delete(sensorId);
                                }
                                return newSet;
                            });
                        }
                    }
                } catch (error) {
                    console.error('Error processing MQTT message:', error);
                }
            });

            clientRef.current.on('error', (error) => {
                console.error('MQTT Error:', error.message);
                scheduleReconnect();
            });

            clientRef.current.on('close', () => {
                console.log('MQTT connection closed');
                if (clientRef.current.simulationInterval) {
                    clearInterval(clientRef.current.simulationInterval);
                }
                scheduleReconnect();
            });

            clientRef.current.on('offline', () => {
                console.log('MQTT client offline');
                if (clientRef.current.simulationInterval) {
                    clearInterval(clientRef.current.simulationInterval);
                }
                scheduleReconnect();
            });

            clientRef.current.on('reconnect', () => {
                console.log('🔄 MQTT client reconnecting...');
            });

        } catch (error) {
            console.error('Error connecting to MQTT broker:', error.message);
            scheduleReconnect();
        }
    }, [scheduleReconnect]);

    useEffect(() => {
        connectMQTT();

        // Cleanup
        return () => {
            if (reconnectTimeoutRef.current) {
                clearTimeout(reconnectTimeoutRef.current);
            }
            if (clientRef.current) {
                if (clientRef.current.simulationInterval) {
                    clearInterval(clientRef.current.simulationInterval);
                }
                clientRef.current.publish('fire/status', 'offline', { qos: 1, retain: true });
                clientRef.current.end();
            }
        };
    }, [connectMQTT]);

    const evacuationInfo = getEvacuationMessage();

    // Add hasActiveFires check
    const hasActiveFires = useMemo(() => {
        return activeFireSources.size > 0;
    }, [activeFireSources]);

    return (
        <div style={{ 
            minHeight: '100vh', 
            background: '#f7f7f7',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%',
            overflow: 'hidden'
        }}>
            {/* Header */}
            <div style={{ 
                background: '#4096a7', 
                color: '#fff', 
                padding: 'clamp(8px, 1.5vw, 12px) clamp(12px, 2vw, 16px)',
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                width: '100%',
                maxWidth: '100%',
                boxSizing: 'border-box',
                flexWrap: 'wrap',
                gap: 'clamp(6px, 1vw, 8px)'
            }}>
                <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: 'clamp(6px, 1vw, 8px)',
                    flex: '1 1 auto',
                    minWidth: '150px',
                    maxWidth: '100%',
                    justifyContent: 'center',
                    padding: '0 clamp(4px, 1vw, 8px)'
                }}>
                    <img 
                        src={logo10D} 
                        alt="10D Logo" 
                        style={{ 
                            height: 'clamp(24px, 4vw, 32px)', 
                            width: 'clamp(24px, 4vw, 32px)', 
                            objectFit: 'contain', 
                            flexShrink: 0 
                        }} 
                    />
                    <span style={{ 
                        fontSize: 'clamp(16px, 2.5vw, 24px)', 
                        fontWeight: 600, 
                        letterSpacing: '0.5px',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        lineHeight: 1.2
                    }}>
                        10D Office - Third Floor Workstation 3
                    </span>
                </div>
            </div>

            {/* Main Content */}
            <div style={{
                display: 'flex',
                flexDirection: 'row',
                gap: 'clamp(16px, 2vw, 24px)',
                padding: 'clamp(16px, 2vw, 24px)',
                width: '100%',
                maxWidth: '1200px',
                boxSizing: 'border-box',
                flexWrap: 'wrap',
                justifyContent: 'center',
                overflow: 'hidden'
            }}>
                <div style={{ 
                    width: '100%',
                    maxWidth: '780px',
                    height: 'clamp(300px, 50vh, 750px)',
                    minHeight: '300px',
                    maxHeight: '500px',
                    background: '#fff',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    boxShadow: '0 0 20px rgba(0, 0, 0, 0.1)',
                    position: 'relative',
                    flex: '1 1 auto',
                    aspectRatio: '16/9'
                }}>
                    <Canvas 
                        camera={{ 
                            position: [0, 45, 0],
                            fov: 40,
                            near: 0.1,
                            far: 2000,
                            up: [0, 0, -1],
                            zoom: 1.2
                        }}
                        shadows={false}
                        gl={{
                            antialias: true,
                            alpha: true,
                            powerPreference: 'high-performance',
                            stencil: false,
                            depth: true,
                            precision: 'highp'
                        }}
                        dpr={[1, 2]}
                        style={{
                            width: '100%',
                            height: '100%',
                            display: 'block',
                            background: '#fff',
                            touchAction: 'none',
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            overflow: 'hidden'
                        }}
                    >
                        {/* eslint-disable react/no-unknown-property */}
                        <ambientLight intensity={0.9} />
                        <directionalLight
                            position={[0, 50, 0]}
                            intensity={0.8}
                            castShadow={false}
                        />
                        <CameraController onCameraReady={() => {}} />
                        <ThirdFloorModel 
                            fireSource={activeFireSources.size > 0 ? '3FS2' : null}
                            activeFireSources={Array.from(activeFireSources)}
                        />
                        <OrbitControls 
                            enablePan={true}
                            enableZoom={true}
                            enableRotate={true}
                            minDistance={15}
                            maxDistance={80}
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
                            enableSmoothing={true}
                            smoothTime={0.3}
                            maxPanBox={{
                                minX: -8,
                                maxX: 8,
                                minY: -8,
                                maxY: 8,
                                minZ: -8,
                                maxZ: 8
                            }}
                            panningMode="horizontal"
                            enablePanning={true}
                            panningInertia={true}
                            panningInertiaFactor={0.9}
                            rotateSpeed={0.3}
                        />
                        {/* eslint-enable react/no-unknown-property */}
                    </Canvas>
                </div>

                {/* Right Panel */}
                <div className={styles.rightPanel}>
                    {/* Fire Status Section */}
                    <div className={`${styles.fireStatus} ${hasActiveFires ? styles.fireStatus__active : styles.fireStatus__inactive}`}>
                        <h3 className={styles.fireStatus__title} style={{
                            fontSize: '1.5em',
                            fontWeight: 'bold',
                            color: '#ff0000',
                            textAlign: 'center',
                            marginBottom: '15px',
                            textShadow: '1px 1px 2px rgba(0,0,0,0.2)'
                        }}>
                            {hasActiveFires ? evacuationInfo?.title : 'No Active Fires'}
                        </h3>
                        {hasActiveFires && evacuationInfo && (
                            <>
                                <div className={styles.fireStatus__message} style={{
                                    fontSize: '1.2em',
                                    fontWeight: 'bold',
                                    color: '#ff0000',
                                    backgroundColor: '#fff3f3',
                                    padding: '15px',
                                    borderRadius: '8px',
                                    border: '2px solid #ff0000',
                                    marginBottom: '10px',
                                    whiteSpace: 'pre-line',
                                    textAlign: 'center',
                                    lineHeight: '1.6'
                                }}>
                                    {evacuationInfo.message.split('\n').map((line, index) => {
                                        if (line.includes('SHORTEST EXIT ROUTE') || line.includes('FOLLOW HIGHLIGHTED PATH')) {
                                            return (
                                                <div key={index} style={{ color: '#008000', marginTop: '10px' }}>
                                                    {line}
                                                </div>
                                            );
                                        }
                                        return <div key={index}>{line}</div>;
                                    })}
                                </div>
                            </>
                        )}
                    </div>

                    {/* Fire Staircase Section */}
                    <div className={styles.rightPanel__section}>
                        <h3 className={styles.rightPanel__title}>
                            Fire Staircase from the Third Floor
                        </h3>
                        <div className={`${styles.rightPanel__imgContainer} ${hasActiveFires ? styles.visible : styles.hidden}`}>
                            <img
                                src={StaircaseImg}
                                alt="Fire Staircase from the Third Floor"
                                className={styles.rightPanel__img}
                            />
                        </div>
                        {!hasActiveFires && (
                            <div className={`${styles.rightPanel__placeholder} ${styles.visible}`}>
                                <div className={styles.rightPanel__placeholderIcon}>📋</div>
                                <div className={styles.rightPanel__placeholderText}>
                                    Fire staircase view will be displayed when a fire is detected.
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default ThirdFloorWorkStation3; 