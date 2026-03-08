const mqtt = require('mqtt');
const { getRedisClient } = require('../db/redisClient');
const MqttRepository = require('../repositories/MqttRepository');
const tagsRepository = require('../repositories/tagRepository');
const db = require('../db/db');

class MqttManager {
    constructor() {
        this.clients = new Map(); // id -> mqtt client
        this.repository = new MqttRepository(db);
    }

    async init() {
        console.log('[MqttManager] Initializing active MQTT connections...');
        try {
            // Find all connections (for simplicity, we grab everything or we could filter)
            const query = "SELECT uc.*, b.name AS broker_name FROM user_broker_connections uc JOIN mqtt_brokers_list b ON uc.broker_id = b.id";
            const result = await db.query(query);
            const connections = result.rows;

            for (const conn of connections) {
                await this.connectBroker(conn);
            }
        } catch (err) {
            console.error('[MqttManager] Init failed:', err.message);
        }
    }

    async connectBroker(conn) {
        const { id, host, username, password, topics } = conn;
        if (this.clients.has(id)) {
            this.clients.get(id).end();
        }

        console.log(`[MqttManager] Connecting to ${host} (ID: ${id})`);

        const options = {
            clientId: `ashley_backend_${id}_${Math.random().toString(16).slice(2, 8)}`,
            username: username || undefined,
            password: password || undefined,
            reconnectPeriod: 5000,
        };

        const client = mqtt.connect(host, options);

        client.on('connect', () => {
            console.log(`[MqttManager] Connected to ${host}`);
            if (topics && topics.length > 0) {
                console.log(`[MqttManager] Subscribing to: ${topics.join(', ')}`);
                client.subscribe(topics);
            }
        });

        client.on('message', async (topic, message) => {
            try {
                const redis = await getRedisClient();
                const valueStr = message.toString();

                let value;
                try {
                    const parsed = JSON.parse(valueStr);
                    value = parsed.value !== undefined ? parsed.value : valueStr;
                } catch (e) {
                    value = valueStr;
                }

                const cleanValueStr = String(value);

                // 1. Live Notification
                await redis.publish(topic, cleanValueStr);

                // 2. Centralized Persistence (Redis Cache + TimescaleDB)
                const deviceName = conn.broker_name || conn.host || 'MQTT_BROKER';
                await tagsRepository.saveTag(topic, cleanValueStr, deviceName);
            } catch (err) {
                console.error('[MqttManager] Data persistence failed:', err.message);
            }
        });

        client.on('error', (err) => {
            console.error(`[MqttManager] Error on ${host}:`, err.message);
        });

        this.clients.set(id, client);
    }

    async stopBroker(id) {
        if (this.clients.has(id)) {
            this.clients.get(id).end();
            this.clients.delete(id);
            console.log(`[MqttManager] Stopped broker ${id}`);
        }
    }

    isConnectionActive(id) {
        const client = this.clients.get(id);
        // console.log("Client : ", client ? client.connected : false)
        return client ? client.connected : false;
    }

    async disconnectAll() {
        console.log('[MqttManager] Disconnecting all MQTT clients...');
        for (const [id, client] of this.clients) {
            client.end();
            console.log(`[MqttManager] Client ${id} disconnected`);
        }
        this.clients.clear();
    }
}

const mqttManager = new MqttManager();
module.exports = mqttManager;
