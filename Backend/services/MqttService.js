const MqttRepository = require("../repositories/MqttRepository");
const db = require("../db/db"); // assuming db connection pool
const MQTTConnectionTester = require("../mqtt/mqttConnectionTester");

class MqttService {
  constructor() {
    this.mqttRepository = new MqttRepository(db);
  }

  async getAvailableBrokerTypes() {
    console.log("[MqttService] Fetching available MQTT broker types");
    const availableBrokerTypes = await this.mqttRepository.getAllBrokerTypes();
    return availableBrokerTypes;
  }

  async deleteBrokerById(conId) {
    const deleteBroker = await this.mqttRepository.deleteBrokerDataById(conId);
    const mqttManager = require("../mqtt/mqttManager");
    await mqttManager.stopBroker(conId);
    return deleteBroker;
  }

  async connectAndSaveBroker(userId, brokerDetails) {
    const { brokerType, brokerUrl, topics, clientId, username, password } = brokerDetails;
    console.log("[MqttService] Verifying broker credentials via MqttConnectionTester", brokerDetails);

    // Step 1: Check if broker type is supported
    const brokerConfig = await this.mqttRepository.getBrokerConfigById(brokerType);
    if (!brokerConfig) {
      throw new Error(`Broker type '${brokerType}' is not supported.`);
    }

    // Determine mqttType based on broker config name
    const mqttType = brokerConfig.name.toLowerCase().includes('hivemq') ? 'hivemq' : 'other';

    // Extract port from URL if possible, or use default
    let port = 1883;
    try {
      const url = new URL(brokerUrl);
      if (url.port) port = parseInt(url.port);
    } catch (e) {
      console.warn("[MqttService] Could not parse port from URL, using default 1883");
    }

    // Step 2: Test connection using utility
    const tester = new MQTTConnectionTester();

    try {
      const testResult = await tester.testConnection({
        brokerUrl,
        clientId,
        username,
        password,
        topics: Array.isArray(topics) ? topics : [topics],
        mqttType
      });

      if (!testResult.success) {
        return testResult;
      }
      console.log("[MqttService] MQTT connection test passed");

      // Step 3: Save to DB
      const connectionId = await this.mqttRepository.saveUserBrokerConnection(
        userId,
        brokerConfig.id,
        brokerUrl,
        port,
        username || null,
        password || null,
        Array.isArray(topics) ? topics : [topics]
      );

      console.log(`[MqttService] Broker connection saved with ID ${connectionId}`);

      // Step 4: Start background connection in MqttManager
      const mqttManager = require("../mqtt/mqttManager");
      mqttManager.connectBroker({
        id: connectionId,
        host: brokerUrl,
        username: username || null,
        password: password || null,
        topics: Array.isArray(topics) ? topics : [topics]
      });

      return { success: true, connectionId };
    } catch (err) {
      console.error("[MqttService] Broker test or save failed:", err.message);
      throw new Error("MQTT Broker connection failed: " + err.message);
    }
  }


  async getUserBrokers(userId) {
    console.log(`[MqttService] Fetching brokers for user ${userId}`);
    const connections = await this.mqttRepository.getUserBrokerConnections(userId);
    const mqttManager = require("../mqtt/mqttManager");
    return connections.map(conn => ({
      ...conn,
      isActive: mqttManager.isConnectionActive(conn.id)
    }));
  }

  async getBrokerById(id) {
    const connection = await this.mqttRepository.getMqttConnectionById(id);
    if (!connection) return null;
    const mqttManager = require("../mqtt/mqttManager");
    return {
      ...connection,
      isActive: mqttManager.isConnectionActive(connection.id)
    };
  }
}

module.exports = MqttService;
