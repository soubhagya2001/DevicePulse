const mqtt = require('mqtt');

// --- Configuration ---
const BROKER_URL = process.env.BROKER_URL || 'mqtt://broker.hivemq.com:1883';
const CLIENT_ID = `DevicePulse_HiveMQ_MQTT_Generator`;
const USERNAME = process.env.USERNAME || null;
const PASSWORD = process.env.PASSWORD || null;

// Topics to publish to
const TOPICS = [
    'HiveMQ/Line1/Temperature',
    'HiveMQ/Line1/Humidity',
    'HiveMQ/Line1/Pressure'
];

const client = mqtt.connect(BROKER_URL, {
    clientId: CLIENT_ID,
    username: USERNAME || undefined,
    password: PASSWORD || undefined,
    reconnectPeriod: 5000,
});

function randomInRange(min, max) {
    return (Math.random() * (max - min) + min).toFixed(2);
}

client.on('connect', () => {
    console.log(`✅ Connected to MQTT Broker: ${BROKER_URL}`);
    console.log(`📡 Publishing to: ${TOPICS.join(', ')}`);
    console.log(`📡 Client ID: ${CLIENT_ID}`);

    // Publish every 3 seconds
    setInterval(() => {
        TOPICS.forEach(topic => {
            let value;
           const t = topic.toLowerCase();

            if (t.includes('temperature')) {
                value = randomInRange(20, 30);
            } else if (t.includes('humidity')) {
                value = randomInRange(40, 60);
            } else {
                value = randomInRange(1010, 1015);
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
