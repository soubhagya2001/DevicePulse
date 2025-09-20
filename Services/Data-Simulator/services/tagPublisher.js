const { getRedisClient } = require("../db/redisClient");
const { generateValue } = require("../utils/valueGenerator");

async function publishTagValues(tagDefs) {
  const redis = await getRedisClient();

  for (const tag of tagDefs) {
    const value = generateValue(tag);

    // Store latest values in Redis hash
    await redis.hSet("tags", tag.tagName, value.toString());

    // Publish each tag update
    await redis.publish(tag.tagName, value.toString());

    console.log(`📡 Published ${tag.tagName}: ${value}`);
  }
}

module.exports = { publishTagValues };
