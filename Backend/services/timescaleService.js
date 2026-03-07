const timescaleRepository = require("../repositories/timescaleRepository");

class TimescaleService {
    async saveTagData(tagName, value, device = 'SYSTEM') {
        try {
            // console.log(`[TimescaleService] Routing ${tagName} to Repository...`);
            await timescaleRepository.insertTagData(tagName, value, device);
        } catch (err) {
            console.error(`[TimescaleService] Error saving tag ${tagName}:`, err.message);
        }
    }

    async saveBatchData(tagValues, device = 'SIMULATOR') {
        for (const [tag, val] of Object.entries(tagValues)) {
            await this.saveTagData(tag, val, device);
        }
    }
}

module.exports = new TimescaleService();
