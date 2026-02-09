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
    return new Promise((resolve, reject) => {
      const { brokerUrl, clientId, username, password, topics, mqttType } = config;

      // Build connection options
      let options = {
        clientId,
        connectTimeout: 5000,
        reconnectPeriod: 0, // disable auto-reconnect for testing
      };

      // Add username and password if provided
      if (username) options.username = username;
      if (password) options.password = password;

      // Special case for HiveMQ: Some old HiveMQ versions might not like 
      // empty creds if they think they are non-auth, but usually providing them is safer.
      // The logic here is: if it's HiveMQ and we HAVE no creds, it's fine.
      // If we DO have creds, we pass them.

      console.log(`[Tester] Attempting connection to ${brokerUrl} with clientId ${clientId}`);
      const client = mqtt.connect(brokerUrl, options);

      let isResolved = false;

      const timeout = setTimeout(() => {
        if (!isResolved) {
          isResolved = true;
          client.end();
          console.log('[Tester] Connection timeout');
          resolve({ success: false, message: 'Connection timeout' });
        }
      }, 8000);

      client.on('connect', () => {
        console.log('[Tester] Connected successfully');
        if (!topics || topics.length === 0) {
          clearTimeout(timeout);
          isResolved = true;
          client.end();
          return resolve({ success: true, message: 'Connected (no topics to test)' });
        }

        console.log(`[Tester] Attempting to subscribe to ${topics.length} topics: ${topics.join(', ')}`);

        client.subscribe(topics, (err) => {
          clearTimeout(timeout);
          isResolved = true;
          client.end();

          if (err) {
            console.error('[Tester] Subscription failed:', err.message);
            resolve({ success: false, message: `Failed to subscribe: ${err.message}` });
          } else {
            console.log('[Tester] All topics subscribed successfully');
            resolve({ success: true, message: `Connected and subscribed to ${topics.length} topics` });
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
