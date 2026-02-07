const RagService = require('../services/ragService');
require('dotenv').config();

const ragService = new RagService(process.env.GEMINI_API_KEY);

/**
 * Controller to add a URL to ChromaDB.
 */
async function addUrl(req, res) {
  const { url, urls, ragChatKey } = req.body;
  if (!url && (!urls || !Array.isArray(urls))) {
    return res.status(400).json({ error: 'URL or URLs array is required' });
  }
  if (!ragChatKey) {
    return res.status(400).json({ error: 'ragChatKey is required' });
  }

  try {
    const urlList = urls || [url];
    const results = [];

    for (const link of urlList) {
      const { internalLinks, externalLinks } = await ragService.addUrl(link, ragChatKey);
      results.push({ url: link, success: internalLinks.length > 0 || externalLinks.length > 0 });
    }

    const allSuccessful = results.every((r) => r.success);
    res.json({
      success: allSuccessful,
      results,
      message: allSuccessful ? 'All URLs processed' : 'Some URLs failed to process',
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

/**
 * Controller to ask a question and get AI response.
 */
async function askQuestion(req, res) {
  const { question, userId, selectedChatId, userName } = req.body;

  if (!question) {
    return res.status(400).json({ error: 'Question is required' });
  }

  try {
    const answer = await ragService.ask(question, userId, selectedChatId, userName);
    res.json({ answer });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function createChat(req, res) {
  try {
    const { userId, chatName, insertedBy } = req.body;
    console.log(req.body);
    if (!userId || !chatName || !insertedBy) {
      return res.status(400).json({ error: 'userId, chatName, and insertedBy are required' });
    }

    const chat = await ragService.createChat(userId, chatName, insertedBy);
    res.status(201).json(chat);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function getActiveChats(req, res) {
  try {
    const userKey = req.params.userId;

    if (!userKey) {
      return res.status(400).json({ error: 'userId is required' });
    }

    const chats = await ragService.getActiveChatsByUser(userKey);
    res.status(200).json(chats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function renameChat(req, res) {
  try {
    const { ragChatKey } = req.params;
    const { newChatName, modifiedBy } = req.body;

    if (!newChatName || !modifiedBy) {
      return res.status(400).json({ error: 'newChatName and modifiedBy are required' });
    }

    const updated = await ragService.renameChat(ragChatKey, newChatName, modifiedBy);
    res.status(200).json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function deleteChat(req, res) {
  try {
    const { ragChatKey } = req.params;

    const result = await ragService.deleteChat(ragChatKey);
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function fetchChatMessages(req, res) {
  try {
    const userKey = req.params.userKey;
    const chatListKey = req.params.chatListKey;

    if (!userKey || !chatListKey) {
      return res.status(400).json({ error: 'Userkey and chat list key are required' });
    }

    const result = await ragService.fetchChatMessages(userKey, chatListKey);
    // console.log(result)
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

//get rag document info
async function fetchRagDocumentInfo(req, res) {
  try {
    const ragChatKey = req.params.ragChatKey;

    if (!ragChatKey) {
      return res.status(400).json({ error: 'Rag chat key is missing' });
    }

    const result = await ragService.getDocumentInfo(ragChatKey);
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

module.exports = {
  addUrl,
  askQuestion,
  getActiveChats,
  renameChat,
  deleteChat,
  createChat,
  fetchChatMessages,
  fetchRagDocumentInfo,
};
