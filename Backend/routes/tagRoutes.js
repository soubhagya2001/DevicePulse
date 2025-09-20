const express = require("express");
const router = express.Router();
const TagController = require("../controllers/tagControllers");

const tagController = new TagController();

//get all tag variables
router.get("/", (req, res) => tagController.getAllTags(req, res));
router.get("/getAllTags", (req, res) => tagController.getTags(req, res));
router.post("/stream", (req, res) => tagController.streamTags(req, res));

module.exports = router;