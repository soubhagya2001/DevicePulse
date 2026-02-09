const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5433, user: 'username', password: 'password', database: 'ashley_ai' });

async function checkTypes() {
    try {
        const res = await pool.query("SELECT table_name, column_name, data_type FROM information_schema.columns WHERE table_name IN ('users', 'user_broker_connections') AND column_name IN ('id', 'user_id')");
        console.log(JSON.stringify(res.rows, null, 2));
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

checkTypes();
