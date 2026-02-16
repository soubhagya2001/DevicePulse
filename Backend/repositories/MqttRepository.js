class MqttRepository {
  constructor(db) {
    this.db = db;
  }

  // Fetch all available broker types (id and name)
  async getAllBrokerTypes() {
    const query = "SELECT id, name, url_template FROM mqtt_brokers_list";
    const result = await this.db.query(query);
    return result.rows;
  }

  async getBrokerConfigById(brokerId) {
    try {
      console.log(brokerId)
      const result = await this.db.query(
        "SELECT * FROM mqtt_brokers_list WHERE id = $1",
        [brokerId]
      );

      if (result.rows.length === 0) {
        throw new Error(`No broker config found for ID: ${brokerId}`);
      }

      return result.rows[0]; // returns { id, name, protocol, key, etc. }
    } catch (error) {
      console.error("[MqttRepository] getBrokerConfigById error:", error.message);
      throw error;
    }
  }

  // Save a new user-broker connection with topics
  async saveUserBrokerConnection(userId, brokerId, host, port, username, password, topics) {
    const query = `
        INSERT INTO user_broker_connections (
          user_id, broker_id, host, port, username, password, topics
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id
      `;
    const values = [userId, brokerId, host, port, username, password, topics];
    const result = await this.db.query(query, values);
    return result.rows[0].id;
  }

  // Fetch all connections for a user, including broker name
  async getUserBrokerConnections(userId) {
    const query = `
        SELECT uc.*, b.name AS broker_name
        FROM user_broker_connections uc
        JOIN mqtt_brokers_list b ON uc.broker_id = b.id
        WHERE uc.user_id = $1
      `;
    const result = await this.db.query(query, [userId]);
    return result.rows;
  }

  //delete broker data 
  async deleteBrokerDataById(conId) {
    console.log("Delete Broker : ", conId)
    const query = 'DELETE FROM user_broker_connections WHERE id = $1';
    const result = await this.db.query(query, [conId]);
    return result.rows;
  }

  async getMqttConnectionById(id) {
    const query = `
          SELECT uc.*, b.name AS broker_name
          FROM user_broker_connections uc
          JOIN mqtt_brokers_list b ON uc.broker_id = b.id
          WHERE uc.id = $1
        `;
    const result = await this.db.query(query, [id]);
    return result.rows[0];
  }
}

module.exports = MqttRepository;
