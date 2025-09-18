const SqlService = require("./sqlService");
const AIService = require("./aiService");

class SqlAgent {
  constructor() {
    this.sqlService = new SqlService();
    this.aiService = new AIService();
  }

  async ask(question) {
    try {
      // Step 1: Get schema
      const schema = await this.sqlService.getAllTableSchema();

      // Step 2: Generate SQL
      const sqlQuery = await this.aiService.generateSQL(question, schema);
      console.log("Generated SQL Query:", sqlQuery);

      // Step 3: Execute SQL
      const result = await this.sqlService.executeQuery(sqlQuery);
      return result;
    } catch (err) {
      console.error("Error in SqlAgent.ask:", err.message);
    //   throw err;
    }
  }
}

module.exports = SqlAgent;
