import mqtt from 'mqtt';

export const createMQTTClient = (options, topics, onMessageCallback) => {
    // Use standard WebSocket connection (non-SSL)
    const wsUrl = `ws://${options.host}:8083/mqtt`;
    console.log('Connecting to MQTT broker via WebSocket:', wsUrl);
    
    const client = mqtt.connect(wsUrl, {
        clientId: options.clientId,
        username: options.username,
        password: options.password,
        reconnectPeriod: 5000,
        connectTimeout: 10000,
        clean: true,
        keepalive: 60,
        protocolVersion: 4,
        will: {
            topic: `${options.username}/status`,
            payload: 'offline',
            qos: 0,
            retain: true
        }
    });

    let isConnected = false;
    let subscriptionQueue = [];

    const processSubscriptionQueue = () => {
        if (!isConnected || subscriptionQueue.length === 0) return;
        
        const topic = subscriptionQueue.shift();
        console.log('Processing subscription queue:', topic);
        
        client.subscribe(topic, { qos: 0 }, (err) => {
            if (err) {
                console.error(`❌ Failed to subscribe to ${topic}:`, err);
                // Add back to queue if it's a permission error
                if (err.message.includes('permission')) {
                    subscriptionQueue.push(topic);
                }
            } else {
                console.log(`✅ Subscribed to ${topic}`);
            }
            // Process next topic after a delay
            setTimeout(processSubscriptionQueue, 2000);
        });
    };

    client.on('connect', () => {
        console.log('✅ MQTT connected successfully');
        isConnected = true;
        
        // Publish online status
        client.publish(`${options.username}/status`, 'online', { qos: 0, retain: true });
        
        // Queue all topics for subscription
        subscriptionQueue = [...topics];
        processSubscriptionQueue();
    });

    client.on('error', (err) => {
        console.error('❌ MQTT error:', err);
        if (err.message.includes('permission')) {
            console.error('Permission denied. Please check topic access rights.');
        }
    });

    client.on('close', () => {
        console.log('MQTT connection closed');
        isConnected = false;
    });

    client.on('offline', () => {
        console.log('MQTT client went offline');
        isConnected = false;
    });

    client.on('reconnect', () => {
        console.log('Attempting to reconnect to MQTT broker...');
    });

    client.on('message', (topic, message) => {
        try {
            console.log('📨 Received message on topic:', topic);
            const data = JSON.parse(message.toString());
            console.log('Message data:', data);
            
            // Extract sensor ID from topic
            const sensorId = topic.split('/')[1]; // Gets 3FS1 or 3FS2 from the topic
            if (sensorId) {
                onMessageCallback(topic, { ...data, sensor_name: sensorId });
            } else {
                onMessageCallback(topic, data);
            }
        } catch (e) {
            console.error('❌ Invalid JSON:', e);
        }
    });

    return client;
};

