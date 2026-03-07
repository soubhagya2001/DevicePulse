class AlertRepository {
    constructor(db) {
        this.db = db;
    }

    async saveAlertRule(userId, name, condition, notifyEmail, insertedBy) {
        const query = `
      INSERT INTO alert_rules (
        user_id, name, condition_expression, notify_email, inserted_by
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id
    `;
        const values = [userId, name, condition, notifyEmail, insertedBy];
        const result = await this.db.query(query, values);
        return result.rows[0].id;
    }

    async getAllActiveRules() {
        const query = "SELECT * FROM alert_rules WHERE is_active = TRUE";
        const result = await this.db.query(query);
        return result.rows;
    }

    async getUserAlertRules(userId) {
        const query = "SELECT * FROM alert_rules WHERE user_id = $1";
        const result = await this.db.query(query, [userId]);
        return result.rows;
    }

    async updateAlertRule(id, updates) {
        const { name, condition_expression, is_active, notify_email, modified_by } = updates;
        const query = `
      UPDATE alert_rules
      SET name = COALESCE($1, name),
          condition_expression = COALESCE($2, condition_expression),
          is_active = COALESCE($3, is_active),
          notify_email = COALESCE($4, notify_email),
          modified_by = COALESCE($5, modified_by),
          modification_date = CURRENT_TIMESTAMP
      WHERE id = $6
      RETURNING *
    `;
        const values = [name, condition_expression, is_active, notify_email, modified_by, id];
        const result = await this.db.query(query, values);
        return result.rows[0];
    }

    async deleteRule(id) {
        const query = "DELETE FROM alert_rules WHERE id = $1";
        const result = await this.db.query(query, [id]);
        return result.rowCount > 0;
    }

    async getAlertById(id) {
        const query = "SELECT * FROM alert_rules WHERE id = $1";
        const result = await this.db.query(query, [id]);
        return result.rows[0];
    }
}

module.exports = AlertRepository;
