// src/lib/urlProcessor.js
const Scraper = require('./scraper');
const Chunker = require('./chunker');
const VectorStore = require('../../db/vectorStore');
const { Gemini } = require('../../services/aiService');
const { generateChunkId } = require('../scrapping/chunkManager');
const { CHUNKING } = require('../../configurations/scrapConfigurations');
require('dotenv').config();

const scraper = new Scraper();
const chunker = new Chunker();
const vectorStore = new VectorStore();
const gemini = new Gemini(process.env.GEMINI_API_KEY);


function normalizeUrl(url) {
  return new URL(url).origin + new URL(url).pathname.replace(/\/$/, ''); // Remove trailing slashes
}


function cleanHTML(text) {
  // Remove scripts and styles
  text = text.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '');
  text = text.replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '');
  // Remove remaining HTML tags
  text = text.replace(/<[^>]+>/g, '');
  // Collapse whitespace
  return text.replace(/\s+/g, ' ').trim();
}


function chunkTextByBytes(text, maxBytes = 30000) {
  const encoder = new TextEncoder();
  const chunks = [];
  let start = 0;

  while (start < text.length) {
    let end = start;
    let size = 0;

    while (end < text.length) {
      const charBytes = encoder.encode(text[end]).length;
      if (size + charBytes > maxBytes) break;
      size += charBytes;
      end++;
    }

    const chunk = text.slice(start, end).trim();
    if (chunk) chunks.push(chunk);
    start = end;
  }

  return chunks;
}


async function processUrl(url, ragChatKey) {
  const processedUrls = new Set(); // Track processed URLs

  try {
    // Step 1: Scrape the URL
    const html = await scraper.fetchHTML(url);
    const { head, body } = scraper.extractContent(html);

    // Step 2: Extract all links (internal and external)
    const baseUrl = new URL(url).origin;
    const { internalLinks, externalLinks } = scraper.extractAllLinks(html, baseUrl);

    // Step 3: Process the main URL (chunk, embed, and store)
    await processAndStoreData(url, head, body, ragChatKey);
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
        await processAndStoreData(link, linkHead, linkBody, ragChatKey);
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


async function processAndStoreData(url, head, body, ragChatKey) {
  // Step 1: Clean HTML and chunk the body content by bytes
  const cleanedBody = cleanHTML(body);
  const chunks = chunkTextByBytes(cleanedBody, 30000);

  // Step 2: Generate embeddings for each chunk
  const validChunks = [];
  const embeddings = [];

  for (const chunk of chunks) {
    try {
      const embedding = await gemini.generateEmbedding(chunk, process.env.GEMINI_EMBEDDING_MODEL);
      if (embedding) {
        embeddings.push(embedding);
        validChunks.push(chunk);
      }
    } catch (err) {
      console.error(`Error embedding chunk: ${err.message}`);
    }
  }

  // If no embeddings were generated, we cannot store anything
  if (embeddings.length === 0) {
    console.error(`❌ No valid embeddings generated for URL: ${url}`);
    throw new Error('Could not generate any embeddings for this content.');
  }

  // Step 3: Generate IDs for each valid chunk
  const ids = validChunks.map((_, index) => generateChunkId(url, index, ragChatKey));

  // Step 4: Prepare metadata for each valid chunk
  const metadatas = validChunks.map((chunk) => ({
    text: chunk,
    url,
    head,
    ragChatKey: ragChatKey.toString(),
  }));

  // Step 5: Store chunks in ChromaDB
  await vectorStore.initialize();
  await vectorStore.addDocuments(ids, embeddings, metadatas);

  console.log(`✅ Successfully processed and stored ${embeddings.length} chunks for URL: ${url}`);
}

module.exports = { processUrl };
