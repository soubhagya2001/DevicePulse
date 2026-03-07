const alertService = require("../services/alertService");

class AlertController {
    async createAlert(req, res) {
        try {
            const { userId, name, condition, notifyEmail, userName } = req.body;
            if (!userId || !name || !condition) {
                return res.status(400).json({ error: "Missing required fields" });
            }
            const id = await alertService.createAlert(userId, name, condition, notifyEmail, userName || 'user');
            res.json({ success: true, id });
        } catch (error) {
            console.error("[AlertController] createAlert error:", error.message);
            res.status(500).json({ error: error.message });
        }
    }

    async getUserAlerts(req, res) {
        try {
            const userId = req.params.userId;
            const alerts = await alertService.getUserAlerts(userId);
            res.json(alerts);
        } catch (error) {
            console.error("[AlertController] getUserAlerts error:", error.message);
            res.status(500).json({ error: error.message });
        }
    }

    async deleteAlert(req, res) {
        try {
            const id = req.params.id;
            const success = await alertService.deleteAlert(id);
            res.json({ success });
        } catch (error) {
            console.error("[AlertController] deleteAlert error:", error.message);
            res.status(500).json({ error: error.message });
        }
    }

    async updateAlert(req, res) {
        try {
            const { id, updates } = req.body;
            if (!id || !updates) {
                return res.status(400).json({ error: "Missing required fields" });
            }
            const updatedAlert = await alertService.updateAlert(id, updates);
            res.json({ success: true, alert: updatedAlert });
        } catch (error) {
            console.error("[AlertController] updateAlert error:", error.message);
            res.status(500).json({ error: error.message });
        }
    }

    async getAlertById(req, res) {
        try {
            const id = req.params.id;
            const alert = await alertService.getAlertById(id);
            if (!alert) return res.status(404).json({ error: "Alert not found" });
            res.json(alert);
        } catch (error) {
            console.error("[AlertController] getAlertById error:", error.message);
            res.status(500).json({ error: error.message });
        }
    }
}

module.exports = new AlertController();
