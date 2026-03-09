const { getRedisClient } = require("../db/redisClient");
const timescaleService = require("../services/timescaleService");

class TagsRepository {
  constructor() {
    this.redisClient = null;
    this.lastSeenValues = {}; // tag -> value (string)
  }

  async getRedisClient() {
    if (!this.redisClient) {
      this.redisClient = await getRedisClient();
    }
    return this.redisClient;
  }

  async saveTag(tag, value, device = 'REDIS_CACHE') {
    const redisClient = await this.getRedisClient();
    const oldVal = await redisClient.hGet("tags", tag);
    const newValStr = value.toString();

    // Always update Redis cache
    await redisClient.hSet("tags", tag, value);

    // 🔥 Historical Logging (Only on Change of Value)
    // Note: If we use global subscription, we might not need this here. 
    // But to be safe for internal updates that might not 'publish', we keep it.
    if (oldVal !== newValStr) {
      await timescaleService.saveTagData(tag, value, device);
    }
  }

  // Reactive subscription for external data pushed/published to Redis
  async startGlobalHistoricalSubscription() {
    try {
      const redisClient = await this.getRedisClient();
      const subscriber = redisClient.duplicate();
      await subscriber.connect();

      // console.log("[TagsRepo] 🔥 INGESTION ENGINE: Starting Global Subscriber (PSUBSCRIBE *)...");

      await subscriber.pSubscribe('*', async (message, channel) => {
        // Skip internal redis channels if any (usually starting with __)
        if (channel.startsWith('__')) return;

        // console.log(`[TagsRepo] 📡 Incoming Telemetry: Channel '${channel}', Message: '${message}'`);

        // Log to TimescaleDB
        await timescaleService.saveTagData(channel, message, 'SYSTEM');
        // console.log(`[TagsRepo] 💾 Global Subscriber: Tag '${channel}' with value '${message}' persisted.`);
      });

    } catch (err) {
      console.error("[TagsRepo] ❌ Global Subscription Failure:", err.message);
    }
  }


  async getTags() {
    const redisClient = await this.getRedisClient();
    const tags = await redisClient.hGetAll("tags");
    return tags || {};
  }

  async getTagValue(tag) {
    const redisClient = await this.getRedisClient();
    return await redisClient.hGet("tags", tag);
  }

  // Publish value to Redis channel
  async publishTag(tag, value) {
    const redisClient = await this.getRedisClient();
    await redisClient.publish(tag, value.toString());
  }

  // Subscribe dynamically to multiple tags using a single Redis subscriber
  async createSubscriber(tags, callback) {
    const redisClient = await this.getRedisClient();
    const subscriber = redisClient.duplicate();
    await subscriber.connect();

    // Subscribe to initial tags
    for (const tag of tags) {
      await subscriber.subscribe(tag, (message) => {
        callback(tag, message);
      });
    }

    // Provide method to subscribe/unsubscribe dynamically
    subscriber.dynamicSubscribe = async (tag) => {
      await subscriber.subscribe(tag, (message) => {
        callback(tag, message);
      });
    };
    subscriber.dynamicUnsubscribe = async (tag) => {
      await subscriber.unsubscribe(tag);
    };

    return subscriber;
  }

  async unsubscribe(subscriber) {
    if (!subscriber) return;
    await subscriber.unsubscribe();
    await subscriber.quit();
  }
}

module.exports = new TagsRepository();
