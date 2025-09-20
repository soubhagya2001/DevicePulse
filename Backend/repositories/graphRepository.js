// graphRepository.js
const getDbInstance = require('../db/db'); // This gets the pool instance from the function

class GraphRepository {
  constructor(db = getDbInstance) { // Default to getDbInstance if no db is provided
    this.db = db;
  }

  async insertGraphConfig(userKey, graphType, tagsString, title, insertedBy ='admin',showMinMax, minVaue, maxValue) {
    const query = `
      INSERT INTO LiveGraphs (
        UserKey, graph_type, tags, title, InsertedBy, showminmax , minvalue, maxvalue
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING livegraphkey, livegraphid
    `;
    
    const values = [
      userKey,
      graphType,
      tagsString,
      title,
      insertedBy,
      showMinMax,
      minVaue,
      maxValue,
    ];

    const result = await this.db.query(query, values);

    return {
      LiveGraphKey: result.rows[0].livegraphkey,
      LiveGraphID: result.rows[0].livegraphid
    };
  }


  async fetchGraphConfigByUserKey(userKey) {
    const query = `
      SELECT * FROM LiveGraphs
      WHERE UserKey = $1
      AND isactive = true;
    `;
  
    const values = [userKey];
  
    try {
      const result = await this.db.query(query, values);
  
      // If no records are found, return an empty array or null
      if (result.rows.length === 0) {
        return null; // Or you can return [] if you'd prefer an empty array
      }
  
      return result.rows; // Return the result rows if found
    } catch (err) {
      console.error('[DB] Error fetching data', err);
      throw new Error('Error fetching graph data');
    }
  }

  async deactivateGraph(liveGraphKey) {
    const query = `
      UPDATE LiveGraphs
      SET isactive = false
      WHERE livegraphkey = $1
      RETURNING livegraphkey, isactive;
    `;

    const values = [liveGraphKey];

    try {
      const result = await this.db.query(query, values);

      // If no rows were affected, it means the livegraphkey was not found
      if (result.rows.length === 0) {
        throw new Error('Graph with the provided LiveGraphKey not found');
      }

      return result.rows[0]; // Return the deactivated graph details
    } catch (err) {
      console.error('[DB] Error deactivating graph', err);
      throw new Error('Error deactivating graph');
    }
  }

  async insertChat(userkey, userMessage, aiResponse, insertedBy ) {
    const query = `
      INSERT INTO live_graph_chat (
        userkey, 
        user_message, 
        ai_response, 
        isactive, 
        insertedby
      )
      VALUES ($1, $2, $3, true, $4)
      RETURNING chat_key, chat_id, userkey, user_message, ai_response, isactive, dateofinsertion, insertedby;
    `;
  
    const values = [userkey, userMessage, aiResponse, insertedBy];
  
    try {
      const result = await this.db.query(query, values);
  
      // Return the inserted chat details
      return result.rows[0];
    } catch (err) {
      console.error('[DB] Error inserting chat', err);
      throw new Error('Error inserting chat');
    }
  }

  async getChatsByUserKey(userKey) {
    const query = `
      SELECT chat_key, chat_id, userkey, user_message, ai_response, isactive, dateofinsertion, insertedby, modificationdate, modifiedby
      FROM live_graph_chat
      WHERE userkey = $1
      ORDER BY dateofinsertion DESC;  -- Order chats by insertion date, most recent first
    `;
  
    const values = [userKey];
  
    try {
      const result = await this.db.query(query, values);
  
      // If no rows were found, return an empty array
      return result.rows;
    } catch (err) {
      console.error('[DB] Error retrieving chats by userkey', err);
      throw new Error('Error retrieving chats');
    }
  }
  
  
  
}

module.exports = GraphRepository;
