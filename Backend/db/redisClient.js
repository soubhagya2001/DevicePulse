
const { createClient } = require("redis");
require("dotenv").config();

let client; // Singleton instance

async function getRedisClient() {
  if (!client) {
    client = createClient({
      url: process.env.REDIS_URL, // Update if needed
    });

    client.on("error", (err) => console.error("Redis Connection failed : ", err.message));

    await client.connect();
    console.log("[DB] Redis connected");
  }

  return client;
}

module.exports = { getRedisClient };
