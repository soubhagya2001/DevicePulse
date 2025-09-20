// src/lib/scraper.js
const axios = require('axios');
const https = require('https');
const cheerio = require('cheerio');
const { SCRAPING } = require('../../configurations/scrapConfigurations');

class Scraper {
  /**
   * Fetches the HTML content of a given URL.
   * @param {string} url - The URL to scrape.
   * @returns {Promise<string>} - The HTML content of the page.
   * @throws {Error} - If the request fails or times out.
   */
  async fetchHTML(url) {
    try {
      const response = await axios.get(url, {
        timeout: SCRAPING.TIMEOUT,
        headers: { 'User-Agent': SCRAPING.USER_AGENT },
        httpsAgent: new https.Agent({ rejectUnauthorized: false }), // Ignore SSL errors
      });
      return response.data;
    } catch (error) {
      console.error('Full error:', error); // Log the full error object
      throw new Error(`Failed to fetch HTML: ${error.message}`);
    }
  }

  /**
   * Extracts all links (internal and external) from the HTML content.
   * @param {string} html - The HTML content to extract links from.
   * @param {string} baseUrl - The base URL of the website.
   * @returns {object} - An object containing internal and external links.
   */
  extractAllLinks(html, baseUrl) {
    const $ = cheerio.load(html);
    const internalLinks = new Set();
    const externalLinks = new Set();

    $('a').each((_, element) => {
      const href = $(element).attr('href');
      if (href) {
        const absoluteUrl = new URL(href, baseUrl).href;
        if (absoluteUrl.startsWith(baseUrl)) {
          internalLinks.add(absoluteUrl);
        } else {
          externalLinks.add(absoluteUrl);
        }
      }
    });

    return {
      internalLinks: Array.from(internalLinks),
      externalLinks: Array.from(externalLinks),
    };
  }

  /**
   * Extracts the head, body, tail, and metadata from the HTML content.
   * @param {string} html - The HTML content to extract data from.
   * @returns {object} - An object containing head, body, tail, and metadata.
   */
  extractContent(html) {
    const $ = cheerio.load(html);

    // Extract <head> content
    const head = $('head').html();

    // Extract <body> content
    const body = $('body').html();

    // Extract metadata (e.g., title, description, keywords)
    const metadata = {
      title: $('head title').text(),
      description: $('head meta[name="description"]').attr('content'),
      keywords: $('head meta[name="keywords"]').attr('content'),
    };

    return {
      head,
      body,
      metadata,
    };
  }
}

module.exports = Scraper;
