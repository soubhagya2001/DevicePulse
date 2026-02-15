class ArRepository {
    constructor(db) {
        this.db = db;
    }

    async saveArMapping(userId, data) {
        const { device_name, location_name, latitude, longitude, altitude, accuracy, tags, description, inserted_by } = data;
        const query = `
            INSERT INTO ar_tag_mappings (
                user_id, device_name, location_name, latitude, longitude, altitude, accuracy, tags, description, inserted_by
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            RETURNING *
        `;
        const values = [userId, device_name, location_name, latitude, longitude, altitude, accuracy, tags, description, inserted_by];
        const result = await this.db.query(query, values);
        return result.rows[0];
    }

    async getUserArMappings(userId) {
        const query = "SELECT * FROM ar_tag_mappings WHERE user_id = $1 ORDER BY date_of_insertion DESC";
        const result = await this.db.query(query, [userId]);
        return result.rows;
    }

    async updateArMapping(id, updates) {
        const { device_name, location_name, tags, description, modified_by } = updates;
        const query = `
            UPDATE ar_tag_mappings
            SET device_name = COALESCE($1, device_name),
                location_name = COALESCE($2, location_name),
                tags = COALESCE($3, tags),
                description = COALESCE($4, description),
                modified_by = $5,
                modification_date = CURRENT_TIMESTAMP
            WHERE id = $6
            RETURNING *
        `;
        const values = [device_name, location_name, tags, description, modified_by, id];
        const result = await this.db.query(query, values);
        return result.rows[0];
    }

    async deleteArMapping(id) {
        const query = "DELETE FROM ar_tag_mappings WHERE id = $1";
        const result = await this.db.query(query, [id]);
        return result.rowCount > 0;
    }
}

module.exports = ArRepository;
