// src/database/vectorStore.js
const { ChromaClient } = require('chromadb');
const { CHROMADB } = require('../config/constants');

class VectorStore {
  constructor() {
    this.client = new ChromaClient({ path: CHROMADB.URL });
    this.collection = null;
  }

  /**
   * Initializes the ChromaDB collection.
   * @returns {Promise<void>}
   */
  async initialize() {
    this.collection = await this.client.getOrCreateCollection({
      name: CHROMADB.COLLECTION_NAME,
    });
  }

  /**
   * Adds documents to the ChromaDB collection as embeddings.
   * @param {string[]} ids - The IDs of the documents.
   * @param {number[][]} embeddings - The embedding vectors.
   * @param {object[]} metadatas - The metadata for each document.
   * @param {number} batchSize - The number of documents to insert per batch.
   * @param {number} timeout - The timeout for each batch operation (in milliseconds).
   * @returns {Promise<void>}
   */
  async addDocuments(ids, embeddings, metadatas, batchSize = 100, timeout = 60000) {
    if (!this.collection) {
      throw new Error('Collection not initialized. Call initialize() first.');
    }

    for (let i = 0; i < ids.length; i += batchSize) {
      const batchIds = ids.slice(i, i + batchSize);
      const batchEmbeddings = embeddings.slice(i, i + batchSize);
      const batchMetadatas = metadatas.slice(i, i + batchSize);

      console.log(`Inserting batch ${i / batchSize + 1}...`);

      try {
        await Promise.race([
          this.collection.add({
            ids: batchIds,
            embeddings: batchEmbeddings,
            metadatas: batchMetadatas,
          }),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('ChromaDB operation timed out')), timeout)
          ),
        ]);
        console.log(`Batch ${i / batchSize + 1} inserted successfully.`);
      } catch (error) {
        console.error(`Error inserting batch ${i / batchSize + 1}:`, error.message);
        throw error;
      }
    }
  }
}

module.exports = VectorStore;
