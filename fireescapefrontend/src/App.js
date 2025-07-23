import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import HomePage from './pages/HomePage';
import ThirdFloorWorkStation3 from './pages/ThirdFloorWorkStation3';
import ThirdFloorConferenceRoom from './pages/ThirdFloorConferenceRoom';
import './App.css';

function App() {
    return (
        <div className="app">
            <Router>
                <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/third-floor-conference-room" element={<ThirdFloorConferenceRoom />} />
                    <Route path="/third-floor-work-station-3" element={<ThirdFloorWorkStation3 />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </Router>
        </div>
    );
}

export default App;
