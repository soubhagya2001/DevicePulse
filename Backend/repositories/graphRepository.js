// graphRepository.js
const getDbInstance = require('../db/db'); // This gets the pool instance from the function

class GraphRepository {
  constructor(db = getDbInstance) { // Default to getDbInstance if no db is provided
    this.db = db;
  }

  async insertGraphConfig(userKey, graphType, tagsString, title, insertedBy ='admin') {
    const query = `
      INSERT INTO LiveGraphs (
        UserKey, graph_type, tags, title, InsertedBy
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING livegraphkey, livegraphid
    `;
    
    const values = [userKey, graphType, tagsString, title, insertedBy];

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
  
}

module.exports = GraphRepository;
