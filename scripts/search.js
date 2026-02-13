#!/usr/bin/env node
/**
 * Alibaba Product Search
 * Searches Alibaba.com for products matching the query
 * 
 * Usage: node scripts/search.js "product name" [--max-price N] [--min-moq N]
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const query = args.find(a => !a.startsWith('--')) || 'product';
const maxPrice = args.includes('--max-price') 
  ? parseFloat(args[args.indexOf('--max-price') + 1]) 
  : null;
const minMoq = args.includes('--min-moq') 
  ? parseInt(args[args.indexOf('--min-moq') + 1]) 
  : null;

async function searchAlibaba() {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // Navigate to Alibaba search
    const searchUrl = `https://www.alibaba.com/trade/search?SearchText=${encodeURIComponent(query)}`;
    console.log(`Searching: ${searchUrl}`);
    await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });

    // Wait for products to load
    await page.waitForSelector('.organic-gallery-offer__outter, [class*="offer"]', { timeout: 30000 });

    // Extract product data
    const products = await page.evaluate(() => {
      const items = [];
      const productElements = document.querySelectorAll('.organic-gallery-offer__outter, [class*="offer"]');

      productElements.forEach((el, index) => {
        try {
          const titleEl = el.querySelector('.elements-title-normal, [class*="title"], h2 a');
          const priceEl = el.querySelector('.elements-offer-price-normal, [class*="price"]');
          const moqEl = el.querySelector('.elements-offer-minorder-normal, [class*="minorder"]');
          const supplierEl = el.querySelector('.elements-offer-seller-name, [class*="seller"], [class*="company"]');
          const linkEl = el.querySelector('a[href*="product-detail"]');

          if (titleEl && linkEl) {
            items.push({
              title: titleEl.textContent?.trim() || '',
              price: priceEl?.textContent?.trim() || 'Price on request',
              moq: moqEl?.textContent?.trim() || 'MOQ: Contact supplier',
              supplier: supplierEl?.textContent?.trim() || 'Unknown supplier',
              url: linkEl.href || '',
            });
          }
        } catch (e) {
          // Skip malformed items
        }
      });

      return items;
    });

    // Filter by price and MOQ if specified
    let filtered = products;
    if (maxPrice) {
      filtered = filtered.filter(p => {
        const match = p.price.match(/[\d.]+/);
        if (match) return parseFloat(match[0]) <= maxPrice;
        return true; // Keep if price can't be parsed
      });
    }
    if (minMoq) {
      filtered = filtered.filter(p => {
        const match = p.moq.match(/\d+/);
        if (match) return parseInt(match[0]) >= minMoq;
        return true;
      });
    }

    // Output results
    const output = {
      query,
      total: filtered.length,
      timestamp: new Date().toISOString(),
      products: filtered.slice(0, 20), // Limit to 20 results
    };

    console.log(JSON.stringify(output, null, 2));
    return output;

  } catch (error) {
    console.error('Search failed:', error.message);
    throw error;
  } finally {
    await browser.close();
  }
}

searchAlibaba().catch(console.error);
