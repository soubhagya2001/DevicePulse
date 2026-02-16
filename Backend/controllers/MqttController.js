const MqttService = require("../services/mqttService");

class MqttController {
  constructor() {
    this.mqttService = new MqttService();
  }

  async getBrokerTypes(req, res) {
    try {
      console.log("[MqttController] getBrokerTypes called");
      const brokers = await this.mqttService.getAvailableBrokerTypes();
      res.json(brokers);
    } catch (error) {
      console.error("[MqttController] getBrokerTypes error:", error.message);
      res.status(500).json({ error: error.message });
    }
  }

  async connectBroker(req, res) {
    try {
      console.log("[MqttController] connectBroker called");
      const userId = req.body.userId; // You can get this from auth token if implemented
      const brokerDetails = req.body;
      console.log(brokerDetails)

      if (!brokerDetails || !brokerDetails.clientId || !brokerDetails.topics?.length) {
        return res.status(400).json({ error: "Invalid broker details or topics" });
      }

      const result = await this.mqttService.connectAndSaveBroker(userId, brokerDetails);
      if (!result.success) {
        return res.json({ message: "Broker connection failed", ...result });
      }
      console.log(result);
      res.json({ message: "Broker connected successfully", ...result });
    } catch (error) {
      console.error("[MqttController] connectBroker error:", error.message);
      res.status(500).json({ error: error.message });
    }
  }

  async getUserBrokers(req, res) {
    try {
      console.log("[MqttController] getUserBrokers called");
      console.log(req.params)
      const userId = req.params.userId;
      const connections = await this.mqttService.getUserBrokers(userId);
      res.json(connections);
    } catch (error) {
      console.error("[MqttController] getUserBrokers error:", error.message);
      res.status(500).json({ error: error.message });
    }
  }

  async deleteBroker(req, res) {
    try {
      const conId = req.params.id;
      console.log(conId);
      const deleted = await this.mqttService.deleteBrokerById(conId);
      res.json(deleted);
    } catch (error) {
      console.error("[MqttController] deleteBroker error:", error.message)
      res.status(500).json({ error: error.message });
    }
  }

  async getBrokerDetailById(req, res) {
    try {
      const id = req.params.id;
      const connection = await this.mqttService.getBrokerById(id);
      res.json(connection);
    } catch (error) {
      console.error("[MqttController] getBrokerDetailById error:", error.message);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = MqttController;
