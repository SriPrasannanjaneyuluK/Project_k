import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { useGLTF, OrbitControls } from '@react-three/drei';
import PropTypes from 'prop-types';
import ModelScene, { sensorConfig } from '../components/ModelScene';
import CameraController from '../components/CameraController';
import FireSensorHandler from '../components/FireSensorHandler';
import FireEffect from '../components/FireEffect';
import EvacuationRoute from '../components/EvacuationRoute';
import About from '../components/About';
import ContactUs from '../components/ContactUs';
import logo10D from '../assets/logos/10D.ico';
import TopViewImg from '../images/3rdFloorTopView.png';
import StaircaseImg from '../images/StraiCaseViewFrom3rdFloor.png';
import * as THREE from 'three';
import styles from './HomePage.module.css';

// Fire extinguisher configuration
const fireExtinguishers = ['3FFE1', '3FFE2', '3FFE3'];

// Component to load and display the 3D model
function ThirdFloorModel({ fireSource, activeFireSources }) {
    const { scene: originalScene } = useGLTF('/model/10DOffice3rdFloor.glb');
    const [blinkState, setBlinkState] = useState(false);
    const [activeFires, setActiveFires] = useState([]);
    const [fireEquipment, setFireEquipment] = useState([]);
    const [firePositions, setFirePositions] = useState({});

    // Create a processed scene using useMemo to avoid recreating on every render
    const processedScene = useMemo(() => {
        const scene = originalScene.clone();
        const equipment = [];
        const positions = {};
        
        // Process all meshes and materials
        scene.traverse((child) => {
            if (child.isMesh) {
                // Make path objects visible but initially transparent
                if (child.name.startsWith('3FR') || child.name.startsWith('3FMR') || child.name.startsWith('STR')) {
                    child.visible = true;
                    child.material = new THREE.MeshStandardMaterial({
                        transparent: true,
                        opacity: 0,
                        depthWrite: false
                    });
                    return;
                }

                // Store fire positions
                if (child.name.startsWith('FIRE')) {
                    const position = new THREE.Vector3();
                    child.getWorldPosition(position);
                    positions[child.name] = position;
                }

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

        setFirePositions(positions);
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

    // Handle fire source changes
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
            <primitive object={processedScene} />
            {activeFires.map((fireLocation, index) => {
                const position = firePositions[fireLocation];
                return position ? (
                    <FireEffect 
                        key={`${fireLocation}-${index}`} 
                        position={position}
                        scale={1}
                    />
                ) : null;
            })}
            {/* Add EvacuationRoute to show and highlight all paths when fire is detected */}
            {fireSource && (
                <EvacuationRoute 
                    fireSource={activeFireSources}
                    showAllRoutes={true}
                    highlightAllPaths={true}
                    forceShowPaths={true}
                />
            )}
        </>
    );
}

ThirdFloorModel.propTypes = {
    fireSource: PropTypes.bool.isRequired,
    activeFireSources: PropTypes.arrayOf(PropTypes.string).isRequired
};

function HomePage() {
    const [fireSources, setFireSources] = useState([]);
    const [cameraTarget, setCameraTarget] = useState({
        position: null,
        lookAt: null
    });
    const [currentFireIndex, setCurrentFireIndex] = useState(0);
    const [showAllFireLocations, setShowAllFireLocations] = useState(false);
    const [showAbout, setShowAbout] = useState(false);
    const [showContactUs, setShowContactUs] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isInfoPanelOpen, setIsInfoPanelOpen] = useState(false);
    const [isRightPanelOpen, setIsRightPanelOpen] = useState(false);
    const [activeWindow, setActiveWindow] = useState(null);
    const [moveCamera, setMoveCamera] = useState(null);
    const [showFloorPlan, setShowFloorPlan] = useState(false);

    // Function to get sensor-specific information
    const getSensorInfo = (sensorId) => {
        switch(sensorId) {
            case '3FS1':
                return {
                    location: '3rd Floor – Conference Room',
                    direction: 'southeast (SE)',
                    description: 'Conference Room'
                };
            case '3FS2':
                return {
                    location: '3rd Floor – Workstation 3',
                    direction: 'northwest (NW)',
                    description: 'Workstation 3'
                };
            default:
                return null;
        }
    };

    // Common floor information
    const floorInfo = {
        refugeArea: 'No refuge area available on this floor',
        fireExits: 'One fire exit available in the building',
        staircaseLocation: 'Staircase entry point is located in the southwest (SW) corner'
    };

    const handleSensorClick = useCallback((sensorId) => {
        setFireSources(prev => {
            const newSources = prev.includes(sensorId)
                ? prev.filter(id => id !== sensorId)
                : [...prev, sensorId];
            
            // Reset current fire index when sources change
            setCurrentFireIndex(0);
            
            // If this is a new fire source, update camera to look at it
            if (!prev.includes(sensorId)) {
                const fireLocation = getFireLocation(sensorId);
                if (fireLocation) {
                    const firePos = new THREE.Vector3();
                    fireLocation.getWorldPosition(firePos);
                    const cameraPos = firePos.clone().add(new THREE.Vector3(0, 1.7, -1.5));
                    setCameraTarget({ position: cameraPos, lookAt: firePos });
                }
            }
            
            return newSources;
        });
    }, []);

    // Function to get fire location from sensor ID
    const getFireLocation = useCallback((sensorId) => {
        const config = sensorConfig[sensorId];
        if (config && config.fireLocations && config.fireLocations.length > 0) {
            const scene = document.querySelector('canvas')?.__r3f?.scene;
            if (scene) {
                return scene.getObjectByName(config.fireLocations[0]);
            }
        }
        return null;
    }, []);

    // Function to cycle through fire locations
    const cycleFireLocation = useCallback(() => {
        if (fireSources.length > 1) {
            setCurrentFireIndex(prev => (prev + 1) % fireSources.length);
        }
    }, [fireSources.length]);

    // Effect to update camera when current fire index changes
    useEffect(() => {
        if (fireSources.length > 0) {
            const currentSensor = fireSources[currentFireIndex];
            const fireLocation = getFireLocation(currentSensor);
            if (fireLocation) {
                const firePos = new THREE.Vector3();
                fireLocation.getWorldPosition(firePos);
                const cameraPos = firePos.clone().add(new THREE.Vector3(0, 1.7, -1.5));
                setCameraTarget({ position: cameraPos, lookAt: firePos });
            }
        }
    }, [currentFireIndex, fireSources, getFireLocation]);

    const handleCameraTarget = useCallback((position, lookAt) => {
        setCameraTarget({ position, lookAt });
    }, []);

    // Add function to handle showing all fire locations
    const handleShowAllFireLocations = useCallback(() => {
        if (fireSources.length > 1) {
            setShowAllFireLocations(prev => !prev);
            if (!showAllFireLocations) {
                // Set camera to a higher position to show all fires
                const overviewPosition = new THREE.Vector3(0, 15, -40);
                const overviewTarget = new THREE.Vector3(0, 8, 0);
                handleCameraTarget(overviewPosition, overviewTarget);
            } else {
                // Return to the current fire location view
                const currentSensor = fireSources[currentFireIndex];
                const fireLocation = getFireLocation(currentSensor);
                if (fireLocation) {
                    const firePos = new THREE.Vector3();
                    fireLocation.getWorldPosition(firePos);
                    const cameraPos = firePos.clone().add(new THREE.Vector3(0, 1.7, -1.5));
                    setCameraTarget({ position: cameraPos, lookAt: firePos });
                }
            }
        }
    }, [fireSources, currentFireIndex, showAllFireLocations, handleCameraTarget, getFireLocation]);

    // Close mobile menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (isMobileMenuOpen && !event.target.closest(`.${styles.header}`)) {
                setIsMobileMenuOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isMobileMenuOpen]);

    // Close mobile menu when window is resized to desktop size
    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth > 600) {
                setIsMobileMenuOpen(false);
            }
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Function to handle window activation (only for modals)
    const handleWindowActivate = (windowName) => {
        if (windowName === 'about' || windowName === 'contact') {
            setActiveWindow(windowName);
        }
    };

    // Function to handle window deactivation
    const handleWindowDeactivate = () => {
        setActiveWindow(null);
    };

    // Add function to handle reset view
    const handleResetView = useCallback(() => {
        const defaultView = {
            position: new THREE.Vector3(0, 8, -35),
            target: new THREE.Vector3(0, 8, 0)
        };
        handleCameraTarget(defaultView.position, defaultView.target);
        // Don't reset showAllFireLocations state to maintain fire animations
    }, [handleCameraTarget]);

    // Add function to check if any fires are active
    const hasActiveFires = useMemo(() => {
        return fireSources.length > 0;
    }, [fireSources]);

    // Update getEvacuationMessage to handle multiple fires
    const getEvacuationMessage = useCallback(() => {
        if (fireSources.length === 0) return null;
        
        const locations = fireSources.map(source => {
            if (source === '3FS1') return 'Third Floor Conference Room';
            if (source === '3FS2') return 'Third Floor Workstation 3';
            return source;
        });

        return {
            title: fireSources.length > 1 ? 'Multiple Fire Alerts' : 'Fire Alert',
            message: `Fire detected in ${locations.join(' and ')}. Please follow the highlighted escape path to exit safely.`,
            location: locations.join(' and '),
            severity: 'high'
        };
    }, [fireSources]);

    return (
        <div style={{ minHeight: '100vh', background: '#f7f7f7' }}>
            {/* Header */}
            <div className={styles.header}>
                <div className={styles.header__brand}>
                    <img src={logo10D} alt="10D Logo" className={styles.header__logo} />
                    <span className={styles.header__title}>10D Fire Escape Route Provider</span>
                </div>
                
                {/* Desktop Navigation */}
                <div className={styles.header__nav}>
                    <span 
                        onClick={() => setShowAbout(true)}
                        className={styles.header__navItem}
                    >
                        About
                    </span>
                    <span 
                        onClick={() => setShowContactUs(true)}
                        className={styles.header__navItem}
                    >
                        Contact Us
                    </span>
                </div>

                {/* Mobile Menu Toggle Button */}
                <button 
                    className={styles.header__menuToggle}
                    onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                    aria-label="Toggle menu"
                >
                    {isMobileMenuOpen ? '✕' : '☰'}
                </button>

                {/* Mobile Navigation Menu */}
                <div className={`${styles.header__mobileNav} ${isMobileMenuOpen ? styles.open : ''}`}>
                    <div 
                        className={styles.header__mobileNavItem}
                        onClick={() => {
                            setShowAbout(true);
                            setIsMobileMenuOpen(false);
                        }}
                    >
                        About
                    </div>
                    <div 
                        className={styles.header__mobileNavItem}
                        onClick={() => {
                            setShowContactUs(true);
                            setIsMobileMenuOpen(false);
                        }}
                    >
                        Contact Us
                    </div>
                </div>
            </div>
            {/* Main Layout */}
            <div className={styles.layout}>
                {/* Model Area */}
                <div className={styles.modelArea}>
                    {/* Minimized Info Panel Button */}
                    <div 
                        className={styles.infoPanel__minimized}
                        onClick={() => setIsInfoPanelOpen(true)}
                    >
                        <div className={styles.infoPanel__minimizedText}>
                            <span role="img" aria-label="fire">🔥</span>
                            {fireSources.length > 0 ? 'ACTIVE FIRE DETECTED' : 'NO ACTIVE FIRE'}
                            {fireSources.length > 1 && ` (${fireSources.length})`}
                        </div>
                    </div>

                    {/* Fire Information Panel */}
                    <div 
                        className={`${styles.infoPanel} ${isInfoPanelOpen ? styles.open : ''}`}
                        style={{
                            background: 'rgba(255, 255, 255, 0.85)',
                            backdropFilter: 'blur(10px)',
                            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
                        }}
                    >
                        <div className={styles.infoPanel__header}>
                            <h2 className={styles.infoPanel__title}>FIRE EMERGENCY INFORMATION</h2>
                            <button 
                                className={styles.infoPanel__closeButton}
                                onClick={() => setIsInfoPanelOpen(false)}
                                aria-label="Close fire information panel"
                            />
                        </div>

                        <div className={`${styles.infoPanel__content} ${isInfoPanelOpen ? styles.open : ''}`}>
                            {/* Status Section */}
                            <div style={{
                                background: fireSources.length > 0 ? 'rgba(255, 243, 243, 0.4)' : 'rgba(243, 255, 243, 0.4)',
                                padding: 12,
                                borderRadius: 6,
                                border: `1px solid ${fireSources.length > 0 ? 'rgba(255, 205, 210, 0.3)' : 'rgba(200, 230, 201, 0.3)'}`
                            }}>
                                <div style={{ 
                                    fontSize: 16, 
                                    fontWeight: 600,
                                    color: fireSources.length > 0 ? '#d32f2f' : '#2e7d32',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 8
                                }}>
                                    {fireSources.length > 0 ? 'ACTIVE FIRE DETECTED' : 'NO ACTIVE FIRE'}
                                    {fireSources.length > 1 && ` (${fireSources.length} LOCATIONS)`}
                                </div>
                            </div>

                            {/* Sensor Information */}
                            {fireSources.length > 0 && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                                    {fireSources.map((sensorId, index) => {
                                        const info = getSensorInfo(sensorId);
                                        if (!info) return null;
                                        
                                        return (
                                            <div key={sensorId} style={{
                                                background: 'rgba(255, 255, 255, 0.4)',
                                                padding: 12,
                                                borderRadius: 6,
                                                border: '1px solid rgba(224, 224, 224, 0.3)',
                                                boxShadow: '0 2px 4px rgba(0,0,0,0.03)'
                                            }}>
                                                <div style={{ 
                                                    fontSize: 15, 
                                                    fontWeight: 600, 
                                                    color: '#d32f2f',
                                                    marginBottom: 8,
                                                    borderBottom: '1px solid rgba(255, 235, 238, 0.3)',
                                                    paddingBottom: 6
                                                }}>
                                                    FIRE LOCATION {fireSources.length > 1 ? `#${index + 1}` : ''}
                                                </div>
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                                    <div style={{ 
                                                        fontSize: 15, 
                                                        fontWeight: 500,
                                                        color: '#424242'
                                                    }}>
                                                        {info.location}
                                                    </div>
                                                    <div style={{ 
                                                        fontSize: 14, 
                                                        color: '#424242',
                                                        fontWeight: 500,
                                                        background: 'rgba(245, 245, 245, 0.4)',
                                                        padding: '6px 8px',
                                                        borderRadius: 4
                                                    }}>
                                                        {info.description} is located in the {info.direction.toUpperCase()} corner
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {/* Evacuation Information - Only show when fire is detected */}
                            {fireSources.length > 0 && (
                                <div style={{
                                    background: 'rgba(248, 249, 250, 0.4)',
                                    padding: 12,
                                    borderRadius: 6,
                                    border: '1px solid rgba(233, 236, 239, 0.3)'
                                }}>
                                    <div style={{ 
                                        fontSize: 15, 
                                        fontWeight: 600, 
                                        color: '#1976d2',
                                        marginBottom: 8,
                                        borderBottom: '1px solid rgba(227, 242, 253, 0.3)',
                                        paddingBottom: 6
                                    }}>
                                        EVACUATION INFORMATION
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                        <div style={{ 
                                            fontSize: 14, 
                                            color: '#d32f2f',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 8,
                                            fontWeight: 500,
                                            background: 'rgba(255, 243, 243, 0.3)',
                                            padding: '6px 8px',
                                            borderRadius: 4
                                        }}>
                                            {floorInfo.refugeArea}
                                        </div>
                                        <div style={{ 
                                            fontSize: 14, 
                                            color: '#2e7d32',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 8,
                                            fontWeight: 500,
                                            background: 'rgba(243, 255, 243, 0.3)',
                                            padding: '6px 8px',
                                            borderRadius: 4
                                        }}>
                                            {floorInfo.fireExits}
                                        </div>
                                        <div style={{ 
                                            fontSize: 14, 
                                            color: '#1976d2',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 8,
                                            fontWeight: 500,
                                            background: 'rgba(227, 242, 253, 0.3)',
                                            padding: '6px 8px',
                                            borderRadius: 4
                                        }}>
                                            Stair Case Entry Point: Located in the South side of the building
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* 3D Model Canvas */}
                    <div className={styles.canvasContainer}>
                    {/* eslint-disable react/no-unknown-property */}
                        <Canvas shadows camera={{ position: [0, 10, -20], fov: 50 }} style={{ width: '100%', height: '100%' }}>
                        <ambientLight intensity={0.5} />
                        <directionalLight
                            position={[10, 10, 5]}
                            intensity={1}
                            castShadow
                            shadowMapSize={{ width: 2048, height: 2048 }}
                            shadowCameraNear={1}
                            shadowCameraFar={100}
                            shadowCameraLeft={-10}
                            shadowCameraRight={10}
                            shadowCameraTop={10}
                            shadowCameraBottom={-10}
                        />
                        <ModelScene 
                                fireSource={showAllFireLocations ? fireSources : fireSources[currentFireIndex]}
                            setCameraTarget={handleCameraTarget}
                                showAllFireLocations={showAllFireLocations}
                        />
                        <CameraController
                            targetCameraPosition={cameraTarget.position}
                            targetLookAt={cameraTarget.lookAt}
                        />
                    </Canvas>
                    {/* eslint-enable react/no-unknown-property */}
                        
                        {/* Control buttons outside of Canvas */}
                        <div className={styles.controlButtons}>
                            {/* Reset View Button - Always visible */}
                            <button
                                onClick={handleResetView}
                                className={styles.controlButton}
                            >
                                <span role="img" aria-label="reset">↺</span> Return to Overview
                            </button>
                            
                            {/* Show All Fire Locations Button */}
                            {fireSources.length > 1 && (
                                <button
                                    onClick={handleShowAllFireLocations}
                                    className={styles.controlButton}
                                    style={{
                                        background: showAllFireLocations ? 'rgba(255, 243, 243, 0.9)' : undefined,
                                        color: showAllFireLocations ? '#d32f2f' : undefined
                                    }}
                                >
                                    <span role="img" aria-label="show-all">👁️</span> {showAllFireLocations ? 'Show Single Fire' : 'Show All Fires'}
                                </button>
                            )}
                            
                            {/* Cycle Fire Locations Button - Only show when not in show all fires mode */}
                            {fireSources.length > 1 && !showAllFireLocations && (
                                <button
                                    onClick={cycleFireLocation}
                                    className={styles.controlButton}
                                >
                                    <span role="img" aria-label="cycle">↻</span> Next Fire Location ({currentFireIndex + 1}/{fireSources.length})
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Right Panel Toggle Button */}
                    <button 
                        className={styles.rightPanel__toggle}
                        onClick={() => setIsRightPanelOpen(!isRightPanelOpen)}
                        aria-label={isRightPanelOpen ? "Hide floor plans" : "Show floor plans"}
                    >
                        <span className={`${styles.rightPanel__toggleIcon} ${isRightPanelOpen ? styles.open : ''}`}>
                            {isRightPanelOpen ? '✕' : '📋'}
                        </span>
                    </button>
                </div>

                {/* Right Panel */}
                <div className={styles.rightPanel}>
                    <div className={styles.rightPanel__sectionsContainer}>
                        {/* Floor Plan Section */}
                        <div className={styles.rightPanel__section}>
                            <div className={styles.rightPanel__header}>
                                <h3 className={styles.rightPanel__title}>Floor Plan Of The Fire Detected Location</h3>
                                {hasActiveFires && (
                                    <button 
                                        className={styles.viewButton}
                                        onClick={() => setShowFloorPlan(!showFloorPlan)}
                                    >
                                        {showFloorPlan ? 'Hide 2D Views' : '2D Views'}
                                    </button>
                                )}
                            </div>
                            
                            {hasActiveFires && showFloorPlan && (
                                <div className={`${styles.rightPanel__imgContainer} ${styles.visible}`}>
                                    <img
                                        src={TopViewImg}
                                        alt="Floor Plan"
                                        className={styles.rightPanel__img}
                                    />
                                </div>
                            )}
                        </div>

                        {/* Fire Staircase View Section */}
                        <div className={styles.rightPanel__section}>
                            <h3 className={styles.rightPanel__title}>Fire Staircase View</h3>
                            {hasActiveFires && (
                                <div className={`${styles.rightPanel__imgContainer} ${styles.visible}`}>
                                    <img
                                        src={StaircaseImg}
                                        alt="Fire Staircase View"
                                        className={styles.rightPanel__img}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Add new container for the 3D models */}
            <div className={styles.modelContainer}>
                {/* Left Container - Model or Placeholder */}
                <div className={styles.modelContainerLeft}>
                    <div className={styles.modelTitle}>
                        {hasActiveFires ? 'Fire Detected Floor Top View' : 'Fire Detection System'}
                    </div>
                    <div className={styles.modelWrapper}>
                        {hasActiveFires ? (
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
                                {/* eslint-disable-next-line react/no-unknown-property */}
                                <ambientLight intensity={0.9} />
                                {/* eslint-disable-next-line react/no-unknown-property */}
                                <directionalLight position={[0, 50, 0]} intensity={0.8} />
                                <ThirdFloorModel 
                                    fireSource={hasActiveFires}
                                    activeFireSources={fireSources}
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
                            </Canvas>
                        ) : (
                            <div className={styles.modelPlaceholder}>

                                <div className={styles.modelPlaceholderTitle}>No Active Fire Detected</div>
                                <div className={styles.modelPlaceholderText}>
                                    The fire detected floor top view will be displayed here when a fire is detected. 
                                    The model will show evacuation routes and real-time fire status.
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Container - Empty for now */}
                <div className={styles.modelContainerRight}>
                    <div className={styles.modelTitle}>Alternative View</div>
                    <div className={styles.modelWrapper}>
                        {/* Empty container for future use */}
                    </div>
                </div>
            </div>

            {/* Modal Components */}
            {showAbout && (
                <div 
                    className={`${styles.modal} ${activeWindow === 'about' ? styles.active : ''}`}
                    onClick={() => handleWindowActivate('about')}
                >
                    <div className={styles.modal__content} onClick={e => e.stopPropagation()}>
                        <About onClose={() => {
                            setShowAbout(false);
                            handleWindowDeactivate();
                        }} />
                    </div>
                </div>
            )}

            {showContactUs && (
                <div 
                    className={`${styles.modal} ${activeWindow === 'contact' ? styles.active : ''}`}
                    onClick={() => handleWindowActivate('contact')}
                >
                    <div className={styles.modal__content} onClick={e => e.stopPropagation()}>
                        <ContactUs onClose={() => {
                            setShowContactUs(false);
                            handleWindowDeactivate();
                        }} />
                    </div>
                </div>
            )}

            {/* FireSensorHandler */}
            <FireSensorHandler onSensorTriggered={handleSensorClick} />
        </div>
    );
}

export default HomePage; 