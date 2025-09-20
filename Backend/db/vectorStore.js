// src/database/vectorStore.js
const { ChromaClient } = require('chromadb');
const { CHROMADB } = require('../configurations/scrapConfigurations');

class VectorStore {
  constructor() {
    // Parse ChromaDB URL from config (supports http/https://host:port)
    const url = new URL(CHROMADB.URL);

    this.client = new ChromaClient({
      host: url.hostname,
      port: url.port || 8000, // default Chroma port
      ssl: url.protocol === 'https:',
    });

    this.collection = null;
  }

  async initialize() {
    this.collection = await this.client.getOrCreateCollection({
      name: CHROMADB.COLLECTION_NAME,
      // prevent Chroma from importing @chroma-core/default-embed
      embeddingFunction: {
        generate: async (texts) => {
          throw new Error(
            'No default embedding function configured. Please provide embeddings manually.'
          );
        },
      },
    });

    console.log(`✅ ChromaDB collection initialized: ${CHROMADB.COLLECTION_NAME}`);
  }

  /**
   * Adds documents to the ChromaDB collection as embeddings.
   * @param {string[]} ids - The IDs of the documents.
   * @param {number[][]} embeddings - The embedding vectors.
   * @param {object[]} metadatas - The metadata for each document.
   * @param {number} batchSize - The number of documents to insert per batch.
   * @param {number} timeout - The timeout for each batch operation (in ms).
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

      console.log(`📥 Inserting batch ${i / batchSize + 1}...`);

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

        console.log(`✅ Batch ${i / batchSize + 1} inserted successfully.`);
      } catch (error) {
        console.error(`❌ Error inserting batch ${i / batchSize + 1}:`, error.message);
        throw error;
      }
    }
  }
}

module.exports = VectorStore;
