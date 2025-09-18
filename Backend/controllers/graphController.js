const graphService = require("../services/graphService");

const graphController = {
  // POST /api/chart/graphs
  createGraph: async (req, res) => {
    try {
      const { query, tags } = req.body;

      console.log(`Req body graph controller : ${JSON.stringify(req.body)}`)

      if (!query || !tags || !Array.isArray(tags)) {
        return res
          .status(400)
          .json({ error: "query (string) and tags (array) are required" });
      }

      // 🔥 Call AI service to generate config
      const config = await graphService.generateGraphConfig(query, tags);

      // Optionally, you could also save `config` into DB here
      const newGraph = {
        id: Date.now(),
        ...config,
      };

      res.status(201).json(newGraph);
    } catch (error) {
      console.error("Error creating graph:", error);
      res.status(500).json({ error: "Failed to create graph" });
    }
  },

  // DELETE /api/chart/graphs/:id
  deleteGraph: async (req, res) => {
    try {
      const { id } = req.params;
      // Delete from DB here
      res.json({ message: `Graph ${id} deleted successfully` });
    } catch (error) {
      console.error("Error deleting graph:", error);
      res.status(500).json({ error: "Failed to delete graph" });
    }
  },
};

module.exports = graphController;
