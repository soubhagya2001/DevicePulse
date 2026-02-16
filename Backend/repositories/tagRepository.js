const { getRedisClient } = require("../db/redisClient");

class TagsRepository {
  constructor() {
    this.redisClient = null;
  }

  async getRedisClient() {
    if (!this.redisClient) {
      this.redisClient = await getRedisClient();
    }
    return this.redisClient;
  }

  // Save latest tag values in Redis hash
  async saveTags(values) {
    const redisClient = await this.getRedisClient();
    await redisClient.hSet("tags", values);
  }

  async getTags() {
    const redisClient = await this.getRedisClient();
    const tags = await redisClient.hGetAll("tags");
    return Object.keys(tags) || [];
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
