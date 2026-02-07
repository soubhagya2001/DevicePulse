// services/ragService.js
require('dotenv').config();

const { processUrl } = require('../utils/scrapping/urlProcessor');
const { queryChromaDB } = require('../repositories/queryProcessor');
const { Gemini } = require('./aiService');
const RagChatListRepository = require('../repositories/ragrepository');

class RagService {
  constructor(apiKey) {
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is required to initialize RagService.');
    }
    this.gemini = new Gemini(apiKey);
    this.embeddingModel = process.env.GEMINI_EMBEDDING_MODEL;
    this.generationModel = process.env.GEMINI_TEXT_GENERATE_MODEL || 'gemini-2.5-flash';
    this.ragChatListRepository = new RagChatListRepository();
  }

  /**
   * Processes a URL: scrapes, chunks, generates embeddings, and stores data in ChromaDB.
   */
  async addUrl(url, ragChatKey) {
    try {
      const { internalLinks, externalLinks } = await processUrl(url, ragChatKey);
      console.log('✅ URL processed and stored in ChromaDB');
      console.log('Internal links found:', internalLinks);
      console.log('External links found:', externalLinks);

      this.insertRagDocsDetails(ragChatKey, true, url, true);
      return { internalLinks, externalLinks };
    } catch (err) {
      console.error('❌ Failed to process URL:', err.message);
      throw err;
    }
  }

  /**
   * Asks a question using ChromaDB retrieval and AI generation.
   */
  async ask(question, userKey, selectedChatKey, userName, limit = 5) {
    try {
      // Step 1: Query ChromaDB with chat-specific filter
      const results = await queryChromaDB(question, limit, this.gemini, this.embeddingModel, selectedChatKey);

      if (!results || results.length === 0) {
        return 'No relevant information found in the database.';
      }

      // Step 2: Generate AI response
      const aiAnswer = await this.generateAIResponse(
        question,
        results,
        this.gemini,
        this.generationModel
      );

      // console.log(`Question : ${question}, answer : ${aiAnswer}`);
      this.insertChatMessages(userKey, question, aiAnswer, selectedChatKey, userName);

      return aiAnswer;
    } catch (error) {
      console.error('Error in RagService.ask:', error.message);
      return 'Error generating AI response.';
    }
  }

  async generateAIResponse(question, results, aiModel, modelName, systemPrompt, userPrompt) {
    try {
      // Step 1: Define default prompts (if not provided)
      const defaultSystemPrompt =
        'You are an AI support agent expert in providing support to users on behalf of a webpage. Given the context about page content, reply to the user accordingly.';
      const defaultUserPrompt = 'Query: {question}\nURLs: {urls}\nRetrieved Context: {context}';

      // Step 2: Format the user prompt
      const urls = results.map((result) => result.url).join(', ');
      const context = results.map((result) => result.text).join('\n');

      const formattedUserPrompt = (userPrompt || defaultUserPrompt)
        .replace('{question}', question)
        .replace('{urls}', urls)
        .replace('{context}', context);

      // Step 3: Prepare the messages for the AI
      const messages = [
        { role: 'system', content: systemPrompt || defaultSystemPrompt },
        { role: 'user', content: formattedUserPrompt },
      ];

      // Step 4: Call the AI model to generate a response
      // Assuming the Gemini class has a `generateText` method
      const aiResponse = await aiModel.generateText(messages, modelName);

      // Step 5: Return the AI's response
      return aiResponse;
    } catch (error) {
      console.error('Error generating AI response:', error.message);
      throw error;
    }
  }

  async createChat(userId, chatName, insertedBy) {
    return await this.ragChatListRepository.insertChat(userId, chatName, insertedBy);
  }

  async getActiveChatsByUser(userKey) {
    return await this.ragChatListRepository.getChatsByUserKey(userKey);
  }

  async deleteChat(ragChatKey) {
    const deleted = await this.ragChatListRepository.deleteChat(ragChatKey);
    if (!deleted) {
      throw new Error(`Chat with key ${ragChatKey} not found or already deleted.`);
    }
    return { success: true, message: 'Chat deleted successfully' };
  }

  async renameChat(ragChatKey, newChatName, modifiedBy) {
    const updatedChat = await this.ragChatListRepository.updateChatName(
      ragChatKey,
      newChatName,
      modifiedBy
    );
    if (!updatedChat) {
      throw new Error(`Chat with key ${ragChatKey} not found.`);
    }
    return updatedChat;
  }

  //chat messagese
  async insertChatMessages(userKey, userMessage, aiMessage, chatListKey, insertedBy) {
    return await this.ragChatListRepository.insertChatMessage(
      userKey,
      userMessage,
      aiMessage,
      chatListKey,
      insertedBy
    );
  }

  //fetch user based chat messages
  async fetchChatMessages(userKey, chatListKey) {
    return await this.ragChatListRepository.getMessagesByUserKey(userKey, chatListKey);
  }

  //rag docs
  async insertRagDocsDetails(ragChatKey, isLinkStored, linkUrl, isActive) {
    console.log(isLinkStored === true);
    return await this.ragChatListRepository.insertDocument(
      ragChatKey,
      isLinkStored,
      linkUrl,
      isActive
    );
  }

  async getDocumentInfo(chatKey) {
    return await this.ragChatListRepository.getDocumentsByChatKey(chatKey);
  }
}

module.exports = RagService;

// =====================
// Example usage
// =====================
// (async () => {
//   const ragService = new RagService(process.env.GEMINI_API_KEY);

//   // 1️⃣ Process a URL and store in ChromaDB
//   await ragService.addUrl('https://axcend.com/');

//   // 2️⃣ Ask a question from the stored data
//   const answer = await ragService.ask('What products does Axcend Automation offer?');
//   console.log('AI Answer:', answer);
// })();
