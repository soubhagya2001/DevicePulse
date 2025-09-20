// routes/ragRoutes.js
const express = require('express');
const router = express.Router();
const { addUrl, askQuestion } = require('../controllers/ragController');

// Route to process and store a URL
router.post('/addUrl', addUrl);

// Route to ask a question based on stored data
router.post('/ask', askQuestion);

module.exports = router;
