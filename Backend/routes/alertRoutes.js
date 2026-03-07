const express = require("express");
const router = express.Router();
const alertController = require("../controllers/AlertController");

// POST create a new alert rule
router.post("/rules", (req, res) => alertController.createAlert(req, res));

// GET all alert rules for a user
router.get("/rules/:userId", (req, res) => alertController.getUserAlerts(req, res));

// DELETE an alert rule
router.delete("/rules/:id", (req, res) => alertController.deleteAlert(req, res));

// PUT update an alert rule
router.put("/rules", (req, res) => alertController.updateAlert(req, res));

// GET a single alert rule
router.get("/rules/single/:id", (req, res) => alertController.getAlertById(req, res));

module.exports = router;
