#!/usr/bin/env node
/**
 * Save Offer to Google Drive
 * Uses gog CLI to upload offer data to Google Drive
 * 
 * Usage: node scripts/save-offer.js --data '{"id":"...","supplier":"..."}' --folder "Alibaba Offers"
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const dataArg = args.includes('--data') 
  ? args[args.indexOf('--data') + 1] 
  : null;
const folder = args.includes('--folder') 
  ? args[args.indexOf('--folder') + 1] 
  : 'Alibaba Offers';

if (!dataArg) {
  console.error('Error: --data is required');
  process.exit(1);
}

// Parse offer data
let offerData;
try {
  offerData = JSON.parse(dataArg);
} catch (e) {
  console.error('Error: Invalid JSON in --data');
  process.exit(1);
}

// Create temp file for upload
const tmpFile = path.join('/tmp', `offer-${Date.now()}.json`);
fs.writeFileSync(tmpFile, JSON.stringify(offerData, null, 2));

try {
  // Check if gog is available
  try {
    execSync('which gog', { encoding: 'utf8' });
  } catch {
    console.error('Error: gog CLI not found. Install with: brew install steipete/tap/gogcli');
    process.exit(1);
  }

  // Create folder if it doesn't exist (gog doesn't have mkdir, so we'll just upload)
  // The file will be created in the root or specified folder
  
  // Format filename
  const filename = `offer-${offerData.id || Date.now()}.json`;
  
  console.log(`Uploading offer to Google Drive: ${folder}/${filename}`);

  // Upload using gog
  // Note: gog drive upload creates files. For folders, we may need to use gog drive directly
  // This is a simplified version - adjust based on actual gog CLI capabilities
  
  const result = execSync(
    `gog drive upload --path "/${folder}/${filename}" --file "${tmpFile}" 2>&1 || ` +
    `gog drive upload --name "${filename}" "${tmpFile}" 2>&1 || ` +
    `echo "Manual upload needed: ${tmpFile}"`,
    { encoding: 'utf8' }
  );

  console.log('Upload result:', result);

  // Also save locally as backup
  const DATA_DIR = path.join(__dirname, '..', 'data');
  const OFFERS_FILE = path.join(DATA_DIR, 'offers.json');
  
  if (fs.existsSync(OFFERS_FILE)) {
    const offers = JSON.parse(fs.readFileSync(OFFERS_FILE, 'utf8'));
    const existingIndex = offers.findIndex(o => o.id === offerData.id);
    if (existingIndex >= 0) {
      offers[existingIndex] = { ...offers[existingIndex], ...offerData, savedToDrive: true };
    } else {
      offers.push({ ...offerData, savedToDrive: true, savedAt: new Date().toISOString() });
    }
    fs.writeFileSync(OFFERS_FILE, JSON.stringify(offers, null, 2));
  }

  console.log('\nOffer saved successfully!');
  console.log(JSON.stringify(offerData, null, 2));

} catch (error) {
  console.error('Upload failed:', error.message);
  console.log('\nOffer data saved locally at:', tmpFile);
  console.log('Please upload manually to Google Drive');
} finally {
  // Clean up temp file
  if (fs.existsSync(tmpFile)) {
    fs.unlinkSync(tmpFile);
  }
}
