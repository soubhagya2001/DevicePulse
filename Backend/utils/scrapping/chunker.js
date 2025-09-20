class Chunker {
  /**
   * Divides the text into chunks based on sentences and a maximum chunk size.
   * @param {string} text - The text to chunk.
   * @param {number} maxChunkSize - The maximum size of each chunk (in characters).
   * @returns {string[]} - An array of chunks.
   */
  chunkText(text, maxChunkSize) {
    const sentences = text.split('. '); // Simple sentence split
    const chunks = [];
    let currentChunk = '';

    for (const sentence of sentences) {
      if ((currentChunk + sentence).length <= maxChunkSize) {
        currentChunk += sentence + '. ';
      } else {
        chunks.push(currentChunk.trim());
        currentChunk = sentence + '. ';
      }
    }

    if (currentChunk) {
      chunks.push(currentChunk.trim());
    }

    return chunks;
  }
}

module.exports = Chunker;
