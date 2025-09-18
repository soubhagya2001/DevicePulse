const SqlService = require("./sqlService");
const AIService = require("./aiService");

class SqlAgent {
  constructor(systemInstructions = null) {
    this.sqlService = new SqlService();

    // Pass system instructions dynamically if needed
    this.aiService = new AIService(systemInstructions);

    // Available tools for AI
    this.tools = ["getTableSchema", "executeQuery"];
  }

  async ask(question) {
    try {
      // Step 1: Get schema
      const schema = await this.sqlService.getAllTableSchema();

      // Step 2: Generate SQL with tools + dynamic system
      const sqlQuery = await this.aiService.generateSQL(
        question,
        schema,
        this.tools
      );

      console.log("Generated SQL Query:", sqlQuery);

      // Step 3: Execute SQL
      const result = await this.sqlService.executeQuery(sqlQuery);
      return result;
    } catch (err) {
      console.error("Error in SqlAgent.ask:", err.message);
      throw err;
    }
  }
}

module.exports = SqlAgent;
