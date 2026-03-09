# 10D Fire Escape Route Provider – Application Documentation

**Version:** 1.0.0  
**Last Updated:** March 6, 2025  
**Purpose:** Documentation of every code file, data flow, and functionality in the Fire Escape Frontend application.

---

## Table of Contents
1. [Application Overview](#1-application-overview)
2. [Architecture & Data Flow](#2-architecture--data-flow)
3. [Project Structure](#3-project-structure)
4. [Entry Points & Bootstrap](#4-entry-points--bootstrap)
5. [Routing & Pages](#5-routing--pages)
6. [Components (Detailed)](#6-components-detailed)
7. [Utilities & Configuration](#7-utilities--configuration)
8. [Styles & Assets](#8-styles--assets)
9. [External Dependencies](#9-external-dependencies)
10. [MQTT Integration](#10-mqtt-integration)
11. [3D Model Pipeline](#11-3d-model-pipeline)

---

## 1. Application Overview

### 1.1 Purpose
The **10D Fire Escape Route Provider** is an emergency management system that:
- Visualizes building layouts in 3D (React Three Fiber)
- Connects to fire sensors via MQTT
- Displays evacuation routes when fire is detected
- Guides occupants to exits with highlighted paths and arrows

### 1.2 Tech Stack
| Technology | Purpose |
|------------|---------|
| React 18 | UI framework |
| React Router DOM v6 | Client-side routing |
| @react-three/fiber | React renderer for Three.js |
| @react-three/drei | Three.js helpers |
| Three.js | 3D graphics |
| MQTT (mqtt.js) | Real-time sensor data |
| PropTypes | Runtime type checking |

---

## 2. Architecture & Data Flow

### 2.1 High-Level Data Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           USER / EXTERNAL SYSTEMS                            │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
        ┌────────────────────────────┼────────────────────────────┐
        │                            │                            │
        ▼                            ▼                            ▼
┌───────────────┐           ┌───────────────┐           ┌───────────────┐
│  MQTT Broker  │           │  User Clicks  │           │   REST API    │
│ (HiveMQ)      │           │  (UI Buttons) │           │ (Optional)    │
└───────────────┘           └───────────────┘           └───────────────┘
        │                            │                            │
        │ fire/sensors/*              │ Sensor toggle              │ sensor_status
        │ fire/alert                  │ Navigation                 │
        │ 60flvz9195/*                │                            │
        ▼                            ▼                            ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              App.js (Router)                                  │
│  Routes: / | /third-floor-conference-room | /third-floor-work-station-3       │
└─────────────────────────────────────────────────────────────────────────────┘
        │
        ├── HomePage (/)
        ├── ThirdFloorConferenceRoom (/third-floor-conference-room)
        ├── ThirdFloorWorkStation3 (/third-floor-work-station-3)
        └── ModelPage (used via HomePage layout – not directly routed)
```

### 2.2 Fire Detection & Evacuation Flow

```
MQTT Message (fire/sensors/3FS1 or 3FS2)
         │
         ▼
┌──────────────────────┐
│ Parse JSON / Text    │  fire_detected, status, sensor_id
└──────────────────────┘
         │
         ▼
┌──────────────────────┐     ┌──────────────────────┐
│ activeFireSources    │────▶│ UI Updates           │
│ (Set: 3FS1, 3FS2)   │     │ - Evacuation alert   │
└──────────────────────┘     │ - Fire status panel  │
         │                    │ - Staircase image    │
         ▼                    └──────────────────────┘
┌──────────────────────┐
│ 3D Scene Updates     │
│ - SensorRingEffect   │  (red rings at sensors)
│ - EvacuationRoute    │  (main route arrows)
│ - Fire equipment     │  (blinking extinguishers)
└──────────────────────┘
```

---

## 3. Project Structure

```
fireescapefrontend/
├── public/
│   ├── index.html
│   ├── manifest.json
│   └── model/
│       ├── 10DOfficeFireEscape.glb    (main building model)
│       └── 10DOffice3rdFloor.glb      (3rd floor detailed model)
├── src/
│   ├── index.js                       Entry point
│   ├── App.js                         Router & layout
│   ├── App.css                        Global app styles
│   ├── index.css                      Base styles
│   ├── reportWebVitals.js             Performance metrics
│   ├── setupTests.js                  Jest setup
│   ├── App.test.js                    Basic App test
│   ├── assets/logos/10D.png           Brand logo
│   ├── images/StraiCaseViewFrom3rdFloor.png  Staircase reference
│   ├── constants/config.js            API & endpoint config
│   ├── utils/mqttClient.js            MQTT factory (optional)
│   ├── pages/
│   │   ├── HomePage.js                Landing page (currently empty)
│   │   ├── HomePage.module.css
│   │   ├── ModelPage.js               Full model + sensor controls
│   │   ├── ThirdFloorConferenceRoom.js  Conference room view
│   │   ├── ThirdFloorConferenceRoom.module.css
│   │   ├── ThirdFloorWorkStation3.js   Workstation 3 view
│   │   └── ThirdFloorWorkStation3.module.css
│   ├── components/
│   │   ├── ModelScene.js               Main building 3D scene
│   │   ├── ModelScene2.js              3rd floor scene (fire effects)
│   │   ├── ModelViewer.js              Simple GLB viewer
│   │   ├── EvacuationRoute.js          Evacuation path logic
│   │   ├── ArrowHighlighter.js         Arrow animation
│   │   ├── SensorRingEffect.js         Sensor indicator rings
│   │   ├── FireEffect.js               Fire particle effect
│   │   ├── FireSensorHandler.js        MQTT → sensor state
│   │   ├── CameraController.js         Camera animation
│   │   ├── LocationSymbol.js           Location marker (uses sensorConfig)
│   │   ├── About.js                    About modal
│   │   └── ContactUs.js                 Contact modal
│   └── styles/
│       └── App.css                     Additional styles
└── package.json
```

---

## 4. Entry Points & Bootstrap

### 4.1 `src/index.js`
**Purpose:** Application bootstrap.

| Code | Description |
|------|-------------|
| `ReactDOM.createRoot(document.getElementById('root'))` | Creates React 18 root |
| `root.render(<App />)` | Renders `App` into `#root` |

**Dependencies:** React, ReactDOM, App.

---

### 4.2 `public/index.html`
**Purpose:** HTML shell for the SPA.

- Loads favicon from `assets/logos/10D.ico`
- Contains `<div id="root"></div>` for mounting
- Title: "Fire Escape Solution"
- Description: "Fire Escape Solution - Emergency Response System"

---

## 5. Routing & Pages

### 5.1 `src/App.js`
**Purpose:** Root component and routing configuration.

| Function / Element | Description |
|-------------------|-------------|
| `Router` | BrowserRouter from react-router-dom |
| `Routes` | Route definitions |
| `/` | HomePage |
| `/third-floor-conference-room` | ThirdFloorConferenceRoom |
| `/third-floor-work-station-3` | ThirdFloorWorkStation3 |
| `*` | Navigate to `/` (404 fallback) |

---

### 5.2 `src/pages/HomePage.js`
**Status:** File is currently empty.

**Expected role:** Landing page with navigation to Conference Room and Workstation 3, possibly including the main 3D model and About/Contact modals. The CSS module `HomePage.module.css` exists and defines a full layout (header, model area, info panel, right panel, control buttons). The component implementation needs to be added.

---

### 5.3 `src/pages/ModelPage.js`
**Purpose:** Page for the full Fire Escape model with manual sensor toggles and MQTT integration.

| State | Type | Description |
|------|------|-------------|
| `fireSource` | string \| null | Active sensor ID (3FS1, 3FS2) or null |
| `cameraTarget` | { position, lookAt } | Target camera position and look-at point |

| Callback | Description |
|----------|-------------|
| `handleSensorClick(sensorId)` | Toggle `fireSource` on/off |
| `handleCameraTarget(position, lookAt)` | Update camera target for CameraController |

| UI Elements | Description |
|------------|-------------|
| Back button | Navigates to `/` |
| Canvas | Renders ModelScene, CameraController |
| Sensor buttons | Manually trigger 3FS1 / 3FS2 |
| FireSensorHandler | Listens to MQTT and calls `onSensorTriggered` |

**Data flow:**
- User / MQTT → `handleSensorClick` → `fireSource` → ModelScene (sensor effects, evacuation routes)
- ModelScene → `setCameraTarget` → `cameraTarget` → CameraController

**Note:** Imports `../styles/ModelPage.css`, which does not exist in the repo. Consider adding it or changing the import.

---

### 5.4 `src/pages/ThirdFloorConferenceRoom.js`
**Purpose:** 3rd-floor conference room view with real-time MQTT fire alerts and evacuation UI.

| State / Ref | Type | Description |
|-------------|------|-------------|
| `activeFireSources` | Set | Set of sensor IDs with active fire (e.g. 3FS1, 3FS2) |
| `clientRef` | Ref | MQTT client instance |
| `reconnectTimeoutRef` | Ref | Reconnect timeout ID |
| `reconnectAttemptsRef` | Ref | Reconnect attempt counter |
| `connectMQTTRef` | Ref | Reference to `connectMQTT` |

| Function | Description |
|----------|-------------|
| `scheduleReconnect()` | Exponential backoff reconnection (max 5 attempts) |
| `connectMQTT()` | Connects to MQTT, subscribes to fire topics, handles messages |
| `getEvacuationMessage()` | Builds evacuation text for active sensors |

| MQTT Subscriptions | Topics |
|--------------------|--------|
| Sensors | `fire/sensors/3FS1`, `fire/sensors/3FS2` |
| Alert | `fire/alert` |
| Original model | `60flvz9195/#` |

| Message handling | Behavior |
|------------------|----------|
| JSON (`fire_detected`, `status === 'active'`) | Add sensor to `activeFireSources` |
| `status === 'inactive'` or `fire_cleared` | Remove sensor from `activeFireSources` |
| Non-JSON text (“Fire detected!”, “Fire cleared!”) | Parse and update `activeFireSources` |

| UI Layout | Description |
|-----------|-------------|
| Header | Logo, title “10D Office - 3rd floor Conference Room” |
| Canvas | ThirdFloorModel, CameraController, OrbitControls |
| Right panel | Fire status, evacuation message, staircase image |
| Fire status | Shows “EMERGENCY ALERT” or “No Active Fires” |
| Staircase image | Shown when `hasActiveFires` is true |

**Evacuation message (Conference Room):**
- Location: Conference Room
- Distance: 3m
- Message emphasizes shortest exit route and following highlighted path

---

### 5.5 `src/pages/ThirdFloorWorkStation3.js`
**Purpose:** Similar to Conference Room, but focused on Workstation 3.

Same structure as ThirdFloorConferenceRoom except:
- Title: “10D Office - 3rd floor Workstation 3”
- Evacuation distance: 9m
- Location: Workstation 3
- Includes **sensor simulation** (on connect): publishes mock sensor data every second to `fire/sensors/3FS1` and `fire/sensors/3FS2`
- Passes `fireSource={activeFireSources.size > 0 ? '3FS2' : null}` to ThirdFloorModel (Conference Room uses 3FS1)

---

## 6. Components (Detailed)

### 6.1 `src/components/ModelScene.js`
**Purpose:** Main building 3D scene with sensor rings and evacuation routes.

| Props | Type | Description |
|-------|------|-------------|
| `fireSource` | string \| string[] \| null | Active sensor ID(s) |
| `setCameraTarget` | func | Callback to set camera position and look-at |
| `showAllFireLocations` | bool | When true, uses overview camera for multiple fires |

| Internal logic | Description |
|----------------|-------------|
| `findObjectInScene(name)` | Traverses scene to find object by name |
| `renderSensorEffects()` | Renders SensorRingEffect at each active sensor |
| Floor tint | ThirdFloor meshes turn red when `fireSource` is set |
| Fire extinguishers | 3FFE1, 3FFE2, 3FFE3 – store original material for restoration |

| Camera behavior | Description |
|-----------------|-------------|
| Default | position (0, 12, -25), target (0, 8, 0) |
| Multiple fires | position (0, 20, -40), target (0, 10, 0) |

| Model | Path |
|-------|------|
| Building | `/model/10DOfficeFireEscape.glb` |

**EvacuationRoute props:** `fireSource`, `showAllRoutes`, `highlightAllPaths`, `forceShowPaths`, `isMainModel`.

---

### 6.2 `src/components/ModelScene2.js`
**Purpose:** 3rd-floor scene with fire particle effects and sensor-based camera.

| Config | Description |
|--------|-------------|
| `sensorConfig` | Maps 3FS1 → FIRE1, FIRE3; 3FS2 → FIRE2, FIRE4 |
| `fireExtinguishers` | 3FFE1, 3FFE2, 3FFE3 |

| Props | Type | Description |
|-------|------|-------------|
| `fireSource` | string | Active sensor ID |
| `setCameraTarget` | func | Camera callback |

| Effects | Description |
|---------|-------------|
| FireEffect | Rendered at fire locations when sensor is active |
| Fire extinguishers | Blinking red when fire active |
| EvacuationRoute | Shows path based on `fireSource` |

| Camera | Description |
|--------|-------------|
| Fire active | First-person style near fire, then pans to first arrow after 2s |
| No fire | Overview at (0, 8, -15) |

**Model:** `/model/10DOffice3rdFloor.glb`.

---

### 6.3 `src/components/ModelViewer.js`
**Purpose:** Simple GLB viewer with orbit controls.

- Loads `10DOfficeFireEscape.glb`
- Renders with ambient and directional light
- Provides OrbitControls for rotation/zoom
- Does not integrate with sensors or evacuation logic

---

### 6.4 `src/components/EvacuationRoute.js`
**Purpose:** Discovers and shows evacuation path arrows with animation.

| Props | Type | Description |
|-------|------|-------------|
| `fireSource` | string \| null | Active sensor (or “ANY” from parent) |
| `showAllRoutes` | bool | Show all route types |
| `highlightAllPaths` | bool | Highlight all paths |
| `forceShowPaths` | bool | Force path visibility when fire is active |
| `isMainModel` | bool | Legacy; no longer used for animation |

| Helper functions | Description |
|-----------------|-------------|
| `getPathType(name)` | first (3FR), main (3FMRA), staircase (3FSTR/STR) |
| `getBasePath(name)` | Base path string from arrow name |
| `discoverRouteSegments(scene)` | Collects all path arrows from scene and groups by base |

| Segment types | Color | Visibility when fire |
|---------------|-------|----------------------|
| first (3FR*) | Red | Hidden |
| main (3FMRA*) | Orange | Visible |
| staircase | Green | Hidden |

| Animation | Description |
|-----------|-------------|
| `activePath` | `{ totalArrows, currentIndex, isActive }` |
| Interval | 100ms; advances `currentIndex` through main-route arrows |
| ArrowHighlighter | One per main-route segment |

---

### 6.5 `src/components/ArrowHighlighter.js`
**Purpose:** Pulse animation along evacuation arrows.

| Props | Type | Description |
|-------|------|-------------|
| `path` | string | Base path (e.g. 3FMRA) |
| `count` | number | Arrow count |
| `arrowNames` | string[] | Arrow object names (optional) |
| `isActive` | bool | Whether animation is on |
| `currentIndex` | number | Current step in sequence |
| `startIndex` | number | Offset in global sequence |
| `totalArrows` | number | Total arrows in main route |
| `highlightAll` | bool | Highlight all arrows |

| Path colors | first | main | staircase |
|-------------|-------|------|-----------|
| base | #ff0000 | #ff8c00 | #006400 |
| bright | #ff3333 | #ffa533 | #00ff00 |
| glow | #ff6666 | #ffbf66 | #7fff00 |

| Animation (useFrame) | Description |
|---------------------|-------------|
| Groups | 5 arrows per group, 2 spacing |
| Pulse | Sinusoidal emissive/opacity based on position and time |
| Lerp | Color interpolation between base, bright, glow |

---

### 6.6 `src/components/SensorRingEffect.js`
**Purpose:** Red expanding rings at active sensor positions.

| Props | Type | Description |
|-------|------|-------------|
| `position` | Vector3 \| [x,y,z] | World position of sensor |
| `maxRadius` | number | Max ring radius (default 3.5) |
| `ringCount` | number | Number of rings (default 6) |

| Behavior | Description |
|----------|-------------|
| Rings | RingGeometry, rotated to lie flat |
| Animation | Each ring expands and fades over time |
| Phase | Staggered per ring for continuous effect |

---

### 6.7 `src/components/FireEffect.js`
**Purpose:** Particle-based fire effect at fire locations.

| Props | Type | Description |
|-------|------|-------------|
| `position` | Vector3 | Fire position |
| `scale` | number | Scale (default 1) |

| Implementation | Description |
|----------------|--------------|
| Particles | 500 points with position, velocity, lifetime, turbulence |
| Texture | Canvas radial gradient (white → orange → red) |
| Material | PointsMaterial, additive blending |
| Animation | Particles rise, turbulent motion, age-based size/color |
| Color | White core → orange → red by height and age |

---

### 6.8 `src/components/FireSensorHandler.js`
**Purpose:** MQTT listener that forwards sensor events to parent.

| Props | Type | Description |
|-------|------|-------------|
| `onSensorTriggered` | func | Called with sensorId when fire is detected |

| MQTT config | Value |
|-------------|-------|
| Broker | wss://broker.hivemq.com:8884/mqtt |
| Topics | fire/sensors/3FS1, fire/sensors/3FS2, fire/alert |

| Logic | Description |
|-------|-------------|
| `activeFireSensors` | Set to avoid duplicate triggers |
| JSON | Uses `fire_detected` or `status === 'active'` to add sensor |
| Text | Parses “Fire detected!” / “Fire cleared!” messages |
| Reconnect | scheduleReconnect with exponential backoff (max 5) |

**Bug:** `connectMQTT` has a misplaced `catch` block; the `try` scope does not wrap the full function body. This may cause syntax/runtime issues.

---

### 6.9 `src/components/CameraController.js`
**Purpose:** Camera animation and orbit controls (used on ModelPage).

| Props | Type | Description |
|-------|------|-------------|
| `targetCameraPosition` | Vector3 | Target camera position |
| `targetLookAt` | Vector3 | Target look-at point |
| `onZoomDone` | func | Called when animation completes |

| Behavior | Description |
|----------|-------------|
| Initial | Position (0, 10, 20), look at origin |
| On target change | Animate position and quaternion with easing |
| User interaction | Disables auto-animation when user moves camera |
| Bounds | minDistance 0.1, maxDistance Infinity; full rotation |
| Mobile | Higher rotate/zoom/pan speeds, more damping |

---

### 6.10 `src/components/LocationSymbol.js`
**Purpose:** Places a pulsing green sphere at the first arrow of a sensor’s evacuation path.

| Props | Type | Description |
|-------|------|-------------|
| `sensorId` | string | Sensor ID (3FS1, 3FS2) |

| Logic | Description |
|-------|-------------|
| Uses `sensorConfig[sensorId].firstArrow` | First arrow name for path |
| Attaches sphere as child of arrow | Position (0,0,0) in local space |
| Animation | Pulsing scale via requestAnimationFrame |
| Cleanup | Removes symbol and disposes geometry/material |

**Bug:** Imports `sensorConfig` from `./ModelScene`, but ModelScene does not export it. `sensorConfig` is defined in ModelScene2. This will cause a runtime error. Fix: export `sensorConfig` from ModelScene2 and update the import, or define a shared config module.

---

### 6.11 `src/components/About.js`
**Purpose:** Modal describing the application.

| Props | Type | Description |
|-------|------|-------------|
| `onClose` | func | Called when modal is closed |

| Content | Description |
|---------|-------------|
| Title | “About 10D Fire Escape Route Provider” |
| Features | 3D visualization, escape route calculation, sensor monitoring, evacuation guidance, extinguisher mapping |
| Mission | Building safety and emergency response |
| Tech | React, Three.js, WebGL |

---

### 6.12 `src/components/ContactUs.js`
**Purpose:** Modal with contact information.

| Props | Type | Description |
|-------|------|-------------|
| `onClose` | func | Called when modal is closed |

| Sections | Content |
|----------|---------|
| Emergency | 24/7 hotline, emergency email |
| General | Phone, email, office hours |
| Office | 10 DIMENSIONS DESIGN SERVICES, Pune address |

---

## 7. Utilities & Configuration

### 7.1 `src/constants/config.js`
**Purpose:** Backend API configuration.

```javascript
API_CONFIG = {
  baseUrl: 'http://localhost:5000',
  endpoints: { sensorStatus: '/sensor_status' }
}
```

**Usage:** Can be imported for REST calls to fetch sensor status. Not used by current MQTT-based flow.

---

### 7.2 `src/utils/mqttClient.js`
**Purpose:** Factory for creating MQTT clients.

| Function | Signature | Description |
|----------|-----------|-------------|
| `createMQTTClient` | (options, topics, onMessageCallback) | Creates MQTT client over WebSocket |

| Options | Description |
|---------|-------------|
| host, clientId, username, password | Connection parameters |
| reconnectPeriod: 5000 | Reconnect interval |
| connectTimeout: 10000 | Connection timeout |
| will | Last-will topic and payload |

| Logic | Description |
|-------|-------------|
| URL | ws://{host}:8083/mqtt |
| Subscribe | Queues topics and subscribes with 2s delay between subscriptions |
| onMessage | Parses JSON, extracts sensor ID from topic, calls onMessageCallback |

**Usage:** Optional; ThirdFloor pages and FireSensorHandler create their own MQTT clients directly.

---

### 7.3 `src/reportWebVitals.js`
**Purpose:** Optional performance reporting (CLS, FID, FCP, LCP, TTFB).

- Dynamically imports `web-vitals`
- Invokes callbacks if provided

**Note:** `index.js` does not call `reportWebVitals`; it is available for optional integration.

---

### 7.4 `src/setupTests.js`
**Purpose:** Jest setup.

- Imports `@testing-library/jest-dom` for DOM matchers

---

### 7.5 `src/App.test.js`
**Purpose:** Minimal App test.

- Renders App and checks for “learn react” (default CRA text)
- Will fail until that text exists or the test is updated

---

## 8. Styles & Assets

### 8.1 `src/App.css`
- `.app`: full height, flex column
- Reset: `* { margin: 0; padding: 0; box-sizing: border-box }`
- `html, body, #root`: full height

### 8.2 `src/index.css`
- Base font and body styles
- Code font for `<code>` elements

### 8.3 `src/pages/HomePage.module.css`
- Header, layout, model area, info panel, right panel
- Control buttons, placeholders, responsive rules
- Mobile: hamburger menu, overlay panels

### 8.4 `src/pages/ThirdFloorConferenceRoom.module.css` & `ThirdFloorWorkStation3.module.css`
- `.contentLayout`: row on desktop, column on smaller screens
- `.rightPanel`: fire status, staircase section
- `.fireStatus`: active/inactive states
- Responsive breakpoints at 1024px, 400px

### 8.5 Assets
| Path | Description |
|------|-------------|
| `src/assets/logos/10D.png` | 10D logo |
| `src/images/StraiCaseViewFrom3rdFloor.png` | Staircase reference image |

---

## 9. External Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| react | ^18.2.0 | UI |
| react-dom | ^18.2.0 | DOM rendering |
| react-router-dom | ^6.22.1 | Routing |
| @react-three/fiber | ^8.15.16 | Three.js in React |
| @react-three/drei | ^9.99.0 | Three.js helpers |
| three | ^0.161.0 | 3D engine |
| mqtt | ^5.15.0 | MQTT client |
| prop-types | ^15.8.1 | PropTypes |
| react-scripts | ^5.0.1 | CRA tooling |

---

## 10. MQTT Integration

### 10.1 Topics

| Topic | Direction | Purpose |
|-------|-----------|---------|
| fire/sensors/3FS1 | Subscribe | Sensor 1 (Conference Room) |
| fire/sensors/3FS2 | Subscribe | Sensor 2 (Workstation 3) |
| fire/alert | Subscribe | Fire alert messages |
| 60flvz9195/# | Subscribe | Legacy/original model topics |
| fire/status | Publish | Online/offline status |

### 10.2 Message Formats

**JSON (fire/sensors/*):**
```json
{
  "sensor_id": "3FS1",
  "fire_detected": true,
  "status": "active",
  "gas_level": 5,
  "timestamp": 1234567890
}
```

**Text (fire/alert):**
- `"3FS1 Fire detected!"` → add 3FS1 to active fires
- `"3FS1 Fire cleared!"` → remove 3FS1 from active fires

---

## 11. 3D Model Pipeline

### 11.1 Models

| File | Used by | Description |
|------|---------|-------------|
| 10DOfficeFireEscape.glb | ModelScene, ModelViewer | Main building |
| 10DOffice3rdFloor.glb | ModelScene2, ThirdFloorModel | 3rd floor detail |

### 11.2 Naming Conventions in GLB

| Prefix | Type | Example |
|--------|------|---------|
| 3FS | Fire sensor | 3FS1, 3FS2 |
| 3FFE | Fire extinguisher | 3FFE1, 3FFE2, 3FFE3 |
| 3FR | First route arrows | 3FR1A1, 3FR2A5 |
| 3FMRA | Main route arrows | 3FMRA1, 3FMRA2 |
| 3FSTR, STR | Staircase arrows | 3FSTR1A1, STR1A2 |
| FIRE | Fire location (ModelScene2) | FIRE1, FIRE2 |
| ThirdFloor | Floor mesh | ThirdFloor* |

### 11.3 Rendering Flow

```
GLB Load (useGLTF)
       │
       ▼
┌──────────────────────┐
│ Scene traverse       │  Store materials, hide path objects
└──────────────────────┘
       │
       ├── fireSource / activeFireSources
       │        │
       │        ▼
       │   ┌──────────────────────┐
       │   │ SensorRingEffect     │  At each active sensor
       │   │ EvacuationRoute      │  Arrows + ArrowHighlighter
       │   │ Fire equipment blink │  (if fire active)
       │   │ Floor tint           │  (ModelScene)
       │   └──────────────────────┘
       │
       └── CameraController / OrbitControls
```

---

## Appendix A: Known Issues & Notes

1. **HomePage.js** – Empty file; layout defined in CSS but component logic missing.
2. **ModelPage.css** – Imported by ModelPage.js but file not present in `src/styles/`.
3. **LocationSymbol** – Imports `sensorConfig` from ModelScene; ModelScene does not export it. Define config in a shared module or export from ModelScene2.
4. **FireSensorHandler** – Misaligned `try/catch` in `connectMQTT`; can cause syntax or control-flow errors.
5. **App.test.js** – Asserts "learn react" which is not in the current app.

---

## Appendix B: Quick Reference – File Responsibilities

| File | Responsibility |
|------|----------------|
| index.js | Bootstrap React app |
| App.js | Routing |
| HomePage.js | Landing (to be implemented) |
| ModelPage.js | Full model + manual sensor toggles |
| ThirdFloorConferenceRoom.js | Conference room + MQTT |
| ThirdFloorWorkStation3.js | Workstation 3 + MQTT + simulation |
| ModelScene.js | Main building 3D + sensor rings |
| ModelScene2.js | 3rd floor 3D + fire particles |
| EvacuationRoute.js | Path discovery and visibility |
| ArrowHighlighter.js | Arrow pulse animation |
| SensorRingEffect.js | Sensor rings |
| FireEffect.js | Fire particles |
| FireSensorHandler.js | MQTT → sensor callback |
| CameraController.js | Camera animation + orbit |
| config.js | API config |
| mqttClient.js | MQTT factory |

---

*End of Documentation*
