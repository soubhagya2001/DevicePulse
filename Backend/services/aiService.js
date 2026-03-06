// aiService.js
const { GoogleGenerativeAI } = require('@google/generative-ai');

class Gemini {
  constructor(apiKey) {
    if (!apiKey) {
      throw new Error('API key is required to initialize the Gemini class.');
    }
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  async generateEmbedding(text, modelName) {
    try {
      if (!modelName) throw new Error('Model name is required to generate embeddings.');
      const model = this.genAI.getGenerativeModel({ model: modelName });
      const result = await model.embedContent(text);
      return result.embedding.values;
    } catch (error) {
      console.error('Error generating embedding:', error.message);
      throw error;
    }
  }

  async generateText(messages, modelName) {
    try {
      if (!modelName) throw new Error('Model name is required to generate text.');

      const prompt = messages.map((msg) => `${msg.role}: ${msg.content}`).join('\n');

      const model = this.genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(prompt);
      return result.response.text();
    } catch (error) {
      console.error('Error generating text:', error.message);
      throw error;
    }
  }
}

async function queryAIWithContext(gemini, modelName, question, filteredResults, systemPrompt) {
  try {
    const defaultSystemPrompt =
      'You are an AI support agent expert in providing support to users on behalf of a webpage. Given the context about page content, reply to the user accordingly.';

    const messages = [
      {
        role: 'system',
        content: systemPrompt || defaultSystemPrompt,
      },
      {
        role: 'user',
        content: `Query: ${question}\nURLs: ${filteredResults
          .map((result) => result.url)
          .join(', ')}\nRetrieved Context: ${filteredResults
            .map((result) => result.text)
            .join('\n')}`,
      },
    ];

    return await gemini.generateText(messages, modelName);
  } catch (error) {
    console.error('Error querying AI with context:', error.message);
    throw error;
  }
}

class AIService extends Gemini {
  constructor(systemInstructions = null) {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not set in environment variables');
    }
    super(process.env.GEMINI_API_KEY);

    this.model = this.genAI.getGenerativeModel({ model: process.env.GEMINI_TEXT_GENERATE_MODEL });

    this.systemInstructions =
      systemInstructions ||
      `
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
      ? `You have access to the following tools: ${tools.join(', ')}`
      : '';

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
    text = text
      .replace(/```sql/gi, '')
      .replace(/```/g, '')
      .trim();

    return text;
  }
}

module.exports = { AIService, Gemini, queryAIWithContext };
