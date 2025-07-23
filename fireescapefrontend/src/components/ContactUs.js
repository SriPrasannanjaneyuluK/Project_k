import React from 'react';
import PropTypes from 'prop-types';

function ContactUs({ onClose }) {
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
                    Contact Us
                </h2>

                <div style={{ 
                    color: '#333',
                    lineHeight: '1.6',
                    fontSize: '16px'
                }}>
                    <p style={{ marginBottom: '24px' }}>
                        Have questions or need assistance? Our team is here to help. Reach out to us through any of the following channels:
                    </p>

                    <div style={{ marginBottom: '24px' }}>
                        <h3 style={{ 
                            color: '#4096a7',
                            marginBottom: '12px',
                            fontSize: '18px',
                            fontWeight: '600'
                        }}>
                            Emergency Support
                        </h3>
                        <div style={{ 
                            background: '#f8f9fa',
                            padding: '16px',
                            borderRadius: '6px',
                            border: '1px solid #e9ecef'
                        }}>
                            <p style={{ marginBottom: '8px' }}>
                                <strong>24/7 Emergency Hotline:</strong><br />
                                <span style={{ color: '#d32f2f' }}>+91 1800 123 4567</span>
                            </p>
                            <p>
                                <strong>Emergency Email:</strong><br />
                                <a href="mailto:emergency@10dfireescape.com" style={{ color: '#1976d2', textDecoration: 'none' }}>
                                    emergency@10dfireescape.com
                                </a>
                            </p>
                        </div>
                    </div>

                    <div style={{ marginBottom: '24px' }}>
                        <h3 style={{ 
                            color: '#4096a7',
                            marginBottom: '12px',
                            fontSize: '18px',
                            fontWeight: '600'
                        }}>
                            General Inquiries
                        </h3>
                        <div style={{ 
                            background: '#f8f9fa',
                            padding: '16px',
                            borderRadius: '6px',
                            border: '1px solid #e9ecef'
                        }}>
                            <p style={{ marginBottom: '8px' }}>
                                <strong>Phone:</strong><br />
                                +91 20 1234 5678
                            </p>
                            <p style={{ marginBottom: '8px' }}>
                                <strong>Email:</strong><br />
                                <a href="mailto:info@10dfireescape.com" style={{ color: '#1976d2', textDecoration: 'none' }}>
                                    info@10dfireescape.com
                                </a>
                            </p>
                            <p>
                                <strong>Office Hours:</strong><br />
                                Monday - Friday: 9:00 AM - 6:00 PM IST
                            </p>
                        </div>
                    </div>

                    <div>
                        <h3 style={{ 
                            color: '#4096a7',
                            marginBottom: '12px',
                            fontSize: '18px',
                            fontWeight: '600'
                        }}>
                            Office Location
                        </h3>
                        <div style={{ 
                            background: '#f8f9fa',
                            padding: '16px',
                            borderRadius: '6px',
                            border: '1px solid #e9ecef'
                        }}>
                            <p style={{ marginBottom: '8px' }}>
                                10 DIMENSIONS DESIGN SERVICES<br />
                                3rd Floor, Shree Towers<br />
                                Opposite 24K Glitterati<br />
                                Vishal Nagar, Pimple Nilakh<br />
                                (Near Aundh)<br />
                                Pune - 411027<br />
                                Maharashtra, India
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

ContactUs.propTypes = {
    onClose: PropTypes.func.isRequired
};

export default ContactUs; 