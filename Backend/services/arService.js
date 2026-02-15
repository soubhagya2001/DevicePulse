const ArRepository = require('../repositories/ArRepository');
const db = require('../db/db');

class ArService {
    constructor() {
        this.repository = new ArRepository(db);
    }

    async createMapping(userId, data) {
        return await this.repository.saveArMapping(userId, data);
    }

    async getMappings(userId) {
        return await this.repository.getUserArMappings(userId);
    }

    async updateMapping(id, updates) {
        return await this.repository.updateArMapping(id, updates);
    }

    async deleteMapping(id) {
        return await this.repository.deleteArMapping(id);
    }
}

module.exports = new ArService();
