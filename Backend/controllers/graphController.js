const graphService = require("../services/graphService");

class GraphController {
  // POST /api/chart/graphs
  async createGraph(req, res) {
    try {
      const { query, tags, userName, userId } = req.body;

      console.log(`Req body graph controller : ${JSON.stringify(req.body)}`);

      if (!query || !tags || !Array.isArray(tags)) {
        return res
          .status(400)
          .json({ error: "query (string) and tags (array) are required" });
      }

      // 🔥 Call AI service to generate config
      const config = await graphService.generateGraphConfig(query, tags, userName, userId);

      // console.log(`graph config returning from graph controller : `, config)
      // Optionally, you could also save `config` into DB here
      // const newGraph = {
      //   id: config.LiveGraphKey,
      //   ...config,
      // };

      res.status(201).json(config);
    } catch (error) {
      console.error("Error creating graph:", error);
      res.status(500).json({ error: "Failed to create graph" });
    }
  }

    // GET /api/chart/graphs/:userKey
    async fetchGraphConfig(req, res) {
      try {
        const { userId } = req.params;
 
        // Fetch graph configuration by userKey
        const graphConfig = await graphService.fetchGraphConfig(userId);
  
        if (!graphConfig) {
          return res.status(404).json({ error: `No graph config found for user: ${userKey}` });
        }
  
        res.status(200).json(graphConfig);
      } catch (error) {
        console.error("Error fetching graph config:", error);
        res.status(500).json({ error: "Failed to fetch graph config" });
      }
    }

  // DELETE /api/chart/graphs/:id
  async deleteGraph(req, res) {
    try {
      const { id } = req.params;
      // Delete from DB here
      console.log(`delete id in graphController : `, id);

      const isDeactivated = await graphService.deactivateGraphConfig(id);
      res.json({ message: `Graph ${id} deleted successfully` });
    } catch (error) {
      console.error("Error deleting graph:", error);
      res.status(500).json({ error: "Failed to delete graph" });
    }
  }

    // GET /api/chart/graphs/chat/:userKey
    async fetchGraphGenerationChats(req, res) {
      try {
        const { userId } = req.params;
 
        // Fetch graph configuration by userKey
        const chats = await graphService.fetchChatUsingUserKey(userId);
        // console.log(chats);
        if (!chats) {
          return res.status(404).json({ error: `No chats found for user: ${userKey}` });
        }
  
        res.status(200).json(chats);
      } catch (error) {
        console.error("Error fetching graph generation chats:", error);
        res.status(500).json({ error: "Failed to fetch graph chats" });
      }
    }
}

module.exports = new GraphController();
