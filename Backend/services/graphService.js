const { AIService } = require('../services/aiService');
const GraphRepository = require('../repositories/graphRepository');

class GraphService {
  constructor() {
    this.ai = new AIService(`
          You are an AI assistant that generates chart configs for **Recharts** (not Chart.js).
          Rules:
          - Always return valid JSON only.
          - In 'msg', write a meaningful and confirmative response to the user. For instance, if setting an alert, say "Sure! I have set up an alert for [tag names] when [condition]."
          - Dont ask for actual data and specify which variable maps to X-axis and Y-axis for a more relevant visualization.
            {
              graphType: "bar" | "line" | "pie" | "value_viewer",
              tags: string[],
              title: string,
              msg: string,
              showMinMax?: boolean,
              minValue?: number,
              maxValue?: number,
              action?: "CHART" | "ALERT",
              condition?: string // required if action is ALERT
            }
          - For "Value Viewer", "Labels", "Show values", "Display current values", or similar requests, ALWAYS use graphType: "value_viewer".
          - For "Alert me", "Notify me", "Warn me", or similar requests, set action: "ALERT", provide a descriptive name in title, and the logic expression in condition (e.g., "tag1 > 50" or "tag1 + tag2 > 100").
          - For charts (bar, line, pie), set action: "CHART" (or omit it).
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
        
        IMPORTANT RULES:
        1. If the user asks for "label", "labels", "show values", "display values", "current values", or similar, 
           you MUST use graphType: "value_viewer" (NOT bar, line, or pie).
        2. If the user asks for "alert", "notify", "warn", set action: "ALERT" with a condition expression.
        3. Otherwise, create a chart (bar, line, pie, etc.) with action: "CHART".
        
        Return only Recharts JSON config in the format:
        {
          graphType: "bar"|"line"|"pie"|"value_viewer", 
          tags: string[], 
          title: string, 
          msg: string,
          action: "CHART"|"ALERT",
          condition?: string,
          showMinMax?: boolean,
          minValue?: number,
          maxValue?: number
        }
        
        Examples:
        - "create a label" -> graphType: "value_viewer", action: "CHART"
        - "show current values" -> graphType: "value_viewer", action: "CHART"
        - "alert me when tag1 > 50" -> action: "ALERT", condition: "tag1 > 50"
        - "create a bar chart" -> graphType: "bar", action: "CHART"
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

      if (!parsed.msg) parsed.msg = parsed.action === 'ALERT' ? 'Alert rule created successfully.' : 'Chart generated successfully.';
      if (!parsed.action) parsed.action = 'CHART';

      // If it's an ALERT, we don't save it as a "Graph" in LiveGraph repo, 
      // but we still want to save the chat record.
      // However, the GraphService currently orchestrates everything.
      // To keep it simple, if it's an alert, we'll return the parsed object 
      // and let the frontend/controller handle the specific Repository saving.
      // But wait, the generateGraphConfig is expected to return something with an 'id'.

      if (parsed.action === 'ALERT') {
        await this.insertGraphGenerationChart(userId, query, parsed.msg, userName);
        return parsed;
      }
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
