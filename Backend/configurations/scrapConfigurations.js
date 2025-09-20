require('dotenv').config();

module.exports = {
  // Web Scraping Constants
  SCRAPING: {
    TIMEOUT: parseInt(process.env.SCRAPING_TIMEOUT, 10) || 30000, // Timeout for web scraping requests (in milliseconds)
    USER_AGENT:
      process.env.SCRAPING_USER_AGENT ||
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/117.0.0.0 Safari/537.36',
  },

  // ChromaDB Constants
  CHROMADB: {
    URL: process.env.CHROMADB_URL || 'http://localhost:8000',
    COLLECTION_NAME: process.env.CHROMADB_COLLECTION_NAME || 'web_scraped_data',
  },

  // Chunking Constants
  CHUNKING: {
    MAX_CHUNK_SIZE: parseInt(process.env.CHUNKING_MAX_SIZE, 10) || 500,
  },

  // Gemini AI Constants
  AI: {
    GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
    GEMINI_EMBEDDING_MODEL: process.env.GEMINI_EMBEDDING_MODEL || 'text-embedding-004',
    GEMINI_TEXT_GENERATE_MODEL: process.env.GEMINI_TEXT_GENERATE_MODEL || 'gemini-1.5-pro',
  },
};
