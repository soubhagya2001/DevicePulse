const db = require("../db/db");

class RagChatListRepository {
  constructor() {
    this.db = db; // Assuming `db` is your database connection object (e.g., from pg library)
  }

  async insertChat(userId, chatName, insertedBy) {
    const query = `
      INSERT INTO rag_chat_list (rag_chat_id, userkey, chatname, insertedBy)
      VALUES (DEFAULT, $1, $2, $3)
      RETURNING rag_Chat_Key, rag_chat_id, DateOfInsertion;
    `;

    try {
      const result = await this.db.query(query, [userId, chatName, insertedBy]);
      return result.rows[0]; // Return the first inserted row
    } catch (error) {
      console.error('Error inserting data into rag_chat_list:', error);
      throw new Error('Failed to insert chat');
    }
    }
    
     // Fetch all active chats for a given user
  async getChatsByUserKey(userKey) {
    const query = `
      SELECT *
      FROM rag_chat_list
      WHERE userkey = $1 AND isActive = TRUE;
    `;

    try {
      const result = await this.db.query(query, [userKey]);
      return result.rows;
    } catch (error) {
      console.error('Error fetching chats for user:', error);
      throw new Error('Failed to fetch chats');
    }
  }

  // Soft-delete a chat (set isActive = false)
  async deleteChat(ragChatKey) {
    const query = `
      UPDATE rag_chat_list
      SET isActive = FALSE, ModifiedAt = CURRENT_TIMESTAMP, ModifiedBy = 'system'
      WHERE rag_Chat_Key = $1
      RETURNING rag_Chat_Key;
    `;

    try {
      const result = await this.db.query(query, [ragChatKey]);
      return result.rowCount > 0;
    } catch (error) {
      console.error('Error soft-deleting chat:', error);
      throw new Error('Failed to delete chat');
    }
  }

  // Update chat name
  async updateChatName(ragChatKey, newChatName, modifiedBy) {
    const query = `
      UPDATE rag_chat_list
      SET chatname = $1,
          ModifiedAt = CURRENT_TIMESTAMP,
          ModifiedBy = $2
      WHERE rag_Chat_Key = $3
      RETURNING rag_Chat_Key, chatname, ModifiedAt, ModifiedBy;
    `;

    try {
      const result = await this.db.query(query, [newChatName, modifiedBy, ragChatKey]);
      return result.rows[0];
    } catch (error) {
      console.error('Error updating chat name:', error);
      throw new Error('Failed to update chat name');
    }
  }
}

module.exports = RagChatListRepository;