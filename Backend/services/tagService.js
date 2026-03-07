const tagsRepository = require("../repositories/tagRepository");

class TagsService {
  async getAllTags() {
    return await tagsRepository.getTags();
  }

  // Reactive listener for data pushed by external apps (like the simulator)
  async startHistoricalSubscription() {
    console.log("[TagsService] Initializing real-time Historical Data Subscription...");
    await tagsRepository.startGlobalHistoricalSubscription();
  }
}

module.exports = new TagsService();
