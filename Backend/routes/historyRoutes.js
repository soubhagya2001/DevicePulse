const express = require("express");
const router = express.Router();
const historyController = require("../controllers/historyController");

router.get("/data", (req, res) => historyController.getHistory(req, res));
router.get("/devices", (req, res) => historyController.getDevices(req, res));

module.exports = router;
