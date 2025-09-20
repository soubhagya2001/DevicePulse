const { AIService } = require('../services/aiService');
const GraphRepository = require('../repositories/graphRepository');

class GraphService {
  constructor() {
    this.ai = new AIService(`
      You are an AI assistant that generates chart configs for **Recharts** (not Chart.js).
      Rules:
      - Always return valid JSON only.
      - Format must be:
      - In msg write a custom message like chart has been generated successfully
      - Dont ask for actual data and specify which variable maps to X-axis and Y-axis for a more relevant visualization.
        {
          graphType: "bar" | "line" | "pie",
          tags: string[],
          title: string,
          msg: string,
          showMinMax?: boolean,      // optional for line charts
          minValue?: number,         // optional manual override
          maxValue?: number          // optional manual override
        }
      - Do not include datasets, labels, options, or Chart.js-specific fields.
    `);

    this.graphRepo = new GraphRepository();
  }

  // Generate Graph Configuration
  async generateGraphConfig(query, tags, userName, userId) {
    try {
      const prompt = `
        User wants to create a chart with tags: ${tags.join(', ')}.
        Instruction: ${query}.
        Return only Recharts JSON config in the format:
        {
          graphType: "bar"|"line"|"pie", 
          tags: string[], 
          title: string, 
          msg: string,
          showMinMax?: boolean,
          minValue?: number,
          maxValue?: number
        }
      `;

      // Call AI model to generate the content
      const response = await this.ai.model.generateContent(prompt);
      let config = response.response.text().trim();
      config = config
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim();

      let parsed = JSON.parse(config);

      // Fix mismatched fields if AI returned Chart.js format
      if (parsed.type && !parsed.graphType) {
        parsed.graphType = parsed.type;
        delete parsed.type;
      }
      if (!parsed.tags && parsed.data?.datasets) {
        parsed.tags = parsed.data.datasets.map((d) => d.label);
      }

      if (!parsed.msg) parsed.msg = 'Chart generated successfully.';

      // 🆕 Save chat history (user query + AI response)
      await this.insertGraphGenerationChart(
        userId, // userKey
        query, // userMessage
        parsed.msg, // aiResponse
        userName // insertedBy
      );

      // Save the generated graph config into the database
      const { LiveGraphKey, LiveGraphID } = await this.graphRepo.insertGraphConfig(
        userId,
        parsed.graphType,
        parsed.tags,
        parsed.title,
        userName,
        parsed.showMinMax || false, // store min/max info
        parsed.minValue || null,
        parsed.maxValue || null
      );

      // Add the generated IDs to the returned graph config
      return {
        ...parsed,
        id: LiveGraphKey,
      };
    } catch (error) {
      console.error('Error generating graph config:', error);
      throw new Error('Failed to generate graph config');
    }
  }

  // Fetch Graph Configuration by User Key
  async fetchGraphConfig(userKey) {
    try {
      const graphConfigResult = await this.graphRepo.fetchGraphConfigByUserKey(userKey);
      return graphConfigResult;
    } catch (error) {
      console.error('Error fetching graph config:', error);
      throw new Error('Failed to fetch graph config');
    }
  }

  async deactivateGraphConfig(liveGraphKey) {
    try {
      return await this.graphRepo.deactivateGraph(liveGraphKey);
    } catch (error) {
      console.error('Error deleting live graph:', error);
      throw new Error('Failed to delete live graph');
    }
  }

  async insertGraphGenerationChart(userkey, userMessage, aiResponse, insertedBy) {
    try {
      return await this.graphRepo.insertChat(userkey, userMessage, aiResponse, insertedBy);
    } catch (error) {
      console.error('Error inserting chat:', error);
      throw new Error('Failed to insert chat');
    }
  }

  async fetchChatUsingUserKey(userKey) {
    try {
      return await this.graphRepo.getChatsByUserKey(userKey);
    } catch (error) {
      console.error('Error getting user graph generation chats:', error);
      throw new Error('Failed to fetch chat');
    }
  }
}

// Export a single instance of the GraphService class
module.exports = new GraphService();
