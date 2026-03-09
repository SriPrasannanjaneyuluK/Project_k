import React, { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import ThirdFloorModel from '../components/ThirdFloorModel';
import TopDownCameraController from '../components/TopDownCameraController';
import ConstrainedOrbitControls from '../components/ConstrainedOrbitControls';
import { useMQTTSensors } from '../hooks/useMQTTSensors';
import { getEvacuationMessage } from '../utils/evacuationMessages';
import logo10D from '../assets/logos/10D.png';
import StaircaseImg from '../images/StraiCaseViewFrom3rdFloor.png';
import styles from './ThirdFloorPage.module.css';

function ThirdFloorWorkStation3() {
    const { activeFireSources } = useMQTTSensors({
        clientIdPrefix: 'fireescape_thirdfloor_ws3',
        enableSimulation: true
    });

    const evacuationInfo = useMemo(
        () => getEvacuationMessage(activeFireSources, 'workstation'),
        [activeFireSources]
    );

    const hasActiveFires = activeFireSources.size > 0;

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
            <div
                className={styles.pageHeader}
                style={{
                    background: '#4096a7',
                    color: '#fff',
                    padding: 'clamp(8px, 1.5vw, 12px) clamp(12px, 2vw, 16px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-start',
                    width: '100%',
                    maxWidth: '100%',
                    boxSizing: 'border-box',
                    flexWrap: 'wrap',
                    gap: 'clamp(6px, 1vw, 8px)'
                }}
            >
                <div
                    className={styles.pageHeader__logoWrap}
                    style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}
                >
                    <img
                        src={logo10D}
                        alt="10D Logo"
                        className={styles.pageHeader__logo}
                        style={{
                            height: 'clamp(56px, 6vw, 80px)',
                            width: 'clamp(56px, 6vw, 80px)',
                            minWidth: 56,
                            minHeight: 56,
                            objectFit: 'contain',
                            flexShrink: 0
                        }}
                    />
                </div>
                <span
                    className={styles.pageHeader__title}
                    style={{
                        fontSize: 'clamp(16px, 2.5vw, 24px)',
                        fontWeight: 600,
                        letterSpacing: '0.5px',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        lineHeight: 1.2
                    }}
                >
                    10D Office - 3rd floor Workstation 3
                </span>
            </div>

            {/* Main Content */}
            <div className={styles.contentLayout}>
                <div className={styles.contentLayout__canvas}>
                    <Canvas
                        camera={{ position: [0, 40, 0], fov: 35, near: 0.1, far: 3000 }}
                        shadows={false}
                        gl={{
                            antialias: true, alpha: true,
                            powerPreference: 'high-performance',
                            stencil: false, depth: true, precision: 'highp'
                        }}
                        dpr={[1, 2]}
                        style={{
                            width: '100%', height: '100%', display: 'block',
                            background: '#fff', touchAction: 'none',
                            position: 'absolute', top: 0, left: 0, overflow: 'hidden'
                        }}
                    >
                        {/* eslint-disable react/no-unknown-property */}
                        <ambientLight intensity={0.9} />
                        <directionalLight position={[0, 50, 0]} intensity={0.8} castShadow={false} />
                        <TopDownCameraController />
                        <ThirdFloorModel
                            fireSource={hasActiveFires ? '3FS2' : null}
                            activeFireSources={Array.from(activeFireSources)}
                        />
                        <ConstrainedOrbitControls />
                        {/* eslint-enable react/no-unknown-property */}
                    </Canvas>
                </div>

                {/* Right Panel */}
                <div className={styles.rightPanel}>
                    {/* Fire Status Card */}
                    <div className={`${styles.fireStatus} ${hasActiveFires ? styles.fireStatus__active : styles.fireStatus__inactive}`}>
                        <h3 className={styles.fireStatus__title}>
                            {hasActiveFires ? evacuationInfo?.title : 'No Active Fires'}
                        </h3>
                        {hasActiveFires && evacuationInfo && (
                            <>
                                <div className={styles.fireStatus__divider} />
                                <div className={styles.fireStatus__locationBadge}>
                                    <span className={styles.fireStatus__locationIcon}>🔥</span>
                                    <div>
                                        <div className={styles.fireStatus__locationLabel}>Fire Location</div>
                                        <div className={styles.fireStatus__locationValue}>{evacuationInfo.fireLocations.join(', ')}</div>
                                    </div>
                                </div>
                                <div className={styles.fireStatus__actionBadge}>
                                    <span className={styles.fireStatus__actionIcon}>→</span>
                                    <div className={styles.fireStatus__actionText}>Follow the Evacuation Route Shown on the Model</div>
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
