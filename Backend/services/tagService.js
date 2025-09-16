const { generateVariables, generateValueAndStoreInReddis } = require("../utils/dataGenerator");
const tagsRepository = require("../repositories/tagRepository");

class TagsService {
  async getAllDummyTags() {
    const latestVariables = generateVariables(1, 30);
    return Object.keys(latestVariables);
  }

  async getAllTags() {
    return await tagsRepository.getTags();
  }
}

module.exports = new TagsService();
