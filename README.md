[job_scout_agent_readme.md](https://github.com/user-attachments/files/36518028/job_scout_agent_readme.md)# Job Scout Agent 🤖

An automated CLI pipeline built with **TypeScript** and **Node.js** that discovers, deduplicates, filters, and evaluates job postings using **SerpApi** and the **Gemini API**.

Designed to streamline the job search process by ingesting listings from external search results, maintaining a history of seen roles, blocking irrelevant domains, and scoring job fit against custom candidate criteria using structured LLM evaluation.

---

## ✨ Key Features

- **Automated Job Ingestion:** Queries external job listings via SerpApi.
- **Deduplication & History Tracking:** Persists previously processed roles locally so you only evaluate new opportunities.
- **Domain & Rule-Based Filtering:** Applies custom domain blocklists and filtering rules before analysis.
- **LLM-Powered Evaluation:** Uses the Gemini API to perform structured evaluation, scoring, and requirement flagging against a defined candidate profile.
- **Resilient Pipeline:** Includes error handling and rate-limit management for external API calls.

---

## 🛠️ Tech Stack

- **Language & Runtime:** TypeScript, Node.js
- **Search / Data Ingestion:** SerpApi
- **AI / Structured Analysis:** Google Gemini API
- **Tooling:** Git, npm, dotenv

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+ recommended)
- A [SerpApi](https://serpapi.com/) API key
- A [Google AI Studio / Gemini](https://aistudio.google.com/) API key

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/publicspider/job-scout-agent.git
   cd job-scout-agent
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Copy `.env.example` to a new file named `.env` and fill in your API keys:
   ```bash
   cp .env.example .env
   ```
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   SERPAPI_KEY=your_serpapi_key_here
   ```
   *(Never commit your `.env` file to version control.)*

### Usage

Run the agent from your terminal:
```bash
npm start
```
*(Or run the relevant build/dev script configured in your `package.json`, e.g., `npm run dev` or `npm run build`.)*

---

## 🔒 Security Note

- Sensitive credentials (such as `GEMINI_API_KEY` and `SERPAPI_KEY`) and local state files (e.g., `seen-jobs.json`) are excluded via `.gitignore`.
- Only `.env.example` is tracked in the repository as a configuration template.

---

## 👤 Author

**Koren Bar Yosef**
- GitHub: [@publicspider](https://github.com/publicspider)
