const tagsService = require("../services/tagService");

class TagController {
  async getAllTags(req, res) {
    try {
      const tags = await tagsService.getAllDummyTags();
      res.json(tags);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async getTags(req, res) {
    try {
      const tags = await tagsService.getAllTags();
      console.log("sending tags : ",tags);
      res.json(Object.keys(tags));
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to fetch tags" });
    }
  }
}

module.exports = TagController;
