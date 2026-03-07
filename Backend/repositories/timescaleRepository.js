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

    async getHistoricalData({ tagName, tagNames, device, startDate, endDate, limit = 100, offset = 0 }) {
        let query = `SELECT * FROM tag_data WHERE 1=1`;
        const params = [];

        if (tagName) {
            params.push(`${tagName}%`);
            query += ` AND tag_name LIKE $${params.length}`;
        }
        if (tagNames && Array.isArray(tagNames) && tagNames.length > 0) {
            params.push(tagNames);
            query += ` AND tag_name = ANY($${params.length})`;
        }
        if (device) {
            params.push(device);
            query += ` AND device = $${params.length}`;
        }
        if (startDate) {
            params.push(startDate);
            query += ` AND time >= $${params.length}`;
        }
        if (endDate) {
            params.push(endDate);
            query += ` AND time <= $${params.length}`;
        }

        query += ` ORDER BY time DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
        params.push(limit);
        params.push(offset);

        const result = await timescalePool.query(query, params);

        // Get total count for pagination
        let countQuery = `SELECT count(*) FROM tag_data WHERE 1=1`;
        const countParams = [];
        if (tagName) {
            countParams.push(`${tagName}%`);
            countQuery += ` AND tag_name LIKE $${countParams.length}`;
        }
        if (tagNames && Array.isArray(tagNames) && tagNames.length > 0) {
            countParams.push(tagNames);
            countQuery += ` AND tag_name = ANY($${countParams.length})`;
        }
        if (device) {
            countParams.push(device);
            countQuery += ` AND device = $${countParams.length}`;
        }
        if (startDate) {
            countParams.push(startDate);
            countQuery += ` AND time >= $${countParams.length}`;
        }
        if (endDate) {
            countParams.push(endDate);
            countQuery += ` AND time <= $${countParams.length}`;
        }

        const countResult = await timescalePool.query(countQuery, countParams);

        return {
            rows: result.rows,
            total: parseInt(countResult.rows[0].count)
        };
    }

    async getUniqueDevices() {
        const query = `SELECT DISTINCT device FROM tag_data ORDER BY device`;
        const result = await timescalePool.query(query);
        return result.rows.map(r => r.device);
    }
}

module.exports = new TimescaleRepository();
