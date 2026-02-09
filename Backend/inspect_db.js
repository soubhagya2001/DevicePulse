const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5433, user: 'username', password: 'password', database: 'ashley_ai' });

async function listTables() {
    try {
        const res = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'");
        console.log("Tables:");
        res.rows.forEach(row => console.log(`- ${row.table_name}`));

        for (const row of res.rows) {
            console.log(`\nColumns for ${row.table_name}:`);
            const cols = await pool.query(`SELECT column_name, data_type FROM information_schema.columns WHERE table_name = '${row.table_name}'`);
            cols.rows.forEach(col => console.log(`  - ${col.column_name} (${col.data_type})`));
        }
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

listTables();
