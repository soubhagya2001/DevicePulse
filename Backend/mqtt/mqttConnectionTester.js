const mqtt = require('mqtt');

class MQTTConnectionTester {
  /**
   * Test MQTT connection and topic subscription
   * @param {Object} config
   * @param {string} config.brokerUrl - e.g. mqtt://localhost:1883
   * @param {string} config.clientId - client ID to connect with
   * @param {string[]} config.topics - array of topic strings
   * @param {string} [config.username] - optional username
   * @param {string} [config.password] - optional password
   * @param {string} [config.mqttType] - MQTT type ('hivemq' or 'other')
   * @returns {Promise<{ success: boolean, message: string }>}
   */

  testConnection(config) {
    return new Promise((resolve,reject) => {
      const { brokerUrl, clientId, username, password, topics, mqttType } = config;

      // If the broker is HiveMQ, skip authentication
      let options = {
        clientId,
        connectTimeout: 5000,
        reconnectPeriod: 0, // disable auto-reconnect for testing
      };

      // Conditionally add username and password for non-HiveMQ brokers
      if (mqttType !== 'hivemq') {
        options.username = username;
        options.password = password;
      }

      const client = mqtt.connect(brokerUrl, options);

      let isResolved = false;

      const timeout = setTimeout(() => {
        if (!isResolved) {
          isResolved = true;
          client.end();
          resolve({ success: false, message: 'Connection timeout' });
        }
      }, 8000);

      client.on('connect', () => {
        console.log('[Tester] Connected successfully');
        console.log("Topics : ", topics);
        if (!topics || topics.length === 0) {
          clearTimeout(timeout);
          isResolved = true;
          client.end();
          return resolve({ success: true, message: 'Connected (no topics to test)' });
        }

        // Try subscribing to the first topic
        client.subscribe(topics[0], (err) => {
          clearTimeout(timeout);
          isResolved = true;
          client.end();

          if (err) {
            resolve({ success: false, message: `Failed to subscribe: ${err.message}` });
          } else {
            resolve({ success: true, message: `Connected and subscribed to ${topics[0]}` });
          }
        });
      });

      client.on('error', (err) => {
        console.log("Error occured while connecting to mqtt")
        if (!isResolved) {
          isResolved = true;
          clearTimeout(timeout);
          client.end();
          resolve({ success: false, message: `Connection error: ${err.message}` });
        }
      });

      client.on('offline', () => {
        console.log("offline....mqtt")
        if (!isResolved) {
          isResolved = true;
          clearTimeout(timeout);
          client.end();
          resolve({ success: false, message: 'Client went offline before connection' });
        }
      });
    });
  }
}

module.exports = MQTTConnectionTester;
