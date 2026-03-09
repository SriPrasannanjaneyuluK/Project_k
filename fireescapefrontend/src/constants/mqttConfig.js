export const MQTT_CONFIG = {
    broker: 'wss://broker.hivemq.com:8884/mqtt',
    options: {
        clean: true,
        connectTimeout: 10000,
        reconnectPeriod: 2000,
        rejectUnauthorized: false,
        keepalive: 60,
        protocolVersion: 4,
        will: {
            topic: 'fire/status',
            payload: 'offline',
            qos: 1,
            retain: true
        }
    },
    topics: [
        'fire/sensors/3FS1',
        'fire/sensors/3FS2',
        'fire/alert',
        '60flvz9195/#',
        'esp32/flame/#'   /* Arduino/ESP32 flame sensors (e.g. esp32/flame/3FS2) */
    ]
};

export const getClientId = (prefix = 'fireescape') =>
    `${prefix}_${Math.random().toString(16).slice(3)}`;
