class ModbusRepository {
    constructor(db) {
        this.db = db;
    }

    // Fetch all available Modbus broker types
    async getAllBrokerTypes() {
        const query = "SELECT id, name, url_template FROM modbus_brokers_list";
        const result = await this.db.query(query);
        return result.rows;
    }

    async getBrokerConfigById(brokerId) {
        try {
            const result = await this.db.query(
                "SELECT * FROM modbus_brokers_list WHERE id = $1",
                [brokerId]
            );

            if (result.rows.length === 0) {
                throw new Error(`No Modbus broker config found for ID: ${brokerId}`);
            }

            return result.rows[0];
        } catch (error) {
            console.error("[ModbusRepository] getBrokerConfigById error:", error.message);
            throw error;
        }
    }

    // Save a new user-Modbus connection
    async saveUserModbusConnection(userId, brokerId, host, port, unitId, registers, insertedBy) {
        const query = `
      INSERT INTO user_modbus_connections (
        user_id, broker_id, host, port, unit_id, registers, inserted_by
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id
    `;
        const values = [userId, brokerId, host, port, unitId, JSON.stringify(registers), insertedBy];
        const result = await this.db.query(query, values);
        return result.rows[0].id;
    }

    // Fetch all connections for a user
    async getUserModbusConnections(userId) {
        const query = `
      SELECT uc.*, b.name AS broker_name
      FROM user_modbus_connections uc
      JOIN modbus_brokers_list b ON uc.broker_id = b.id
      WHERE uc.user_id = $1
    `;
        const result = await this.db.query(query, [userId]);
        return result.rows;
    }

    // Delete Modbus connection
    async deleteModbusConnectionById(conId) {
        const query = 'DELETE FROM user_modbus_connections WHERE id = $1';
        const result = await this.db.query(query, [conId]);
        return result.rowCount > 0;
    }

    async getModbusConnectionById(id) {
        const query = `
      SELECT uc.*, b.name AS broker_name
      FROM user_modbus_connections uc
      JOIN modbus_brokers_list b ON uc.broker_id = b.id
      WHERE uc.id = $1
    `;
        const result = await this.db.query(query, [id]);
        return result.rows[0];
    }
}

module.exports = ModbusRepository;
