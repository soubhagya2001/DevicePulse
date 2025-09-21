// routes/ragRoutes.js
const express = require('express');
const router = express.Router();
const {
  addUrl,
  askQuestion,
  getActiveChats,
  renameChat,
  deleteChat,
  createChat,
  fetchChatMessages,
  fetchRagDocumentInfo,
} = require('../controllers/ragController');

// Route to process and store a URL
router.post('/addRagUrl', addUrl);

// Route to ask a question based on stored data
router.post('/ask', askQuestion);

router.post('/chats', createChat); // Create new chat
router.get('/chats/:userId', getActiveChats); // Get active chats by user ID
router.put('/chats/:ragChatKey', renameChat); // Rename a chat
router.delete('/chats/:ragChatKey', deleteChat); // Soft delete a chat
router.get('/chats/fetchChatMessages/:userKey/:chatListKey', fetchChatMessages);
router.get('/chats/ragDocumentInfo/:ragChatKey', fetchRagDocumentInfo); //fetch rag document info

module.exports = router;
