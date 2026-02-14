const { generateVariables, generateValueAndStoreInReddis } = require("../utils/dataGenerator");
const tagsRepository = require("../repositories/tagRepository");

class TagsService {
  async getAllTags() {
    return await tagsRepository.getTags();
  }
}

module.exports = new TagsService();
