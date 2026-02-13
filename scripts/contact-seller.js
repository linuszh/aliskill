#!/usr/bin/env node
/**
 * Alibaba Contact Seller
 * Opens a product page and initiates contact with the seller
 * 
 * Usage: node scripts/contact-seller.js --product-url "URL" --message "Your inquiry"
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const productUrl = args.includes('--product-url') 
  ? args[args.indexOf('--product-url') + 1] 
  : null;
const message = args.includes('--message') 
  ? args[args.indexOf('--message') + 1] 
  : 'I am interested in this product. Please send me a quote.';

const DATA_DIR = path.join(__dirname, '..', 'data');
const OFFERS_FILE = path.join(DATA_DIR, 'offers.json');
const AUTH_FILE = path.join(DATA_DIR, 'auth-state.json');

if (!productUrl) {
  console.error('Error: --product-url is required');
  process.exit(1);
}

async function contactSeller() {
  // Ensure data directory exists
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  // Load existing offers
  let offers = [];
  if (fs.existsSync(OFFERS_FILE)) {
    offers = JSON.parse(fs.readFileSync(OFFERS_FILE, 'utf8'));
  }

  // Check for saved auth state
  const hasAuth = fs.existsSync(AUTH_FILE);
  
  const browser = await chromium.launch({ 
    headless: false,
    args: ['--disable-blink-features=AutomationControlled']
  });

  const context = hasAuth 
    ? await browser.newContext({ storageState: AUTH_FILE })
    : await browser.newContext();
  
  const page = await context.newPage();

  try {
    console.log(`Navigating to: ${productUrl}`);
    await page.goto(productUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });

    // Wait for page to load
    await page.waitForSelector('body', { timeout: 30000 });

    // Look for contact/chat button
    const contactButton = await page.$('button[class*="contact"], a[class*="contact"], [class*="inquiry"], [class*="chat"]');
    
    if (contactButton) {
      console.log('Found contact button, clicking...');
      await contactButton.click();
      
      // Wait for message input
      await page.waitForSelector('textarea, input[type="text"], [contenteditable="true"]', { timeout: 10000 });
      
      // Find message input
      const messageInput = await page.$('textarea, input[type="text"], [contenteditable="true"]');
      if (messageInput) {
        await messageInput.fill(message);
        console.log('Message entered. Please click send manually.');
      }
    } else {
      console.log('No contact button found. Please initiate contact manually.');
      console.log('Waiting for you to send the message...');
    }

    // Extract product info
    const productInfo = await page.evaluate(() => {
      const title = document.querySelector('h1, [class*="title"]')?.textContent?.trim() || 'Unknown Product';
      const supplier = document.querySelector('[class*="company"], [class*="seller"], [class*="supplier"]')?.textContent?.trim() || 'Unknown Supplier';
      return { title, supplier, url: window.location.href };
    });

    // Create offer record
    const offer = {
      id: `offer-${Date.now()}`,
      product: productInfo.title,
      supplier: productInfo.supplier,
      url: productInfo.url,
      message: message,
      status: 'sent',
      createdAt: new Date().toISOString(),
      response: null,
    };

    // Save offer
    offers.push(offer);
    fs.writeFileSync(OFFERS_FILE, JSON.stringify(offers, null, 2));

    // Save auth state for future use
    await context.storageState({ path: AUTH_FILE });

    console.log('\nOffer saved to:', OFFERS_FILE);
    console.log(JSON.stringify(offer, null, 2));

    // Keep browser open for user to complete action
    console.log('\nBrowser will stay open for 60 seconds. Complete your action in the browser.');
    await page.waitForTimeout(60000);

    return offer;

  } catch (error) {
    console.error('Contact failed:', error.message);
    throw error;
  } finally {
    await browser.close();
  }
}

contactSeller().catch(console.error);
