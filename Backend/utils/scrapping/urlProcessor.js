// src/lib/urlProcessor.js
const Scraper = require('./scraper');
const Chunker = require('./chunker');
const VectorStore = require('../../db/vecctorStore');
const Gemini = require('../aiModel/gemini');
const { generateChunkId } = require('../scrapping/chunkManager');
const { CHUNKING } = require('../../configurations/scrapConfigurations');

const scraper = new Scraper();
const chunker = new Chunker();
const vectorStore = new VectorStore();
const gemini = new Gemini();

/**
 * Normalizes a URL by removing fragments and trailing slashes.
 * @param {string} url - The URL to normalize.
 * @returns {string} - The normalized URL.
 */
function normalizeUrl(url) {
  return new URL(url).origin + new URL(url).pathname.replace(/\/$/, ''); // Remove trailing slashes
}

/**
 * Processes a single URL: scrapes, chunks, generates embeddings, and stores data in the database.
 * @param {string} url - The URL to process.
 * @returns {Promise<{ internalLinks: string[], externalLinks: string[] }>} - Internal and external links.
 */
async function processUrl(url) {
  const processedUrls = new Set(); // Track processed URLs

  try {
    // Step 1: Scrape the URL
    const html = await scraper.fetchHTML(url);
    const { head, body } = scraper.extractContent(html);

    // Step 2: Extract all links (internal and external)
    const baseUrl = new URL(url).origin;
    const { internalLinks, externalLinks } = scraper.extractAllLinks(html, baseUrl);

    // Step 3: Process the main URL (chunk, embed, and store)
    await processAndStoreData(url, head, body);
    processedUrls.add(normalizeUrl(url)); // Mark the main URL as processed

    // Step 4: Process each internal link
    for (const link of internalLinks) {
      const normalizedLink = normalizeUrl(link);

      // Skip if the link has already been processed
      if (processedUrls.has(normalizedLink)) {
        console.log(`Skipping already processed URL: ${link}`);
        continue;
      }

      try {
        const linkHtml = await scraper.fetchHTML(link);
        const { head: linkHead, body: linkBody } = scraper.extractContent(linkHtml);
        await processAndStoreData(link, linkHead, linkBody);
        processedUrls.add(normalizedLink); // Mark the link as processed
      } catch (error) {
        console.error(`Failed to process ${link}:`, error.message);
      }
    }

    // Return all links
    return { internalLinks, externalLinks };
  } catch (error) {
    console.error(`Error processing URL ${url}:`, error.message);
    throw error;
  }
}

/**
 * Processes and stores data for a single URL.
 * @param {string} url - The URL to process.
 * @param {string} head - The <head> content of the page.
 * @param {string} body - The <body> content of the page.
 * @returns {Promise<void>}
 */
async function processAndStoreData(url, head, body) {
  // Step 1: Chunk the body content
  const chunks = chunker.chunkText(body, CHUNKING.MAX_CHUNK_SIZE);

  // Step 2: Generate embeddings for each chunk
  const embeddings = [];
  for (const chunk of chunks) {
    const embedding = await gemini.generateEmbedding(chunk);
    embeddings.push(embedding);
  }

  // Step 3: Generate IDs for each chunk
  const ids = chunks.map((_, index) => generateChunkId(url, index));

  // Step 4: Prepare metadata for each chunk
  const metadatas = chunks.map((chunk) => ({
    text: chunk,
    url,
    head,
  }));

  // Step 5: Store chunks in ChromaDB
  await vectorStore.initialize();
  await vectorStore.addDocuments(ids, embeddings, metadatas);

  console.log(`Data processed and stored for URL: ${url}`);
}

// /**
//  * Processes a user question, embeds it, and finds relevant data in ChromaDB.
//  * @param {string} question - The user's question.
//  * @param {number} limit - The number of results to return.
//  * @returns {Promise<Array<{ text: string, url: string, score: number }>>} - The relevant data.
//  */
// async function queryChromaDB(question, limit = 5) {
//   try {
//     // Step 1: Generate embedding for the user question
//     const questionEmbedding = await gemini.generateEmbedding(question);

//     // Step 2: Initialize ChromaDB collection
//     await vectorStore.initialize();

//     // Step 3: Query ChromaDB for relevant documents
//     const results = await vectorStore.collection.query({
//       queryEmbeddings: [questionEmbedding],
//       nResults: limit, // Number of results to return
//     });

//     // Step 4: Format and return the results
//     const formattedResults = results.ids[0].map((id, index) => ({
//       text: results.documents[0][index], // Document text
//       url: results.metadatas[0][index].url, // URL from metadata
//       score: results.distances[0][index], // Similarity score
//     }));

//     return formattedResults;
//   } catch (error) {
//     console.error("Error querying ChromaDB:", error.message);
//     throw error;
//   }
// }

// module.exports = { queryChromaDB };

module.exports = { processUrl };
