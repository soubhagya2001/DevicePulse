const Modbus = require('jsmodbus');
const net = require('net');
const { getRedisClient } = require('../db/redisClient');
const ModbusRepository = require('../repositories/ModbusRepository');
const tagsRepository = require('../repositories/tagRepository');
const db = require('../db/db');

class ModbusManager {
    constructor() {
        this.clients = new Map(); // id -> { socket, client, interval }
        this.repository = new ModbusRepository(db);
        this.pollingInterval = 3000; // 3 seconds default
    }

    async init() {
        console.log('[ModbusManager] Initializing active Modbus connections...');
        try {
            const connections = await this.repository.getUserModbusConnections(null); // Adjust if needed to fetch ALL active
            // In this app, we might want to fetch all from user_modbus_connections
            const query = "SELECT uc.*, b.name AS broker_name FROM user_modbus_connections uc JOIN modbus_brokers_list b ON uc.broker_id = b.id";
            const result = await db.query(query);

            for (const conn of result.rows) {
                await this.connectBroker(conn);
            }
        } catch (err) {
            console.error('[ModbusManager] Init failed:', err.message);
        }
    }

    async connectBroker(conn) {
        const { id, host, port, unit_id, registers } = conn;

        if (this.clients.has(id)) {
            this.stopBroker(id);
        }

        console.log(`[ModbusManager] 🛰️ Connecting to Modbus ${host}:${port} (ID: ${id})`);

        const socket = new net.Socket();
        const client = new Modbus.client.TCP(socket, unit_id || 1);

        const connectionInfo = {
            socket,
            client,
            interval: null
        };

        socket.on('connect', () => {
            console.log(`[ModbusManager] ✅ Connected to ${host}:${port}`);

            // Safety: Clear any existing interval before starting a new one
            if (connectionInfo.interval) {
                clearInterval(connectionInfo.interval);
            }

            // Start polling
            connectionInfo.interval = setInterval(() => {
                this.pollRegisters(id, client, registers, conn);
            }, this.pollingInterval);
        });

        socket.on('error', (err) => {
            console.error(`[ModbusManager] ❌ Connection error on ${host}:`, err.message);
        });

        socket.on('close', () => {
            console.log(`[ModbusManager] 🔌 Connection closed for ${host}`);
            if (connectionInfo.interval) {
                clearInterval(connectionInfo.interval);
                connectionInfo.interval = null;
            }
        });

        socket.connect({ host, port: port || 502 });
        this.clients.set(id, connectionInfo);
    }

    async pollRegisters(id, client, registers, sourceInfo) {
        let parsedRegisters;
        try {
            parsedRegisters = typeof registers === 'string' ? JSON.parse(registers) : registers;
        } catch (e) {
            console.error(`[ModbusManager] ❌ CRITICAL: Invalid registers JSON for connection ${id}`);
            return;
        }

        if (!Array.isArray(parsedRegisters)) return;

        try {
            const redis = await getRedisClient();

            for (const reg of parsedRegisters) {
                if (!reg || !reg.name || reg.address === undefined) continue;

                try {
                    let promise;
                    if (reg.type === 'holding') {
                        promise = client.readHoldingRegisters(reg.address, reg.quantity || 1);
                    } else if (reg.type === 'input') {
                        promise = client.readInputRegisters(reg.address, reg.quantity || 1);
                    } else if (reg.type === 'discrete') {
                        promise = client.readDiscreteInputs(reg.address, reg.quantity || 1);
                    } else if (reg.type === 'coil') {
                        promise = client.readCoils(reg.address, reg.quantity || 1);
                    }

                    if (promise) {
                        const resp = await promise;

                        // Support both body and _body for different jsmodbus versions
                        const responseBody = resp.response.body || resp.response._body;

                        if (responseBody && responseBody.values && responseBody.values.length > 0) {
                            const value = responseBody.values[0];
                            const valueStr = (value !== undefined && value !== null) ? value.toString() : '0';

                            // 1. Live Notification
                            await redis.publish(reg.name, valueStr);

                            // 2. Centralized Persistence
                            const deviceName = sourceInfo?.broker_name || sourceInfo?.host || 'MODBUS';
                            await tagsRepository.saveTag(reg.name, valueStr, deviceName);
                        }
                    }
                } catch (err) {
                    console.error(`[ModbusManager] ⚠️ Failed to poll ${reg.name} on ID ${id}:`, err.message);
                }
            }
        } catch (globalErr) {
            console.error(`[ModbusManager] ❌ Redis/System error in polling loop ${id}:`, globalErr.message);
        }
    }

    async stopBroker(id) {
        const info = this.clients.get(id);
        if (info) {
            if (info.interval) clearInterval(info.interval);
            info.socket.destroy();
            this.clients.delete(id);
            console.log(`[ModbusManager] Stopped Modbus broker ${id}`);
        }
    }

    isConnectionActive(id) {
        return this.clients.has(id);
    }

    async disconnectAll() {
        console.log('[ModbusManager] Disconnecting all Modbus clients...');
        for (const [id, info] of this.clients) {
            if (info.interval) clearInterval(info.interval);
            info.socket.destroy();
            console.log(`[ModbusManager] Client ${id} disconnected`);
        }
        this.clients.clear();
    }
}

const modbusManager = new ModbusManager();
module.exports = modbusManager; 
