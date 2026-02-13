---
name: alibaba
description: "Search Alibaba products, contact sellers for quotes, save offers to Google Drive. Use when sourcing products from Alibaba, requesting quotes from suppliers, or organizing supplier communications."
---

# Alibaba Sourcing Skill

Search Alibaba.com for products, contact sellers for quotes, and save offers to Google Drive.

## Prerequisites

```bash
# Install Playwright
npm install playwright
npx playwright install chromium

# Ensure gog skill is configured for Google Drive
gog auth list
```

## Features

### 1. Product Search
Search Alibaba for products matching your criteria.

```bash
node scripts/search.js "product name" --max-price 10 --min-moq 100
```

Returns JSON with:
- Product title
- Price range
- MOQ (Minimum Order Quantity)
- Supplier name
- Product URL

### 2. Contact Seller
Send an inquiry to a seller requesting a quote.

```bash
node scripts/contact-seller.js \
  --product-url "https://www.alibaba.com/product-detail/..." \
  --message "Looking for 500pcs. What's your best price?"
```

Tracks the conversation in `data/offers.json`.

### 3. Save Offer to Google Drive
Upload offer details to Google Drive for record-keeping.

```bash
node scripts/save-offer.js \
  --data '{"id":"offer-123","supplier":"ABC Trading","price":"$2.50/unit","moq":500}' \
  --folder "Alibaba Offers"
```

## Authentication

First run of `contact-seller.js` requires Alibaba login:
1. Script opens a browser
2. Log in manually to Alibaba
3. Session is saved to `data/auth-state.json`
4. Subsequent runs use saved session

## Security Notes

- **Credentials**: Alibaba session stored locally in `data/auth-state.json`
- **Rate Limiting**: Respect Alibaba's terms of service
- **Selectors**: DOM selectors may need updates as Alibaba changes their site

## Workflow Example

```bash
# 1. Search for products
node scripts/search.js "bamboo cutting board" --max-price 5

# 2. Contact seller
node scripts/contact-seller.js \
  --product-url "https://www.alibaba.com/product-detail/123.html" \
  --message "Need 1000pcs for first order. What's your best FOB price?"

# 3. Save the offer
node scripts/save-offer.js \
  --data '{"id":"bamboo-001","supplier":"BambooCraft Co","price":"$3.20 FOB","moq":1000}' \
  --folder "Alibaba Offers/Bamboo Products"
```

## File Structure

```
aliskill/
├── SKILL.md              # This file
├── scripts/
│   ├── search.js         # Product search
│   ├── contact-seller.js # Contact sellers
│   └── save-offer.js     # Save to Google Drive
└── data/
    ├── offers.json       # Local offer tracking
    └── auth-state.json   # Alibaba session (created on first login)
```
