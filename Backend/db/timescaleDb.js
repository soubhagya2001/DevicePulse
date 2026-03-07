const { Pool } = require("pg");
require("dotenv").config();

// TimescaleDB for historical data storage
const timescalePool = new Pool({
    host: process.env.TS_HOST || "localhost",
    port: process.env.TS_PORT || 5440,
    user: process.env.TS_USER || "postgres",
    password: process.env.TS_PASSWORD || "password",
    database: process.env.TS_DB_NAME || "ai_tag_data",
});

timescalePool.connect()
    .then(client => {
        console.log("[TimescaleDB] Connected successfully to ai_tag_data:5440");
        client.release();
    })
    .catch(err => {
        console.error("[TimescaleDB] Failed to connect:", err.message);
    });

module.exports = timescalePool;
