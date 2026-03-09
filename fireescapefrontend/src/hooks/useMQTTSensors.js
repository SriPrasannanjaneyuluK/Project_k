import { useState, useRef, useCallback, useEffect } from 'react';
import mqtt from 'mqtt';
import { MQTT_CONFIG, getClientId } from '../constants/mqttConfig';

const MAX_RECONNECT_ATTEMPTS = 5;

export function useMQTTSensors({ clientIdPrefix = 'fireescape', enableSimulation = false } = {}) {
    const [activeFireSources, setActiveFireSources] = useState(new Set());
    const clientRef = useRef(null);
    const reconnectTimeoutRef = useRef(null);
    const reconnectAttemptsRef = useRef(0);
    const connectMQTTRef = useRef(null);
    const configRef = useRef({ clientIdPrefix, enableSimulation });

    useEffect(() => {
        configRef.current = { clientIdPrefix, enableSimulation };
    }, [clientIdPrefix, enableSimulation]);

    // eslint-disable-next-line react-hooks/exhaustive-deps
    const scheduleReconnect = useCallback(() => {
        if (reconnectTimeoutRef.current) {
            clearTimeout(reconnectTimeoutRef.current);
        }
        if (reconnectAttemptsRef.current >= MAX_RECONNECT_ATTEMPTS) {
            return;
        }
        const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 30000);
        reconnectAttemptsRef.current += 1;

        reconnectTimeoutRef.current = setTimeout(() => {
            if (clientRef.current) clientRef.current.end();
            connectMQTTRef.current?.();
        }, delay);
    }, []);

    const connectMQTT = useCallback(() => {
        if (clientRef.current?.connected) return;

        try {
            const { clientIdPrefix: prefix, enableSimulation: sim } = configRef.current;
            const options = { ...MQTT_CONFIG.options, clientId: getClientId(prefix) };
            clientRef.current = mqtt.connect(MQTT_CONFIG.broker, options);

            clientRef.current.on('connect', () => {
                reconnectAttemptsRef.current = 0;
                clientRef.current.publish('fire/status', 'online', { qos: 1, retain: true });

                MQTT_CONFIG.topics.forEach(topic => {
                    clientRef.current.subscribe(topic, { qos: 1 });
                });

                /* Only simulate the sensor for THIS page (e.g. 3FS2 on WorkStation3). Do not publish for 3FS1, so real ESP8266/3FS1 data is never overwritten. */
                if (sim) {
                    const simulate = () => {
                        const ts = Date.now();
                        clientRef.current.publish(
                            'fire/sensors/3FS2',
                            JSON.stringify({
                                sensor_id: '3FS2',
                                fire_detected: false,
                                gas_level: Math.floor(Math.random() * 10) + 1,
                                timestamp: ts
                            }),
                            { qos: 1 }
                        );
                    };
                    clientRef.current.simulationInterval = setInterval(simulate, 1000);
                }
            });

            clientRef.current.on('message', (topic, message) => {
                try {
                    let data;
                    try {
                        data = JSON.parse(message.toString());
                    } catch {
                        const str = message.toString();
                        if (str.includes('Fire detected!')) {
                            const id = str.split(' ')[0];
                            setActiveFireSources(prev => {
                                const s = new Set(prev); s.add(id); return s;
                            });
                        }
                        return;
                    }

                    /* Once a sensor reports fire, we add it and never remove until page refresh (ignore "cleared"/inactive messages). */
                    let sensorId = null;
                    let detected = false;

                    if (topic.startsWith('fire/sensors/')) {
                        sensorId = topic.split('/')[2] || data.sensor_id;
                        detected = data.fire_detected === true || data.status === 'active';
                    } else if (topic.startsWith('esp32/flame/')) {
                        sensorId = topic.split('/')[2] || data.sensor_name;
                        if (!sensorId || (sensorId !== '3FS1' && sensorId !== '3FS2')) return;
                        detected = data.status === 'active';
                    } else if (topic.startsWith('60flvz9195/')) {
                        sensorId = data.sensor_id || data.sensor_name;
                        if (!sensorId || (sensorId !== '3FS1' && sensorId !== '3FS2')) return;
                        detected = data.status === 'active' || data.fire_detected;
                    }

                    if (sensorId && detected) {
                        setActiveFireSources(prev => {
                            const s = new Set(prev);
                            s.add(sensorId);
                            return s;
                        });
                    }
                } catch (error) {
                    console.error('Error processing MQTT message:', error);
                }
            });

            const handleDisconnect = () => {
                if (clientRef.current?.simulationInterval) {
                    clearInterval(clientRef.current.simulationInterval);
                }
                scheduleReconnect();
            };

            clientRef.current.on('error', () => scheduleReconnect());
            clientRef.current.on('close', handleDisconnect);
            clientRef.current.on('offline', handleDisconnect);
        } catch (error) {
            console.error('Error connecting to MQTT:', error.message);
            scheduleReconnect();
        }
    }, [scheduleReconnect]);

    useEffect(() => {
        connectMQTTRef.current = connectMQTT;
    }, [connectMQTT]);

    useEffect(() => {
        connectMQTT();
        return () => {
            if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
            if (clientRef.current) {
                if (clientRef.current.simulationInterval) {
                    clearInterval(clientRef.current.simulationInterval);
                }
                clientRef.current.publish('fire/status', 'offline', { qos: 1, retain: true });
                clientRef.current.end();
            }
        };
    }, [connectMQTT]);

    return { activeFireSources };
}
