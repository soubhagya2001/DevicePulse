const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
});

async function applySchema() {
    const sqlPath = path.join(__dirname, 'db', 'schema_extensions.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    try {
        console.log('[Schema] Applying extensions...');
        await pool.query(sql);
        console.log('[Schema] Success!');
        process.exit(0);
    } catch (err) {
        console.error('[Schema] Failed:', err.message);
        process.exit(1);
    }
}

applySchema();
