const { createClient } = require("redis");
require("dotenv").config();

let client;

async function getRedisClient() {
  if (!client) {
    client = createClient({
      url: process.env.REDIS_URL || "redis://localhost:6379",
    });

    client.on("error", (err) => console.error("❌ Redis Error:", err.message));

    await client.connect();
    console.log("[DB] ✅ Redis connected");
  }

  return client;
}

module.exports = { getRedisClient };
