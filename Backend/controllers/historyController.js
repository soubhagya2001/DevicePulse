const timescaleService = require("../services/timescaleService");

class HistoryController {
    async getHistory(req, res) {
        try {
            const { tagName, tagNames, device, startDate, endDate, limit, offset } = req.query;
            const filters = {
                tagName,
                tagNames: tagNames ? tagNames.split(',') : [],
                device,
                startDate,
                endDate,
                limit: limit ? parseInt(limit) : 100,
                offset: offset ? parseInt(offset) : 0
            };
            const result = await timescaleService.getHistory(filters);
            res.json(result);
        } catch (err) {
            console.error("[HistoryController] Error:", err.message);
            res.status(500).json({ error: "Failed to fetch historical data" });
        }
    }

    async getDevices(req, res) {
        try {
            const devices = await timescaleService.getDevices();
            res.json(devices);
        } catch (err) {
            console.error("[HistoryController] Error fetching devices:", err.message);
            res.status(500).json({ error: "Failed to fetch source devices" });
        }
    }
}

module.exports = new HistoryController();
