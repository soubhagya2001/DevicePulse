const express = require("express");
const router = express.Router();
const MqttController = require("../controllers/MqttController");

const mqttController = new MqttController();

// GET all available broker types
router.get("/broker-types", (req, res) => mqttController.getBrokerTypes(req, res));

// POST connect to a broker with topics
router.post("/connect", (req, res) => mqttController.connectBroker(req, res));

// GET all brokers connected by a user
router.get("/brokers/:userId", (req, res) => mqttController.getUserBrokers(req, res));

// DELETE broker by id
router.delete("/broker/:id",(req,res) => mqttController.deleteBroker(req,res));

module.exports = router;
