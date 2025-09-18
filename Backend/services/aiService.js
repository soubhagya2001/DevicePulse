const { GoogleGenerativeAI } = require("@google/generative-ai");
require("dotenv").config();

class AIService {
  constructor() {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY is not set in environment variables");
    }
    this.client = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = this.client.getGenerativeModel({ model: "gemini-2.5-flash" });
  }

  async generateSQL(naturalLanguageQuestion, schema) {
    const prompt = `
You are an SQL assistant. 
Given the following database schema and a user question, generate a valid SQL query (PostgreSQL syntax only).
Return only the SQL code without explanation.

Schema:
${JSON.stringify(schema, null, 2)}

Question:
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
