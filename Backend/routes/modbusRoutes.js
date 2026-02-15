const express = require("express");
const router = express.Router();
const ModbusController = require("../controllers/ModbusController");

const modbusController = new ModbusController();

// GET all available Modbus broker types
router.get("/broker-types", (req, res) => modbusController.getBrokerTypes(req, res));

// POST connect to a Modbus broker with registers
router.post("/connect", (req, res) => modbusController.connectBroker(req, res));

// GET all Modbus brokers connected by a user
router.get("/brokers/:userId", (req, res) => modbusController.getUserBrokers(req, res));

// DELETE Modbus broker by id
router.delete("/broker/:id", (req, res) => modbusController.deleteBroker(req, res));

// GET Modbus broker by id
router.get("/get-detail/:id", (req, res) => modbusController.getBrokerDetailById(req, res));

module.exports = router;
