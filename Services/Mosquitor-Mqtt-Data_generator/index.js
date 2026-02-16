const mqtt = require("mqtt");
const fs = require("fs");

// Load config
const config = JSON.parse(fs.readFileSync("./config.json"));

// Connect to broker with custom Client ID
const client = mqtt.connect(config.broker.host, {
  port: config.broker.port,
  clientId: config.broker.clientId,   // 👈 Custom Client ID
  clean: true,                        // Set false if you want persistent session
  reconnectPeriod: 2000               // Auto reconnect every 2 sec
});

client.on("connect", () => {
  console.log(`✅ Connected to MQTT Broker as ${config.broker.clientId}`);

  config.tags.forEach(tag => {
    startSimulation(tag);
  });
});

client.on("reconnect", () => {
  console.log("🔄 Reconnecting to MQTT Broker...");
});

client.on("error", err => {
  console.error("❌ MQTT Error:", err.message);
});

// Simulation Logic
function startSimulation(tag) {

  if (tag.simulation === "random") {
    setInterval(() => {
      const value = Math.floor(
        Math.random() * (tag.max - tag.min + 1) + tag.min
      );
      publish(tag, value);
    }, tag.interval * 1000);
  }

  if (tag.simulation === "increment") {
    let current = tag.start;

    setInterval(() => {
      current += tag.step;
      publish(tag, current);
    }, tag.interval * 1000);
  }

  if (tag.simulation === "toggle") {
    let state = false;

    setInterval(() => {
      state = !state;
      publish(tag, state);
    }, tag.interval * 1000);
  }
}

function publish(tag, value) {
  const payload = JSON.stringify({
    tag: tag.name,
    value: value,
    timestamp: new Date().toISOString()
  });

  client.publish(tag.topic, payload);

  console.log(`📤 Published -> ${tag.topic}: ${payload}`);
}
