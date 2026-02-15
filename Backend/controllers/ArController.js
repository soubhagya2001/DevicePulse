const arService = require('../services/arService');

class ArController {
    async createMapping(req, res) {
        try {
            const { userId, ...data } = req.body;
            if (!userId) return res.status(400).json({ error: "User ID is required" });
            const mapping = await arService.createMapping(userId, data);
            res.status(201).json(mapping);
        } catch (err) {
            console.error("[ArController] createMapping error:", err.message);
            res.status(500).json({ error: err.message });
        }
    }

    async getMappings(req, res) {
        try {
            const { userId } = req.params;
            const mappings = await arService.getMappings(userId);
            res.json(mappings);
        } catch (err) {
            console.error("[ArController] getMappings error:", err.message);
            res.status(500).json({ error: err.message });
        }
    }

    async updateMapping(req, res) {
        try {
            const { id } = req.params;
            const updates = req.body;
            const mapping = await arService.updateMapping(id, updates);
            res.json(mapping);
        } catch (err) {
            console.error("[ArController] updateMapping error:", err.message);
            res.status(500).json({ error: err.message });
        }
    }

    async deleteMapping(req, res) {
        try {
            const { id } = req.params;
            await arService.deleteMapping(id);
            res.json({ success: true });
        } catch (err) {
            console.error("[ArController] deleteMapping error:", err.message);
            res.status(500).json({ error: err.message });
        }
    }
}

module.exports = new ArController();
