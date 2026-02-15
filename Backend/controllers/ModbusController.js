const ModbusService = require("../services/modbusService");

class ModbusController {
    constructor() {
        this.modbusService = new ModbusService();
    }

    async getBrokerTypes(req, res) {
        try {
            const brokers = await this.modbusService.getAvailableBrokerTypes();
            res.json(brokers);
        } catch (error) {
            console.error("[ModbusController] getBrokerTypes error:", error.message);
            res.status(500).json({ error: error.message });
        }
    }

    async connectBroker(req, res) {
        try {
            const { userId, host, brokerType, registers } = req.body;

            if (!userId || !host || !brokerType || !registers?.length) {
                return res.status(400).json({ error: "Invalid connection details or registers" });
            }

            const result = await this.modbusService.connectAndSaveBroker(userId, req.body);
            res.json(result);
        } catch (error) {
            console.error("[ModbusController] connectBroker error:", error.message);
            res.status(500).json({ error: error.message });
        }
    }

    async getUserBrokers(req, res) {
        try {
            const userId = req.params.userId;
            const connections = await this.modbusService.getUserBrokers(userId);
            res.json(connections);
        } catch (error) {
            console.error("[ModbusController] getUserBrokers error:", error.message);
            res.status(500).json({ error: error.message });
        }
    }

    async deleteBroker(req, res) {
        try {
            const conId = req.params.id;
            const result = await this.modbusService.deleteBrokerById(conId);
            res.json(result);
        } catch (error) {
            console.error("[ModbusController] deleteBroker error:", error.message);
            res.status(500).json({ error: error.message });
        }
    }

    async getBrokerDetailById(req, res) {
        try {
            const id = req.params.id;
            const connection = await this.modbusService.getBrokerById(id);
            res.json(connection);
        } catch (error) {
            console.error("[ModbusController] getBrokerDetailById error:", error.message);
            res.status(500).json({ error: error.message });
        }
    }
}

module.exports = ModbusController;
