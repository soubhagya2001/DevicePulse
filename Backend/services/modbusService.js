const Modbus = require('jsmodbus');
const net = require('net');
const ModbusRepository = require('../repositories/ModbusRepository');
const db = require('../db/db');

class ModbusService {
    constructor() {
        this.repository = new ModbusRepository(db);
    }

    async getAvailableBrokerTypes() {
        return await this.repository.getAllBrokerTypes();
    }

    async testConnection(config) {
        return new Promise((resolve) => {
            const socket = new net.Socket();
            const client = new Modbus.client.TCP(socket, config.unitId || 1);

            let isResolved = false;

            const timeout = setTimeout(() => {
                if (!isResolved) {
                    isResolved = true;
                    socket.destroy();
                    resolve({ success: false, message: 'Connection timeout' });
                }
            }, 5000);

            socket.on('connect', async () => {
                try {
                    // Try reading a small range to verify connection
                    // For testing, we just succeed if we can connect
                    clearTimeout(timeout);
                    isResolved = true;
                    socket.end();
                    resolve({ success: true, message: 'Connected successfully' });
                } catch (err) {
                    clearTimeout(timeout);
                    isResolved = true;
                    socket.destroy();
                    resolve({ success: false, message: `Connected but failed to read: ${err.message}` });
                }
            });

            socket.on('error', (err) => {
                if (!isResolved) {
                    clearTimeout(timeout);
                    isResolved = true;
                    socket.destroy();
                    resolve({ success: false, message: `Connection error: ${err.message}` });
                }
            });

            socket.connect({
                host: config.host,
                port: config.port || 502
            });
        });
    }

    async connectAndSaveBroker(userId, details) {
        const { brokerType, host, port, unitId, registers, username } = details;

        // Test connection first
        const testResult = await this.testConnection({ host, port, unitId });
        if (!testResult.success) {
            return testResult;
        }

        // Save to DB
        const id = await this.repository.saveUserModbusConnection(
            userId,
            brokerType,
            host,
            port,
            unitId,
            registers,
            username || 'system'
        );

        // Initialise background polling if needed (will do in ModbusManager)
        const modbusManager = require('../mqtt/modbusManager');
        modbusManager.connectBroker({
            id,
            host,
            port,
            unitId,
            registers
        });

        return { success: true, connectionId: id };
    }

    async getUserBrokers(userId) {
        const connections = await this.repository.getUserModbusConnections(userId);
        const modbusManager = require('../mqtt/modbusManager');
        return connections.map(conn => ({
            ...conn,
            isActive: modbusManager.isConnectionActive(conn.id)
        }));
    }

    async deleteBrokerById(conId) {
        const success = await this.repository.deleteModbusConnectionById(conId);
        if (success) {
            const modbusManager = require('../mqtt/modbusManager');
            await modbusManager.stopBroker(conId);
        }
        return { success };
    }

    async getBrokerById(id) {
        const connection = await this.repository.getModbusConnectionById(id);
        if (!connection) return null;
        const modbusManager = require('../mqtt/modbusManager');
        return {
            ...connection,
            isActive: modbusManager.isConnectionActive(connection.id)
        };
    }
}

module.exports = ModbusService;
