import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import ArrowHighlighter from './ArrowHighlighter';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

const EvacuationRoute = ({ 
    fireSource, 
    showAllRoutes = false, 
    highlightAllPaths = false,
    forceShowPaths = false,
    isMainModel = false  // This prop is no longer used to control animation
}) => {
    const { scene } = useThree();
    const [activePath, setActivePath] = useState(null);

    // Define the complete paths for each sensor with total arrow counts
    const routeConfig = {
        '3FS1': {
            firstPath: { path: '3FR1A', count: 10, startIndex: 0 },    // First path from sensor to main path
            mainRoute: { path: '3FMR1A', count: 2, startIndex: 10 },    // Main route arrows (shared)
            staircaseRoute: { path: 'STR1A', count: 42, startIndex: 12 }  // Staircase route arrows (shared)
        },
        '3FS2': {
            firstPath: { path: '3FR2A', count: 10, startIndex: 0 },    // First path from sensor to main path
            mainRoute: { path: '3FMR1A', count: 2, startIndex: 10 },    // Using same main route as 3FS1
            staircaseRoute: { path: 'STR1A', count: 42, startIndex: 12 }  // Using same staircase route as 3FS1
        }
    };

    // Update path visibility and highlighting
    useEffect(() => {
        const updatePathVisibility = (path, count, shouldShow, shouldHighlight = false, pathType = 'first') => {
            // Define colors for different path types
            const pathColors = {
                first: {
                    color: '#ff0000',  // Red for first path
                    emissiveIntensity: 0.5
                },
                main: {
                    color: '#ff8c00',  // Orange for main route
                    emissiveIntensity: 0.5
                },
                staircase: {
                    color: '#00ff00',  // Green for staircase route
                    emissiveIntensity: 0.5
                }
            };

            // Determine which color to use based on path type
            const getPathType = (pathName) => {
                if (pathName.startsWith('3FR1A') || pathName.startsWith('3FR2A')) return 'first';
                if (pathName.startsWith('3FMR1A')) return 'main';
                if (pathName.startsWith('STR1A')) return 'staircase';
                return 'first'; // default
            };

            for (let i = 1; i <= count; i++) {
                const arrowName = `${path}${i}`;
                // Skip arrows 3FR3A1 to 3FR3A9
                if (arrowName.startsWith('3FR3A') && parseInt(arrowName.slice(5)) <= 9) {
                    const arrow = scene.getObjectByName(arrowName);
                    if (arrow) {
                        arrow.traverse((child) => {
                            if (child.isMesh) {
                                child.material = new THREE.MeshStandardMaterial({
                                    visible: false,  // Always hide these arrows
                                    transparent: true,
                                    opacity: 0,
                                    color: new THREE.Color('#ff6666'),
                                    emissive: new THREE.Color('#ff6666'),
                                    emissiveIntensity: 0.2
                                });
                            }
                        });
                    }
                    continue;  // Skip to next arrow
                }

                const arrow = scene.getObjectByName(arrowName);
                if (arrow) {
                    const pathType = getPathType(arrowName);
                    const { color, emissiveIntensity } = pathColors[pathType];
                    
                    arrow.traverse((child) => {
                        if (child.isMesh) {
                            child.material = new THREE.MeshStandardMaterial({
                                visible: shouldShow,
                                transparent: true,
                                opacity: shouldShow ? 0.8 : 0,
                                color: new THREE.Color(color),
                                emissive: new THREE.Color(color),
                                emissiveIntensity: emissiveIntensity
                            });
                        }
                    });
                }
            }
        };

        // If forceShowPaths is true, show and highlight both paths
        if (forceShowPaths) {
            // Show and highlight both first paths
            updatePathVisibility('3FR1A', 10, true, true, 'first');
            updatePathVisibility('3FR2A', 10, true, true, 'first');
            updatePathVisibility('3FR3A', 10, true, true, 'first');  // Will hide 1-9
            // Show and highlight shared routes
            updatePathVisibility('3FMR1A', 2, true, true, 'main');
            updatePathVisibility('STR1A', 42, true, true, 'staircase');
        } else if (fireSource) {
            const config = routeConfig[fireSource];
            if (config) {
                // Show and highlight paths based on fire source
                updatePathVisibility('3FR1A', 10, fireSource === '3FS1', highlightAllPaths, 'first');
                updatePathVisibility('3FR2A', 10, fireSource === '3FS2', highlightAllPaths, 'first');
                updatePathVisibility('3FR3A', 10, true, highlightAllPaths, 'first');  // Will hide 1-9
                updatePathVisibility('3FMR1A', 2, true, highlightAllPaths, 'main');
                updatePathVisibility('STR1A', 42, true, highlightAllPaths, 'staircase');
            }
        } else {
            // Hide all paths if no fire source and not forced
            updatePathVisibility('3FR1A', 10, false, false, 'first');
            updatePathVisibility('3FR2A', 10, false, false, 'first');
            updatePathVisibility('3FR3A', 10, false, false, 'first');  // Will hide 1-9
            updatePathVisibility('3FMR1A', 2, false, false, 'main');
            updatePathVisibility('STR1A', 42, false, false, 'staircase');
        }

        // Cleanup function
        return () => {
            if (!forceShowPaths) {
                // Reset all paths to visible when component unmounts, except 3FR3A1-9
                updatePathVisibility('3FR1A', 10, true, false, 'first');
                updatePathVisibility('3FR2A', 10, true, false, 'first');
                updatePathVisibility('3FR3A', 10, true, false, 'first');  // Will hide 1-9
                updatePathVisibility('3FMR1A', 2, true, false, 'main');
                updatePathVisibility('STR1A', 42, true, false, 'staircase');
            }
        };
    }, [scene, fireSource, highlightAllPaths, forceShowPaths]);

    // Always use animation for all models
    useEffect(() => {
        if (!fireSource && !forceShowPaths) {
            setActivePath(null);
            return;
        }

        // For forced paths, use both paths' configurations
        const configs = forceShowPaths ? ['3FS1', '3FS2'] : [fireSource];
        if (!configs.length) return;

        // Calculate total number of arrows in the complete path (using first config as base)
        const baseConfig = routeConfig[configs[0]];
        const totalArrows = baseConfig.firstPath.count + baseConfig.mainRoute.count + baseConfig.staircaseRoute.count;

        // Start with first path
        setActivePath({
            totalArrows,
            currentIndex: 0,
            isActive: true
        });

        // Set up interval to progress through all arrows in an infinite loop
        const interval = setInterval(() => {
            setActivePath(prev => {
                if (!prev) return null;
                const newIndex = (prev.currentIndex + 1) % totalArrows;
                return {
                    ...prev,
                    currentIndex: newIndex
                };
            });
        }, 100); // Faster updates for smoother movement

        return () => {
            clearInterval(interval);
        };
    }, [fireSource, forceShowPaths]);

    if ((!fireSource && !forceShowPaths) || (!activePath)) return null;

    // For forced paths, render both paths
    const configs = forceShowPaths ? ['3FS1', '3FS2'] : [fireSource];

    return (
        <>
            {configs.map((source, index) => {
                const config = routeConfig[source];
                return (
                    <React.Fragment key={source}>
                        {/* First Path */}
                        <ArrowHighlighter 
                            path={config.firstPath.path}
                            count={config.firstPath.count}
                            isActive={activePath?.isActive}
                            currentIndex={activePath?.currentIndex}
                            startIndex={config.firstPath.startIndex}
                            totalArrows={activePath?.totalArrows}
                            highlightAll={highlightAllPaths || forceShowPaths}
                        />
                        {/* Main Route (Shared) */}
                        {index === 0 && ( // Only render shared routes once
                            <>
                                <ArrowHighlighter 
                                    path={config.mainRoute.path}
                                    count={config.mainRoute.count}
                                    isActive={activePath?.isActive}
                                    currentIndex={activePath?.currentIndex}
                                    startIndex={config.mainRoute.startIndex}
                                    totalArrows={activePath?.totalArrows}
                                    highlightAll={highlightAllPaths || forceShowPaths}
                                />
                                {/* Staircase Route (Shared) */}
                                <ArrowHighlighter 
                                    path={config.staircaseRoute.path}
                                    count={config.staircaseRoute.count}
                                    isActive={activePath?.isActive}
                                    currentIndex={activePath?.currentIndex}
                                    startIndex={config.staircaseRoute.startIndex}
                                    totalArrows={activePath?.totalArrows}
                                    highlightAll={highlightAllPaths || forceShowPaths}
                                />
                            </>
                        )}
                    </React.Fragment>
                );
            })}
        </>
    );
};

EvacuationRoute.propTypes = {
    fireSource: PropTypes.string,
    showAllRoutes: PropTypes.bool,
    highlightAllPaths: PropTypes.bool,
    forceShowPaths: PropTypes.bool,
    isMainModel: PropTypes.bool
};

EvacuationRoute.defaultProps = {
    showAllRoutes: false,
    highlightAllPaths: false,
    forceShowPaths: false,
    isMainModel: false
};

export default EvacuationRoute;
