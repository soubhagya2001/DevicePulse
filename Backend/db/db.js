const { Pool } = require("pg");
require("dotenv").config();

let poolInstance = null;

function getDbInstance() {
  if (!poolInstance) {
    poolInstance = new Pool({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    });

    // Optional: test connection when creating instance
    poolInstance.connect()
      .then(client => {
        console.log("[DB] Connected to PostgreSQL");
        client.release();
      })
      .catch(err => {
        console.error("[DB] Failed to connect to PostgreSQL", err);
      });
  }

  return poolInstance;
}

module.exports = getDbInstance();
