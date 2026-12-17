# Job Scout Agent

A small CLI tool built with TypeScript and Node.js to search for job openings via SerpApi, filter out unwanted domains and duplicates, and score listings against personal search criteria using the Gemini API.

## What It Does
- Queries job listings through SerpApi based on defined search terms.
- Skips already-seen postings and blocked domains/aggregators.
- Uses Gemini API to review and rank matching roles according to custom rules.

## Setup
1. Install dependencies:
   ```bash
   npm install

2. Copy `.env.example` to `.env` and fill in your API keys:
   ```bash
   cp .env.example .env
