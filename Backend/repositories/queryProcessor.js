// src/lib/queryProcessor.js
const VectorStore = require('../db/vectorStore');
const Gemini = require('../services/aiService');

const vectorStore = new VectorStore();
// const gemini = new Gemini();

/**
 * Processes a user question, embeds it, and finds relevant data in ChromaDB.
 * @param {string} question - The user's question.
 * @param {number} limit - The number of results to return.
 * @returns {Promise<Array<{ id: string, text: string, metadata: object, score: number }>>} - The relevant data.
 */
async function queryChromaDB(question, limit = 5, aiObject, model, ragChatKey) {
  try {
    // Step 1: Generate embedding for the user question
    const questionEmbedding = await aiObject.generateEmbedding(question, model);

    // Step 2: Initialize ChromaDB collection
    await vectorStore.initialize();

    // Step 3: Query ChromaDB for relevant documents with ragChatKey filter
    const queryParams = {
      queryEmbeddings: [questionEmbedding],
      nResults: limit,
      include: ['metadatas', 'distances'],
    };

    if (ragChatKey) {
      queryParams.where = { ragChatKey: ragChatKey.toString() };
    }

    const results = await vectorStore.collection.query(queryParams);

    // Step 4: Format and return the results
    const formattedResults = results.ids[0].map((id, index) => ({
      id: id, // Document ID
      text: results.metadatas[0][index].text, // Fetch text from metadata
      metadata: results.metadatas[0][index], // Full metadata object
      score: results.distances[0][index], // Similarity score
    }));

    return formattedResults;
  } catch (error) {
    console.error('Error querying ChromaDB:', error.message);
    throw error;
  }
}

module.exports = { queryChromaDB };
