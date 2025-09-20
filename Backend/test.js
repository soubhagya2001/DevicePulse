// // testUrlProcessor.js
require('dotenv').config();
const { processUrl } = require('./utils/scrapping/urlProcessor');

(async () => {
  try {
    const url = 'https://axcend.com/'; // 🔹 replace with your test URL
    const { internalLinks, externalLinks } = await processUrl(url);
    console.log('✅ URL processed and stored in ChromaDB');
    console.log('Internal links found:', internalLinks);
    console.log('External links found:', externalLinks);
  } catch (err) {
    console.error('❌ Failed to process URL:', err.message);
  }
})();

const { queryChromaDB } = require('./repositories/queryProcessor');
const { generateAIResponse } = require('./services/aiResponseGenerator');
const { Gemini } = require('./services/aiService');
require('dotenv').config();

const gemini = new Gemini(process.env.GEMINI_API_KEY);

async function askQuestion(question) {
  try {
    // Step 1: Query ChromaDB for relevant data
    const results = await queryChromaDB(question, 5, gemini, process.env.GEMINI_EMBEDDING_MODEL);

    if (!results || results.length === 0) {
      return 'No relevant information found in the database.';
    }

    // Step 2: Generate AI response using the retrieved data
    const aiAnswer = await generateAIResponse(
      question,
      results,
      gemini,
      'gemini-2.5-flash' // or whichever model you prefer
    );

    return aiAnswer;
  } catch (error) {
    console.error('Error asking question:', error.message);
    return 'Error generating AI response.';
  }
}

// Example usage
(async () => {
  const question = 'What products does Axcend Automation offer?';
  const answer = await askQuestion(question);
  console.log('AI Answer:', answer);
})();
