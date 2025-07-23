import React from 'react';
import PropTypes from 'prop-types';

function About({ onClose }) {
    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
        }}>
            <div style={{
                background: 'white',
                padding: '24px',
                borderRadius: '8px',
                maxWidth: '600px',
                width: '90%',
                maxHeight: '80vh',
                overflowY: 'auto',
                position: 'relative',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)'
            }}>
                {/* Close button */}
                <button
                    onClick={onClose}
                    style={{
                        position: 'absolute',
                        top: '12px',
                        right: '12px',
                        background: 'none',
                        border: 'none',
                        fontSize: '20px',
                        cursor: 'pointer',
                        color: '#666',
                        padding: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        transition: 'background-color 0.2s'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'rgba(0, 0, 0, 0.1)'}
                    onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                    ×
                </button>

                {/* Content */}
                <h2 style={{ 
                    color: '#4096a7',
                    marginBottom: '16px',
                    fontSize: '24px',
                    fontWeight: '600'
                }}>
                    About 10D Fire Escape Route Provider
                </h2>

                <div style={{ 
                    color: '#333',
                    lineHeight: '1.6',
                    fontSize: '16px'
                }}>
                    <p style={{ marginBottom: '16px' }}>
                        The 10D Fire Escape Route Provider is an advanced emergency management system designed to enhance building safety and evacuation procedures during fire emergencies.
                    </p>

                    <h3 style={{ 
                        color: '#4096a7',
                        marginBottom: '12px',
                        fontSize: '18px',
                        fontWeight: '600'
                    }}>
                        Key Features
                    </h3>
                    <ul style={{ 
                        listStyleType: 'disc',
                        paddingLeft: '24px',
                        marginBottom: '16px'
                    }}>
                        <li style={{ marginBottom: '8px' }}>Real-time 3D visualization of building layouts</li>
                        <li style={{ marginBottom: '8px' }}>Dynamic fire escape route calculation</li>
                        <li style={{ marginBottom: '8px' }}>Interactive sensor monitoring system</li>
                        <li style={{ marginBottom: '8px' }}>Emergency evacuation guidance</li>
                        <li style={{ marginBottom: '8px' }}>Fire extinguisher location mapping</li>
                    </ul>

                    <h3 style={{ 
                        color: '#4096a7',
                        marginBottom: '12px',
                        fontSize: '18px',
                        fontWeight: '600'
                    }}>
                        Our Mission
                    </h3>
                    <p style={{ marginBottom: '16px' }}>
                        Our mission is to provide innovative solutions that enhance building safety and emergency response capabilities. We combine cutting-edge technology with practical safety measures to create a comprehensive fire safety system.
                    </p>

                    <h3 style={{ 
                        color: '#4096a7',
                        marginBottom: '12px',
                        fontSize: '18px',
                        fontWeight: '600'
                    }}>
                        Technology
                    </h3>
                    <p>
                        Built using modern web technologies including React, Three.js, and WebGL, our system provides an intuitive and responsive interface for emergency management personnel and building occupants.
                    </p>
                </div>
            </div>
        </div>
    );
}

About.propTypes = {
    onClose: PropTypes.func.isRequired
};

export default About; 