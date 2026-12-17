import "dotenv/config";
import { INITIAL_CAREER_SOURCES } from "./config/sources.js";
import { fetchJobsFromGoogleWeb, fetchJobsFromSource, type FetchedJob } from "./services/fetcher.js";import { analyzeJobPosting } from "./services/analyzer.js";
import { loadSeenJobIds, markJobAsSeen } from "./services/storage.js";

const MIN_SCORE_TO_SHOW = 65;

const SEARCH_QUERIES = [
  'site:comeet.com/jobs ("Junior" OR "Entry" OR "Student" OR "Graduate") ("Software" OR "Full Stack" OR "Backend" OR "Frontend" OR "QA" OR "Automation" OR "Developer")',
  'site:boards.greenhouse.io ("Junior" OR "Entry" OR "New Grad" OR "0-2") ("Software" OR "Full Stack" OR "Backend" OR "Frontend" OR "QA" OR "Automation") ("Tel Aviv" OR "Israel")',
  'site:jobs.lever.co ("Junior" OR "Entry" OR "New Grad") ("Software" OR "Full Stack" OR "Backend" OR "Frontend" OR "QA" OR "Automation") ("Tel Aviv" OR "Israel")',
  'site:jobs.ashbyhq.com ("Software" OR "Full Stack" OR "QA") ("Tel Aviv" OR "Israel")',
  'site:apply.workable.com ("Junior" OR "Entry" OR "QA") ("Software" OR "Full Stack" OR "Developer") ("Tel Aviv" OR "Israel")',
  '("Elbit" OR "Elbit Systems" OR "IAI" OR "Israel Aerospace Industries" OR "Rafael") ("Junior" OR "Student" OR "New Grad" OR "Entry" OR "Software" OR "Full Stack" OR "Backend" OR "QA" OR "Automation" OR "Simulation" OR "C++" OR "C#") ("Israel" OR "Tel Aviv" OR "Haifa" OR "Holon" OR "Lod" OR "Beer Sheva")',
  'site:comeet.com/jobs ("Elbit" OR "IAI" OR "Rafael" OR "IWI" OR "Defense" OR "Security" OR "Cyber" OR "Simulation")',
];

const BLOCKED_DOMAINS = [
  "jobify360.co.il",
  "devjobs.co.il",
  "drushim.co.il",
  "alljobs.co.il",
  "secrethunter.io",
  "indeed.com",
  "glassdoor.",
  "hire-me.co.il",
  "jobmaster.co.il",
  "experis.",
  "sqlink.",
  "nisha.",
  "ethosia.",
  "gotfriends.",
  "linkedin.com",
];
function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function analyzeWithRetry(jobText: string, maxRetries = 3) {
  let attempt = 0;
  while (true) {
    try {
      return await analyzeJobPosting(jobText);
    } catch (err: any) {
      attempt++;
      const status = err?.status ?? err?.code;
      const isRetryable = status === 503 || status === 429;
      if (!isRetryable || attempt > maxRetries) {
        throw err;
      }
      const delayMs = attempt * 2000;
      console.warn(
        `Gemini busy (${status}), retrying in ${delayMs}ms (attempt ${attempt}/${maxRetries})...`
      );
      await sleep(delayMs);
    }
  }
}

async function main() {
  const seenIds = loadSeenJobIds();
  const candidates: FetchedJob[] = [];

  for (const source of INITIAL_CAREER_SOURCES) {
    console.log(`\n--- Scanning ${source.companyName} (${source.careersUrl}) ---`);
    const sourceJobs = await fetchJobsFromSource(source);
    candidates.push(...sourceJobs);
  }

 console.log(`\n--- Searching Google (Israel) ---`);
  const searchedJobs = await fetchJobsFromGoogleWeb(SEARCH_QUERIES);
  console.log(`Google search returned: ${searchedJobs.length} results`);
  candidates.push(...searchedJobs);

  for (const job of candidates) {
    if (seenIds.has(job.id)) {
      console.log(`Already seen: ${job.title} @ ${job.company}`);
      continue;
    }
const urlLower = job.url.toLowerCase();
    const isBlockedOrAggregator =
      BLOCKED_DOMAINS.some((domain) => urlLower.includes(domain)) ||
      /^\d+\+?\s/.test(job.title) ||
      job.title.includes("מקומות תעסוקה ב") ||
      urlLower.includes("/q-") ||
      urlLower.includes("/search");

    if (isBlockedOrAggregator) {
      markJobAsSeen(seenIds, job.id);
      console.log(`Skipped (job board / agency): ${job.title} (${job.url})`);
      continue;
    }
    const locLower = `${job.location ?? ""} ${job.description}`.toLowerCase();
const isClearlyUsOrRemoteOnly =
  locLower.includes(", fl") ||
  locLower.includes(", tx") ||
  locLower.includes(", ma") ||
  locLower.includes(", ny") ||
  locLower.includes(", ca") ||
  locLower.includes("united states") ||
  locLower.includes("central or eastern time") ||
  locLower.includes("eastern time") ||
  locLower.includes("pacific time");
    if (isClearlyUsOrRemoteOnly) {
      markJobAsSeen(seenIds, job.id);
      console.log(`Skipped (location): ${job.title} @ ${job.company} (${job.location})`);
      continue;
    }

    try {
      const analysis = await analyzeWithRetry(job.description);
      markJobAsSeen(seenIds, job.id);

      if (analysis.matchScore >= MIN_SCORE_TO_SHOW) {
        console.log(
          JSON.stringify(
            {
              title: job.title,
              company: job.company,
              location: job.location,
              sourceUrl: job.url,
              ...analysis,
            },
            null,
            2
          )
        );
      } else {
        console.log(
          `Skipped: ${job.title} @ ${job.company} — score ${analysis.matchScore} (${analysis.verdict})`
        );
      }
    } catch (err) {
      console.error(`Failed analyzing job "${job.title}" @ ${job.company}:`, err);
    }
  }
}

main().catch((err) => {
  console.error("Error running scout:", err);
  process.exit(1);
});