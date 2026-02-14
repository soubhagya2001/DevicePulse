const tagsService = require("../services/tagService");

class TagController {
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
