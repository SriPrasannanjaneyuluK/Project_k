import React, { useState, useEffect, useMemo } from 'react';
import PropTypes from 'prop-types';
import ArrowHighlighter from './ArrowHighlighter';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

const getPathType = (name) => {
    // First route: names like 3FR1A1, 3FR2A5, etc.
    if (name.startsWith('3FR')) return 'first';
    // Main route: ONLY names that begin with 3FMRA (3FMRA1, 3FMRA2, 3FMRA3, ...).
    if (name.startsWith('3FMRA')) return 'main';
    // Staircase route: 3FSTR... or STR...
    if (name.startsWith('3FSTR') || name.startsWith('STR')) return 'staircase';
    return 'first';
};

/** Extract base path from arrow name.
 *  - "3FR1A1"   -> "3FR1A"
 *  - "3FMRA12"  -> "3FMRA"   (main route, ONLY this prefix is used)
 *  - "STR1A2"   -> "STR1A"
 */
const getBasePath = (name) => {
    // Note: "3FMRA{n}" is the ONLY accepted main-route base pattern in this model.
    const match = name.match(/^(3FR\d+A|3FMRA(?=\d)|3FSTR\d+A|STR\d+A)/i);
    return match ? match[1] : null;
};

/** Discover all route segments from the scene by traversing and grouping arrow names. */
const discoverRouteSegments = (scene) => {
    const byBase = {};
    scene.traverse((obj) => {
        const name = obj?.name || '';
        if (!name) return;
        const base = getBasePath(name);
        if (!base) return;
        if (!byBase[base]) byBase[base] = [];
        byBase[base].push(name);
    });
    // Sort names per base: by trailing number so 3FR1A1, 3FR1A2, ... 3FR1A10
    Object.keys(byBase).forEach((base) => {
        byBase[base].sort((a, b) => {
            const suffixA = a.slice(base.length);
            const suffixB = b.slice(base.length);
            const numA = parseInt(suffixA, 10) || 0;
            const numB = parseInt(suffixB, 10) || 0;
            return numA - numB;
        });
    });
    // Build segments in fixed order: 3FR* (first), 3FMRA* (main), then 3FSTR/STR* (staircase)
    const orderedBases = Object.keys(byBase).sort((a, b) => {
        const typeA = getPathType(a);
        const typeB = getPathType(b);
        const order = { first: 0, main: 1, staircase: 2 };
        if (order[typeA] !== order[typeB]) return order[typeA] - order[typeB];
        return a.localeCompare(b);
    });
    let startIndex = 0;
    const segments = orderedBases.map((path) => {
        const names = byBase[path];
        const count = names.length;
        const seg = { path, count, startIndex, type: getPathType(path), arrowNames: [...names] };
        startIndex += count;
        return seg;
    });
    return segments;
};

// Fallback segments if scene has no path objects yet (e.g. before GLB loads). No arrowNames so we use path+index.
const FALLBACK_SEGMENTS = (() => {
    const segs = [
        ...Array.from({ length: 10 }, (_, i) => ({ path: `3FR${i + 1}A`, count: 10, type: 'first' })),
        // Fallback: main route may be named as 3FMRA1..N
        { path: '3FMRA', count: 10, type: 'main' },
        { path: '3FSTR1A', count: 42, type: 'staircase' },
        { path: 'STR1A', count: 50, type: 'staircase' }
    ];
    let startIndex = 0;
    return segs.map((seg) => {
        const s = { ...seg, startIndex, arrowNames: null };
        startIndex += seg.count;
        return s;
    });
})();

const EvacuationRoute = ({ 
    fireSource, 
    highlightAllPaths = false,
    forceShowPaths = false
}) => {
    const { scene } = useThree();
    const [activePath, setActivePath] = useState(null);
    const [routeSegments, setRouteSegments] = useState(FALLBACK_SEGMENTS);

    // Discover path arrows from the scene. Retry once after delay if GLB path meshes load late.
    useEffect(() => {
        if (!scene) return;
        const run = () => {
            const segments = discoverRouteSegments(scene);
            if (segments.length > 0) setRouteSegments(segments);
        };
        run();
        const t = setTimeout(run, 800);
        return () => clearTimeout(t);
    }, [scene]);

    // Update path visibility and highlighting using discovered segments
    useEffect(() => {
        const updatePathVisibility = (path, arrowNames, shouldShow, pathType = 'first') => {
            const pathColors = {
                first: { color: '#ff0000', emissiveIntensity: 0.5 },
                main: { color: '#ff8c00', emissiveIntensity: 0.5 },
                staircase: { color: '#00ff00', emissiveIntensity: 0.5 }
            };
            const { color, emissiveIntensity } = pathColors[pathType];

            arrowNames.forEach((arrowName) => {
                const arrow = scene.getObjectByName(arrowName);
                if (arrow) {
                    arrow.visible = shouldShow;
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
            });
        };

        const getArrowNamesForSegment = (seg) => {
            if (seg.arrowNames && seg.arrowNames.length > 0) return seg.arrowNames;
            const names = [];
            for (let i = 1; i <= seg.count; i++) names.push(`${seg.path}${i}`);
            return names;
        };

        if (forceShowPaths || fireSource) {
            routeSegments.forEach((seg) => {
                updatePathVisibility(
                    seg.path,
                    getArrowNamesForSegment(seg),
                    true,
                    seg.type
                );
            });
        } else {
            routeSegments.forEach((seg) => {
                updatePathVisibility(seg.path, getArrowNamesForSegment(seg), false, seg.type);
            });
        }

        return () => {
            routeSegments.forEach((seg) => {
                updatePathVisibility(seg.path, getArrowNamesForSegment(seg), false, seg.type);
            });
        };
    }, [scene, fireSource, highlightAllPaths, forceShowPaths, routeSegments]);

    // Only count arrows that belong to main-route segments so animation runs along that path only
    const totalArrows = useMemo(
        () => routeSegments.reduce((sum, seg) => sum + seg.count, 0),
        [routeSegments]
    );

    // Always use animation for all models
    useEffect(() => {
        if ((!fireSource && !forceShowPaths) || totalArrows === 0) {
            setActivePath(null);
            return;
        }
        setActivePath({
            totalArrows,
            currentIndex: 0,
            isActive: true
        });
        const interval = setInterval(() => {
            setActivePath(prev => {
                if (!prev) return null;
                const newIndex = (prev.currentIndex + 1) % totalArrows;
                return { ...prev, currentIndex: newIndex };
            });
        }, 100);
        return () => clearInterval(interval);
    }, [fireSource, forceShowPaths, totalArrows]);

    if ((!fireSource && !forceShowPaths) || (!activePath)) return null;

    return (
        <>
            {routeSegments.map((seg) => (
                <ArrowHighlighter 
                    key={seg.path}
                    path={seg.path}
                    count={seg.count}
                    arrowNames={seg.arrowNames}
                    isActive={activePath?.isActive}
                    currentIndex={activePath?.currentIndex}
                    startIndex={seg.startIndex}
                    totalArrows={activePath?.totalArrows}
                />
            ))}
        </>
    );
};

EvacuationRoute.propTypes = {
    fireSource: PropTypes.string,
    highlightAllPaths: PropTypes.bool,
    forceShowPaths: PropTypes.bool
};

EvacuationRoute.defaultProps = {
    highlightAllPaths: false,
    forceShowPaths: false
};

export default EvacuationRoute;
