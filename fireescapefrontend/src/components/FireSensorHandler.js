import { useEffect, useRef, useCallback } from 'react';
import mqtt from 'mqtt';
import PropTypes from 'prop-types';

const MQTT_CONFIG = {
    // Using HiveMQ's public broker with WebSocket
    broker: 'wss://broker.hivemq.com:8884/mqtt',
    options: {
        clientId: `fireescape_${Math.random().toString(16).slice(3)}`,
        clean: true,
        connectTimeout: 10000, // Increased timeout
        reconnectPeriod: 2000, // Shorter reconnect period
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

const FireSensorHandler = ({ onSensorTriggered }) => {
    const clientRef = useRef(null);
    const reconnectTimeoutRef = useRef(null);
    const reconnectAttemptsRef = useRef(0);
    const MAX_RECONNECT_ATTEMPTS = 5;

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
            });

            // Keep track of active fire sensors
            const activeFireSensors = new Set();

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
                            // Only trigger if this sensor wasn't already active
                            if (!activeFireSensors.has(detectedSensorId)) {
                                activeFireSensors.add(detectedSensorId);
                                onSensorTriggered(detectedSensorId);
                            }
                        } else if (messageStr.includes('🔥 Fire cleared!')) {
                            const clearedSensorId = messageStr.split(' ')[0];
                            console.log('🔥 Fire cleared at:', clearedSensorId);
                            activeFireSensors.delete(clearedSensorId);
                            // Don't trigger sensor click for clearing
                            return;
                        }
                        return;
                    }

                    // Handle JSON messages
                    if (topic.startsWith('fire/sensors/')) {
                        const sensorId = topic.split('/')[2];
                        const isFireDetected = data.fire_detected || data.status === 'active';
                        
                        console.log(`🔥 Sensor ${sensorId} status:`, isFireDetected ? 'Fire detected' : 'No fire');
                        
                        if (isFireDetected) {
                            // Only trigger if this sensor wasn't already active
                            if (!activeFireSensors.has(sensorId)) {
                                activeFireSensors.add(sensorId);
                                onSensorTriggered(sensorId);
                            }
                        } else {
                            // Remove from active sensors when fire is cleared
                            activeFireSensors.delete(sensorId);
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
                scheduleReconnect();
            });

            clientRef.current.on('offline', () => {
                console.log('MQTT client offline');
                scheduleReconnect();
            });

            clientRef.current.on('reconnect', () => {
                console.log('🔄 MQTT client reconnecting...');
            });

            } catch (error) {
            console.error('Error connecting to MQTT broker:', error.message);
            scheduleReconnect();
            }
    }, [onSensorTriggered, scheduleReconnect]);
        
    useEffect(() => {
        connectMQTT();

        // Cleanup
        return () => {
            if (reconnectTimeoutRef.current) {
                clearTimeout(reconnectTimeoutRef.current);
            }
            if (clientRef.current) {
                clientRef.current.publish('fire/status', 'offline', { qos: 1, retain: true });
                clientRef.current.end();
            }
        };
    }, [connectMQTT]);

    return null;
};

FireSensorHandler.propTypes = {
  onSensorTriggered: PropTypes.func
};

export default FireSensorHandler;
