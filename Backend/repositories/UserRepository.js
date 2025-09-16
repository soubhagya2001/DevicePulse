class UserRepository {
  constructor(db) {
    this.db = db;
  }

  async getAllFaceEncodings() {
    const query = "SELECT id, face_encoding FROM users";
    const result = await this.db.query(query);
    return result.rows;
  }

  async saveUser(name, email, passwordHash, faceEncoding) {
    const query = `
      INSERT INTO users (name, email, password_hash, face_encoding)
      VALUES ($1, $2, $3, $4)
      RETURNING id
    `;
    const values = [name, email, passwordHash, faceEncoding];
    const result = await this.db.query(query, values);
    return result.rows[0].id;
  }

  async getUserByEmail(email) {
    const query = `SELECT id, name, email, password_hash FROM users WHERE email = $1`;
    const result = await this.db.query(query, [email]);
    return result.rows[0];
  }
}

module.exports = UserRepository;
