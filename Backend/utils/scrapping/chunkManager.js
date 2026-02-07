// src/utils/generateChunkId.js
const crypto = require('crypto');

/**
 * Generates a consistent ID for a chunk based on the webpage URL and chunk index.
 * @param {string} url - The webpage URL.
 * @param {number} index - The chunk index.
 * @returns {string} - A consistent ID for the chunk.
 */
function generateChunkId(url, index, ragChatKey) {
  const content = ragChatKey ? `${url}-${ragChatKey}` : url;
  const hash = crypto.createHash('md5').update(content).digest('hex');
  return `chunk-${hash}-${index}`;
}

module.exports = { generateChunkId };
