const MqttRepository = require("../repositories/MqttRepository");
const db = require("../db/db"); // assuming db connection pool
const MQTTConnectionTester = require( "../mqtt/mqttConnectionTester");

class MqttService {
  constructor() {
    this.mqttRepository = new MqttRepository(db);
  }

  async getAvailableBrokerTypes() {
    console.log("[MqttService] Fetching available MQTT broker types");
    const availableBrokerTypes =  await this.mqttRepository.getAllBrokerTypes();
    return availableBrokerTypes;
  }

  async deleteBrokerById(conId){
    const deleteBroker = await this.mqttRepository.deleteBrokerDataById(conId);
    return deleteBroker;
  }

  async connectAndSaveBroker(userId, brokerDetails) {
    const { brokerType, brokerUrl, topics, clientId, username, password } = brokerDetails;
    console.log("[MqttService] Verifying broker credentials via MqttConnectionTester",brokerDetails);
  
    // Step 1: Check if broker type is supported
    const brokerConfig = await this.mqttRepository.getBrokerConfigById(brokerType);
    console.log(brokerConfig);
    if (!brokerConfig) {
      throw new Error(`Broker type '${brokerType}' is not supported.`);
    }
  
    // Step 2: Test connection using utility
    const tester = new MQTTConnectionTester();
  
    try {
      
      const testResult = await tester.testConnection({
        brokerUrl,
        clientId,
        username,
        password,
        topics,
        mqttType:'hivemq'
      }); // throws if it fails

      if(!testResult.success){
        return testResult;
      }
      console.log("[MqttService] MQTT connection test passed");
  
      // Step 3: Save to DB
      const connectionId = await this.mqttRepository.saveUserBrokerConnection(
        userId,
        brokerConfig.id,
        brokerUrl,
        1883,
        username || null,
        password || null,
        topics
      );
  
      console.log(`[MqttService] Broker connection saved with ID ${connectionId}`);
      return connectionId;
    } catch (err) {
      console.error("[MqttService] Broker test or save failed:", err.message);
      throw new Error("MQTT Broker connection failed: " + err.message);
    }
  }
  

  async getUserBrokers(userId) {
    console.log(`[MqttService] Fetching brokers for user ${userId}`);
    return await this.mqttRepository.getUserBrokerConnections(userId);
  }
}

module.exports = MqttService;
