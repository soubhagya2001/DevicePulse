const { GoogleGenerativeAI } = require("@google/generative-ai");

class AIService {
  constructor(systemInstructions = null) {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY is not set in environment variables");
    }
    this.client = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = this.client.getGenerativeModel({ model: "gemini-2.5-flash" });

    // Default system instructions
    this.systemInstructions = systemInstructions || `
You are an intelligent SQL agent that interacts with a PostgreSQL database.  
You can use the following tools:
1. getTableSchema() - Returns the schema of all public tables.
2. executeQuery(sql) - Executes an SQL query and returns results.

Rules:
- Generate only PostgreSQL queries.
- Return only SQL code, no markdown formatting, no explanation.
- Never generate destructive queries (DROP, TRUNCATE, DELETE) unless user explicitly asks.
    `;
  }

  async generateSQL(naturalLanguageQuestion, schema, tools = []) {
    const toolsInfo = tools.length
      ? `You have access to the following tools: ${tools.join(", ")}`
      : "";

    const prompt = `
${this.systemInstructions}

${toolsInfo}

Schema:
${JSON.stringify(schema, null, 2)}

User Question:
${naturalLanguageQuestion}
    `;

    const response = await this.model.generateContent(prompt);
    let text = response.response.text().trim();

    // ✅ Strip markdown fences if Gemini adds them
    text = text.replace(/```sql/gi, "")
               .replace(/```/g, "")
               .trim();

    return text;
  }
}

module.exports = AIService;
