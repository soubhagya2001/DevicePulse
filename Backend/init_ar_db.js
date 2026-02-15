const db = require('./db/db');

async function initArTable() {
    const query = `
        CREATE TABLE IF NOT EXISTS ar_tag_mappings (
            id SERIAL PRIMARY KEY,
            user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
            device_name VARCHAR(255) NOT NULL,
            location_name VARCHAR(255) NOT NULL,
            latitude DOUBLE PRECISION NOT NULL,
            longitude DOUBLE PRECISION NOT NULL,
            altitude DOUBLE PRECISION,
            accuracy DOUBLE PRECISION,
            tags TEXT[] NOT NULL,
            description TEXT,
            inserted_by VARCHAR(255),
            date_of_insertion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            modification_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            modified_by VARCHAR(255)
        );
    `;

    try {
        await db.query(query);
        console.log("✅ ar_tag_mappings table initialized successfully");
        process.exit(0);
    } catch (err) {
        console.error("❌ Error initializing ar_tag_mappings table:", err.message);
        process.exit(1);
    }
}

initArTable();
