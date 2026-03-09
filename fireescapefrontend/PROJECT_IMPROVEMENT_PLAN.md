# 10D Fire Escape – Project Improvement Plan

**Date:** March 6, 2025  
**Scope:** Full audit of every source file – bugs, redundancy, unnecessary code, missing features, and efficiency improvements.  
**Rule:** No changes affect the main fire-detection / evacuation logic.

---

## Table of Contents

1. [Critical Bugs (Must Fix)](#1-critical-bugs-must-fix)
2. [Unnecessary / Dead Code (Safe to Remove)](#2-unnecessary--dead-code-safe-to-remove)
3. [Massive Code Duplication (Refactor)](#3-massive-code-duplication-refactor)
4. [Performance Improvements](#4-performance-improvements)
5. [Missing Features to Add](#5-missing-features-to-add)
6. [Code Quality & Architecture](#6-code-quality--architecture)
7. [File-by-File Audit Summary](#7-file-by-file-audit-summary)
8. [Priority Roadmap](#8-priority-roadmap)

---

## 1. Critical Bugs (Must Fix)

These are real bugs that will cause runtime errors or incorrect behavior.

### BUG-1: `LocationSymbol.js` – Broken Import (WILL CRASH)

```
File: src/components/LocationSymbol.js (Line 5)
Problem: import { sensorConfig } from './ModelScene';
```

`ModelScene.js` does NOT export `sensorConfig`. The config lives in `ModelScene2.js` as a local variable, and it's not exported either.

**Impact:** Any page that uses `LocationSymbol` will crash with `TypeError: Cannot read properties of undefined`.

**Fix:** Either:
- Export `sensorConfig` from `ModelScene2.js` and update the import, OR
- Move `sensorConfig` to a shared file like `constants/sensorConfig.js`.

---

### BUG-2: `HomePage.js` – Imports `sensorConfig` from `ModelScene` (same issue)

```
File: src/pages/HomePage.js (Line 5)
Problem: import ModelScene, { sensorConfig } from '../components/ModelScene';
```

`ModelScene.js` has a `default` export but no `named export` called `sensorConfig`. This import silently returns `undefined`, so every call to `sensorConfig[sensorId]` (lines 141, 264) will throw.

**Fix:** Create a shared `constants/sensorConfig.js` and import from there.

---

### BUG-3: `FireSensorHandler.js` – Misaligned try/catch (Lines 150-153)

```javascript
            } catch (error) {        // ← indentation is wrong; this catch is
            console.error(...)        //   for the outer try, NOT the inner one
            scheduleReconnect();
            }
```

The indentation suggests a bug in the control flow. The `catch` block on line 150 is aligned incorrectly, which in this case actually still works syntactically (it catches the outer `try`), but the inconsistent indentation makes the code fragile and confusing.

**Fix:** Re-indent the catch block to align with the outer `try`.

---

### BUG-4: `LocationSymbol.js` – Memory leak with `requestAnimationFrame`

```javascript
const animate = () => {
    symbol.scale.set(scale, scale, scale);
    requestAnimationFrame(animate);  // ← Never cancelled!
};
animate();
```

The cleanup function removes the mesh, but the animation loop keeps running forever because `requestAnimationFrame` is never cancelled.

**Fix:** Store the animation frame ID and call `cancelAnimationFrame()` in cleanup.

---

### BUG-5: `ModelScene.js` – `defaultView` created on every render

```javascript
const defaultView = {
    position: new THREE.Vector3(0, 12, -25),
    target: new THREE.Vector3(0, 8, 0)
};
```

This creates new Vector3 objects on every render. It's also referenced in `useEffect` but NOT in the dependency array, which means the effect uses stale values.

**Fix:** Move `defaultView` outside the component or wrap in `useMemo`.

---

### BUG-6: `App.test.js` – Will always fail

```javascript
const linkElement = screen.getByText(/learn react/i);
```

The app does not contain "learn react" text. This is leftover from Create React App.

**Fix:** Rewrite the test to match actual app content, or delete it.

---

## 2. Unnecessary / Dead Code (Safe to Remove)

### DEAD-1: `ModelPage.js` – Not routed, orphaned page

`ModelPage.js` is never referenced in `App.js` routes. It exists but is unreachable.

**Action:** Remove `ModelPage.js` and its missing CSS import `../styles/ModelPage.css`.

---

### DEAD-2: `ModelViewer.js` – Not used anywhere

Simple GLB viewer that is never imported by any page or component.

**Action:** Remove `ModelViewer.js`, or integrate it as a preview component.

---

### DEAD-3: `ModelScene2.js` – Not used anywhere

Not imported by any page. `ThirdFloorConferenceRoom` and `ThirdFloorWorkStation3` both define their own inline `ThirdFloorModel`. `ModelScene2` was the older approach.

**Action:** Remove `ModelScene2.js`.

---

### DEAD-4: `LocationSymbol.js` – Not used anywhere

Not imported by any page or component in the active codebase.

**Action:** Remove, or fix its import bug and integrate it.

---

### DEAD-5: `utils/mqttClient.js` – Not used anywhere

A factory function `createMQTTClient()` exists, but every page creates its own MQTT client directly using `mqtt.connect()`.

**Action:** Either remove it, or refactor all pages to use it (see Section 3).

---

### DEAD-6: `constants/config.js` – Not used anywhere

Defines `API_CONFIG` with `baseUrl: 'http://localhost:5000'`, but no component imports it.

**Action:** Remove if REST API is not in use, or wire it up if a backend exists.

---

### DEAD-7: `EvacuationRoute.js` – Unused props

| Prop | Status |
|------|--------|
| `showAllRoutes` | Accepted but never read inside the component |
| `isMainModel` | Accepted but comment says "no longer used to control animation" |

**Action:** Remove these props from the component and all call sites.

---

### DEAD-8: `ArrowHighlighter.js` – Unused prop

| Prop | Status |
|------|--------|
| `highlightAll` | Accepted in props but never used in the component logic |

**Action:** Remove from component and call sites.

---

### DEAD-9: `styles/ModelPage.css` – Missing file

`ModelPage.js` imports `../styles/ModelPage.css` but the file does not exist. Even if ModelPage is removed, this should be cleaned up.

**Action:** Remove the import (if keeping the file) or delete ModelPage.

---

### DEAD-10: `styles/App.css` – Duplicate of `src/App.css`

Two CSS files named `App.css` exist:
- `src/App.css` (imported by App.js)
- `src/styles/App.css` (not imported by anything)

**Action:** Remove `src/styles/App.css`.

---

### DEAD-11: `reportWebVitals.js` – Not called

`index.js` does not call `reportWebVitals()`.

**Action:** Remove if you don't need performance metrics.

---

## 3. Massive Code Duplication (Refactor)

This is the biggest improvement opportunity. Three files contain nearly identical code:

### DUPLICATION-1: `ThirdFloorModel` component – Copy-pasted 3 times

| File | Lines | Contains ThirdFloorModel? |
|------|-------|--------------------------|
| `ThirdFloorConferenceRoom.js` | 71-249 | YES – 178 lines |
| `ThirdFloorWorkStation3.js` | 71-250 | YES – 179 lines (identical) |
| `HomePage.js` | 22-192 | YES – 170 lines (similar) |

These three `ThirdFloorModel` components are 95% identical. They all:
- Load `10DOffice3rdFloor.glb`
- Process scene materials
- Handle fire extinguisher blinking
- Render SensorRingEffect
- Render EvacuationRoute
- Cleanup on unmount

**Fix:** Extract into ONE shared component: `src/components/ThirdFloorModel.js`

---

### DUPLICATION-2: `CameraController` – Copy-pasted 2 times

| File | Lines |
|------|-------|
| `ThirdFloorConferenceRoom.js` | 37-68 |
| `ThirdFloorWorkStation3.js` | 37-68 |

These are character-for-character identical.

**Fix:** Use the existing `src/components/CameraController.js` or create a `TopDownCameraController.js`.

---

### DUPLICATION-3: MQTT connection logic – Copy-pasted 3 times

| File | Contains MQTT connect/subscribe/message/reconnect? |
|------|-----------------------------------------------------|
| `ThirdFloorConferenceRoom.js` | YES – ~120 lines |
| `ThirdFloorWorkStation3.js` | YES – ~150 lines (adds sensor simulation) |
| `FireSensorHandler.js` | YES – ~130 lines |

All three files:
- Define `MQTT_CONFIG` identically
- Connect to `wss://broker.hivemq.com:8884/mqtt`
- Subscribe to same topics
- Parse same JSON/text message formats
- Handle reconnect with exponential backoff

**Fix:** Create a shared `useMQTTSensors` custom hook:

```javascript
// src/hooks/useMQTTSensors.js
export function useMQTTSensors(options) {
    // Single implementation of:
    // - connect, subscribe, message parsing
    // - reconnect with exponential backoff
    // - activeFireSources state management
    // Returns: { activeFireSources, isConnected }
}
```

---

### DUPLICATION-4: `fireExtinguishers` array – Defined 5 times

```javascript
const fireExtinguishers = ['3FFE1', '3FFE2', '3FFE3'];
```

Defined in: `ModelScene.js`, `ModelScene2.js`, `ThirdFloorConferenceRoom.js`, `ThirdFloorWorkStation3.js`, `HomePage.js`.

**Fix:** Move to `constants/sensorConfig.js`.

---

### DUPLICATION-5: `MQTT_CONFIG` – Defined 3 times

Identical config in `ThirdFloorConferenceRoom.js`, `ThirdFloorWorkStation3.js`, and `FireSensorHandler.js`.

**Fix:** Move to `constants/mqttConfig.js`.

---

### DUPLICATION-6: `getEvacuationMessage` – Defined 3 times

Nearly identical in `ThirdFloorConferenceRoom.js`, `ThirdFloorWorkStation3.js`, and `HomePage.js`.

**Fix:** Create shared `utils/evacuationMessages.js`.

---

### DUPLICATION-7: OrbitControls config – Identical 25+ lines

The OrbitControls JSX with ~25 props is copy-pasted identically in `ThirdFloorConferenceRoom.js`, `ThirdFloorWorkStation3.js`, and `HomePage.js`.

**Fix:** Create a `<ConstrainedOrbitControls />` wrapper component.

---

### DUPLICATION-8: CSS modules – Two identical files

`ThirdFloorConferenceRoom.module.css` and `ThirdFloorWorkStation3.module.css` are 99% identical (192 lines each).

**Fix:** Create one shared `ThirdFloorPage.module.css`.

---

**Total estimated duplicate lines: ~800+ lines** that can be reduced to ~200 lines.

---

## 4. Performance Improvements

### PERF-1: `new THREE.MeshStandardMaterial()` created on every blink cycle

In all ThirdFloorModel variants (3 files), the blink effect swaps between stored materials. BUT in `ModelScene2.js`, it creates a NEW material every 500ms:

```javascript
extinguisher.material = new THREE.MeshStandardMaterial({
    color: 0xff0000, emissive: 0xff0000, emissiveIntensity: 0.5
});
```

**Fix:** Pre-create the blink material once and swap references (already done in ThirdFloorModel variants; remove ModelScene2 which is dead code).

---

### PERF-2: `new THREE.MeshStandardMaterial()` created per arrow per visibility change

In `EvacuationRoute.js`, `updatePathVisibility()` creates a NEW material for every arrow every time visibility changes:

```javascript
child.material = new THREE.MeshStandardMaterial({ ... });
```

This is called for every arrow (could be 50+) every time `fireSource` or `forceShowPaths` changes.

**Fix:** Pre-create materials per path type and reuse them. Change only `visible` and `opacity` properties instead of replacing the entire material.

---

### PERF-3: `EvacuationRoute.js` – `setActivePath()` runs every 100ms

```javascript
const interval = setInterval(() => {
    setActivePath(prev => ({ ...prev, currentIndex: newIndex }));
}, 100);
```

This triggers a React re-render 10 times per second. Since `EvacuationRoute` returns `<ArrowHighlighter>` which uses `useFrame()` for its own animation, the 100ms interval adds unnecessary renders.

**Fix:** Move the `currentIndex` advancement into a ref and let `ArrowHighlighter`'s `useFrame` drive the animation. This eliminates 10 re-renders/second.

---

### PERF-4: `FireEffect.js` – 500 particles with new objects every frame

`FireEffect` creates new `THREE.Color` objects inside the `useFrame` loop and updates 500 particles at 60fps. This creates garbage collection pressure.

**Fix:** Pre-allocate reusable Color objects outside the loop.

---

### PERF-5: `SensorRingEffect.js` – 6 rings * 60fps material updates

Every frame, the component updates `mesh.material.opacity` and `mesh.material.needsUpdate = true` for all 6 rings.

**Fix:** Use a single `ShaderMaterial` with a uniform for the phase, letting the GPU handle the animation.

---

### PERF-6: Multiple MQTT connections per session

If a user navigates between pages, each page creates its own MQTT client. On `ThirdFloorWorkStation3`, there's also a sensor simulator publishing every second.

**Fix:** Use a single MQTT connection at the App level via React Context, shared by all pages.

---

### PERF-7: `texture.map.clone()` in scene processing

Both ThirdFloorModel instances clone texture maps:
```javascript
newMaterial.map = child.material.map.clone();
```

Cloning textures is expensive (copies GPU memory). The same texture can be shared across materials.

**Fix:** Share texture references instead of cloning: `newMaterial.map = child.material.map;`

---

### PERF-8: `scene.getObjectByName()` called in render path

In `ThirdFloorModel` render function:
```javascript
{activeFireSources.map((sensorId) => {
    const sensorObj = processedScene.getObjectByName(sensorId);
```

This traverses the entire scene tree on every render for each sensor.

**Fix:** Cache sensor object positions in a Map during scene processing (in `useMemo`).

---

## 5. Missing Features to Add

### ADD-1: Loading / Suspense for 3D Models

No `<Suspense>` boundary around any Canvas. If the GLB takes time to load, the user sees nothing.

**Fix:** Wrap each Canvas content with `<Suspense fallback={<LoadingSpinner />}>`.

---

### ADD-2: Error Boundary for 3D Rendering

If Three.js crashes (WebGL context lost, shader error), the entire page goes blank with no message.

**Fix:** Add a React Error Boundary around each Canvas.

---

### ADD-3: MQTT Connection Status Indicator

Users have no way to know if the sensor connection is live or broken.

**Fix:** Add a small status dot (green = connected, red = disconnected, yellow = reconnecting) in the header.

---

### ADD-4: Audio Alert on Fire Detection

Fire is detected silently – only visual changes happen.

**Fix:** Play an alarm sound when `activeFireSources` transitions from empty to non-empty.

---

### ADD-5: Navigation Between Views

There are 3 pages (`/`, `/third-floor-conference-room`, `/third-floor-work-station-3`) but no navigation links between them.

**Fix:** Add a navigation bar or breadcrumb that lets users switch between views.

---

### ADD-6: Timestamp for Fire Detection

The evacuation message shows "FIRE DETECTED" but not when.

**Fix:** Store and display the timestamp of first detection per sensor.

---

### ADD-7: Environment Variables for Config

MQTT broker URL and API base URL are hardcoded.

**Fix:** Use `.env` file:
```
REACT_APP_MQTT_BROKER=wss://broker.hivemq.com:8884/mqtt
REACT_APP_API_BASE_URL=http://localhost:5000
```

---

### ADD-8: `.gitignore` for `node_modules/.cache`

Git status shows many untracked cache files.

**Fix:** Add `node_modules/` to `.gitignore` (should already be there; verify).

---

## 6. Code Quality & Architecture

### QUALITY-1: Inline styles everywhere

`ThirdFloorConferenceRoom.js` and `ThirdFloorWorkStation3.js` have extensive inline `style={{...}}` objects (lines 470-530, 619-660, etc.) alongside CSS modules.

**Fix:** Move all inline styles into the CSS modules. Mixing both makes maintenance difficult.

---

### QUALITY-2: No prop validation for EvacuationRoute `fireSource`

`EvacuationRoute` PropTypes says `fireSource: PropTypes.string`, but `HomePage.js` passes an array (`activeFireSources`), and `ModelScene.js` passes 'ANY' or null. The type is inconsistent.

**Fix:** Standardize: always pass a string or null, never an array.

---

### QUALITY-3: Console logs left in production code

Every MQTT handler, every message, every connection event logs to console. This is ~30+ `console.log` / `console.error` statements.

**Fix:** Use a logging utility with levels (debug/info/warn/error) and disable debug in production.

---

### QUALITY-4: Magic strings for sensor IDs

`'3FS1'`, `'3FS2'`, `'3FFE1'`, etc. are scattered across 8+ files.

**Fix:** Define in constants:
```javascript
export const SENSORS = { CONFERENCE_ROOM: '3FS1', WORKSTATION_3: '3FS2' };
export const FIRE_EXTINGUISHERS = ['3FFE1', '3FFE2', '3FFE3'];
```

---

### QUALITY-5: `eslint-disable` comments scattered

Multiple files have `eslint-disable react/no-unknown-property` and `eslint-disable-next-line react-hooks/exhaustive-deps`.

**Fix:** Configure eslint to recognize R3F JSX properties globally, and fix the hook dependency warnings properly instead of suppressing them.

---

## 7. File-by-File Audit Summary

| File | Status | Action |
|------|--------|--------|
| `index.js` | Clean | No change |
| `App.js` | Clean | Add Suspense/ErrorBoundary |
| `App.css` | Clean | No change |
| `index.css` | Clean | No change |
| `App.test.js` | BROKEN | Rewrite or delete |
| `setupTests.js` | Clean | No change |
| `reportWebVitals.js` | UNUSED | Delete |
| `constants/config.js` | UNUSED | Delete or wire up |
| `utils/mqttClient.js` | UNUSED | Delete or refactor pages to use it |
| **Pages** | | |
| `HomePage.js` | BUG + DUPLICATION | Fix sensorConfig import; extract shared components |
| `ModelPage.js` | DEAD CODE | Delete (not routed) |
| `ThirdFloorConferenceRoom.js` | DUPLICATION | Extract shared ThirdFloorModel, MQTT hook, CameraController |
| `ThirdFloorWorkStation3.js` | DUPLICATION | Same as above |
| **Components** | | |
| `ModelScene.js` | PERFORMANCE | Fix defaultView allocation; memoize |
| `ModelScene2.js` | DEAD CODE | Delete (not imported) |
| `ModelViewer.js` | DEAD CODE | Delete (not imported) |
| `EvacuationRoute.js` | PERFORMANCE + DEAD PROPS | Remove unused props; fix material allocation |
| `ArrowHighlighter.js` | DEAD PROP | Remove `highlightAll` |
| `SensorRingEffect.js` | PERFORMANCE | Consider shader-based animation |
| `FireEffect.js` | PERFORMANCE | Pre-allocate Color objects |
| `FireSensorHandler.js` | BUG + DUPLICATION | Fix catch block; merge with shared MQTT hook |
| `CameraController.js` | Clean | No change |
| `LocationSymbol.js` | BUG + DEAD | Fix import + memory leak, or delete |
| `About.js` | Clean | No change |
| `ContactUs.js` | Clean | No change |
| **CSS** | | |
| `HomePage.module.css` | Clean | No change |
| `ThirdFloorConferenceRoom.module.css` | DUPLICATE | Merge into shared CSS |
| `ThirdFloorWorkStation3.module.css` | DUPLICATE | Merge into shared CSS |
| `styles/App.css` | DEAD | Delete |

---

## 8. Priority Roadmap

### Phase 1: Fix Bugs (Day 1) – No logic changes
| Task | Impact | Effort |
|------|--------|--------|
| Fix `sensorConfig` import in HomePage + LocationSymbol | Crash prevention | 30 min |
| Fix `FireSensorHandler` catch block indentation | Reliability | 10 min |
| Fix `LocationSymbol` animation memory leak | Memory leak | 15 min |
| Move `defaultView` to constant in ModelScene | Correctness | 10 min |
| Delete or fix `App.test.js` | CI/CD | 5 min |

### Phase 2: Remove Dead Code (Day 1-2) – Safe deletions
| Task | Lines Removed |
|------|--------------|
| Delete `ModelPage.js` | ~80 |
| Delete `ModelScene2.js` | ~155 |
| Delete `ModelViewer.js` | ~22 |
| Delete `LocationSymbol.js` (or fix) | ~80 |
| Delete `utils/mqttClient.js` (or use) | ~102 |
| Delete `constants/config.js` (or use) | ~7 |
| Delete `reportWebVitals.js` | ~13 |
| Delete `styles/App.css` | ~duplicate |
| Remove unused props from EvacuationRoute | ~5 |
| **Total** | **~465 lines** |

### Phase 3: Extract Shared Code (Day 2-3) – Biggest improvement
| Task | Lines Saved | Files Affected |
|------|-------------|----------------|
| Extract `ThirdFloorModel` component | ~350 | 3 pages |
| Create `useMQTTSensors` hook | ~300 | 3 files |
| Create `constants/sensorConfig.js` | ~50 | 5 files |
| Create `constants/mqttConfig.js` | ~30 | 3 files |
| Create `ConstrainedOrbitControls` wrapper | ~50 | 3 files |
| Merge CSS modules | ~190 | 2 files |
| Extract `getEvacuationMessage` | ~60 | 3 files |
| **Total** | **~1030 lines** |

### Phase 4: Performance (Day 3-4)
| Task | Impact |
|------|--------|
| Pre-create materials in EvacuationRoute | Fewer GC pauses |
| Move arrow animation to useFrame (remove setInterval) | 10 fewer re-renders/sec |
| Share textures instead of cloning | Less GPU memory |
| Cache sensor positions in Map | Faster render |
| Single MQTT connection via Context | Fewer connections |

### Phase 5: Add Features (Week 2)
| Task | User Impact |
|------|-------------|
| Add Suspense + loading spinner | Better UX |
| Add Error Boundary | Crash recovery |
| Add MQTT status indicator | User awareness |
| Add navigation between pages | Usability |
| Add audio alert | Safety |
| Move config to .env | Deployability |
| Replace console.log with logger | Clean console |

---

## Summary of Impact

| Metric | Before | After (estimated) |
|--------|--------|-------------------|
| Total JS lines | ~4,200 | ~2,700 |
| Dead files | 7 | 0 |
| Duplicate code blocks | 8 major | 0 |
| Runtime bugs | 6 | 0 |
| MQTT connections per session | 1-3 | 1 |
| React re-renders from timers | ~10/sec per page | ~0 (GPU-driven) |
| Material allocations in animation | Per-frame | Pre-allocated |

---

*End of Improvement Plan*
