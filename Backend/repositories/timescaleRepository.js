const timescalePool = require("../db/timescaleDb");

class TimescaleRepository {
    async insertTagData(tagName, value, device) {
        // console.log(`[TimescaleRepo] Attempting insert: ${tagName} = ${value} (${device})`);
        const query = `
            INSERT INTO tag_data (tag_name, tag_value, device, time)
            VALUES ($1, $2, $3, NOW())
        `;
        const jsonValue = typeof value === 'object' ?
            JSON.stringify(value) :
            JSON.stringify({ val: value });

        try {
            await timescalePool.query(query, [tagName, jsonValue, device]);
            // console.log(`[TimescaleRepo] SUCCESS: ${tagName} persisted.`);
        } catch (err) {
            console.error(`[TimescaleRepo] DB Error for ${tagName}:`, err.message);
            throw err;
        }
    }
}

module.exports = new TimescaleRepository();
