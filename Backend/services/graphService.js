const AIService = require("../services/aiService");
const GraphRepository = require("../repositories/graphRepository");

class GraphService {
  constructor() {
    this.ai = new AIService(`
      You are an AI assistant that generates chart configs for **Recharts** (not Chart.js).
      Rules:
      - Always return valid JSON only.
      - Format must be:
        {
          graphType: "bar" | "line" | "pie",
          tags: string[],
          title: string
        }
      - Do not include datasets, labels, options, or Chart.js-specific fields.
    `);

    this.graphRepo = new GraphRepository();
  }

  // Generate Graph Configuration
  async generateGraphConfig(query, tags, userName, userId) {
    try {
      const prompt = `
        User wants to create a chart with tags: ${tags.join(", ")}.
        Instruction: ${query}.
        Return only Recharts JSON config in the format:
        { graphType: "bar"|"line"|"pie", tags: string[], title: string }
      `;

      // Call AI model to generate the content
      const response = await this.ai.model.generateContent(prompt);
      let config = response.response.text().trim();
      config = config.replace(/```json/gi, "").replace(/```/g, "").trim();

      let parsed = JSON.parse(config);

      // Fix mismatched fields if AI returned Chart.js format
      if (parsed.type && !parsed.graphType) {
        parsed.graphType = parsed.type;
        delete parsed.type;
      }
      if (!parsed.tags && parsed.data?.datasets) {
        parsed.tags = parsed.data.datasets.map(d => d.label);
      }

       // Save the generated graph config into the database
    const { LiveGraphKey, LiveGraphID } = await this.graphRepo.insertGraphConfig(
      userId, parsed.graphType, parsed.tags, parsed.title, userName
    );

    // console.log(`Returning data from create graph service : `,{
    //   ...parsed,
    //   LiveGraphKey,
    //   LiveGraphID
    // })

    // Add the generated IDs to the returned graph config
    return {
      ...parsed,
      id: LiveGraphKey
    };
    } catch (error) {
      console.error("Error generating graph config:", error);
      throw new Error("Failed to generate graph config");
    }
  }

  // Fetch Graph Configuration by User Key
  async fetchGraphConfig(userKey) {
    try {
      const graphConfigResult = await this.graphRepo.fetchGraphConfigByUserKey(userKey);
      console.log(`Graph config in service: `, graphConfigResult);
      return graphConfigResult;
    } catch (error) {
      console.error("Error fetching graph config:", error);
      throw new Error("Failed to fetch graph config");
    }
  }

  async deactivateGraphConfig(liveGraphKey){
    try {
      const graphConfigDeactivateResult = await this.graphRepo.deactivateGraph(liveGraphKey);
      return graphConfigDeactivateResult;
    } catch (error) {
      console.error("Error deleting live graph:", error);
      throw new Error("Failed to delete live graph");
    }
  }
}

// Export a single instance of the GraphService class
module.exports = new GraphService();
