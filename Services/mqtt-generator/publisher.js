const mqtt = require('mqtt');

// --- Configuration ---
const BROKER_URL = process.env.BROKER_URL || 'mqtt://broker.hivemq.com:1883';
const CLIENT_ID = `test_generator_${Math.random().toString(16).slice(2, 8)}`;
const USERNAME = process.env.USERNAME || null;
const PASSWORD = process.env.PASSWORD || null;

// Topics to publish to
const TOPICS = [
    'DevicePulse/test/temperature',
    'DevicePulse/test/humidity',
    'DevicePulse/test/pressure'
];

const client = mqtt.connect(BROKER_URL, {
    clientId: CLIENT_ID,
    username: USERNAME || undefined,
    password: PASSWORD || undefined,
    reconnectPeriod: 5000,
});

client.on('connect', () => {
    console.log(`✅ Connected to MQTT Broker: ${BROKER_URL}`);
    console.log(`📡 Publishing to: ${TOPICS.join(', ')}`);
    console.log(`📡 Client ID: ${CLIENT_ID}`);

    // Publish every 3 seconds
    setInterval(() => {
        TOPICS.forEach(topic => {
            let value;
            if (topic.includes('temperature')) {
                value = (Math.random() * 10 + 20).toFixed(2); // 20-30
            } else if (topic.includes('humidity')) {
                value = (Math.random() * 20 + 40).toFixed(2); // 40-60
            } else {
                value = (Math.random() * 5 + 1010).toFixed(2); // 1010-1015
            }

            client.publish(topic, value.toString(), { qos: 0 }, (err) => {
                if (err) {
                    console.error(`❌ Failed to publish to ${topic}:`, err.message);
                } else {
                    console.log(`📤 [${new Date().toLocaleTimeString()}] Published ${topic}: ${value}`);
                }
            });
        });
    }, 3000);
});

client.on('error', (err) => {
    console.error('❌ MQTT Error:', err.message);
});

client.on('close', () => {
    console.log('⚠️ MQTT Connection closed');
});
