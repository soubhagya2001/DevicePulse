const RagService = require('../services/ragService');
require('dotenv').config();

const ragService = new RagService(process.env.GEMINI_API_KEY);

/**
 * Controller to add a URL to ChromaDB.
 */
async function addUrl(req, res) {
  const { url } = req.body;
  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }

  try {
    const { internalLinks, externalLinks } = await ragService.addUrl(url);
    res.json({
      message: 'URL processed and stored in ChromaDB',
      internalLinks,
      externalLinks,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

/**
 * Controller to ask a question and get AI response.
 */
async function askQuestion(req, res) {
  const { question } = req.body;
  if (!question) {
    return res.status(400).json({ error: 'Question is required' });
  }

  try {
    const answer = await ragService.ask(question);
    res.json({ answer });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

module.exports = {
  addUrl,
  askQuestion,
};
