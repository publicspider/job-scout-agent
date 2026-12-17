import type { CareerSource } from "../config/sources.js";

export interface FetchedJob {
  id: string;
  title: string;
  company: string;
  location?: string | undefined;
  url: string;
  description: string;
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchGreenhouseJobs(source: CareerSource): Promise<FetchedJob[]> {
  if (!source.boardToken) return [];
  const endpoint = `https://boards-api.greenhouse.io/v1/boards/${source.boardToken}/jobs?content=true`;
  const res = await fetch(endpoint);
  if (!res.ok) {
    console.warn(`Greenhouse fetch failed for ${source.companyName}: HTTP ${res.status}`);
    return [];
  }

  const data = (await res.json()) as {
    jobs?: Array<{
      id: number | string;
      title: string;
      absolute_url: string;
      location?: { name?: string };
      content?: string;
    }>;
  };

  return (data.jobs ?? []).map((item) => ({
    id: `gh:${source.boardToken}:${item.id}`,
    title: item.title,
    company: source.companyName,
    location: item.location?.name,
    url: item.absolute_url,
    description: stripHtml(item.content ?? item.title).slice(0, 6000),
  }));
}

async function fetchLeverJobs(source: CareerSource): Promise<FetchedJob[]> {
  if (!source.boardToken) return [];
  const endpoint = `https://api.lever.co/v0/postings/${source.boardToken}?mode=json`;
  const res = await fetch(endpoint);
  if (!res.ok) {
    console.warn(`Lever fetch failed for ${source.companyName}: HTTP ${res.status}`);
    return [];
  }

  const items = (await res.json()) as Array<{
    id: string;
    text: string;
    hostedUrl: string;
    categories?: { location?: string };
    descriptionPlain?: string;
    description?: string;
  }>;

  return items.map((item) => ({
    id: `lever:${source.boardToken}:${item.id}`,
    title: item.text,
    company: source.companyName,
    location: item.categories?.location,
    url: item.hostedUrl,
    description: stripHtml(item.descriptionPlain ?? item.description ?? item.text).slice(0, 6000),
  }));
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
export async function fetchJobsFromGoogleWeb(
  queries: string[],
  apiKey: string | undefined = process.env.SERPAPI_KEY
): Promise<FetchedJob[]> {
  if (!apiKey) {
    console.warn("SERPAPI_KEY is missing in .env — skipping Google web search.");
    return [];
  }

  const allJobs: FetchedJob[] = [];

  for (const q of queries) {
    try {
      const params = new URLSearchParams({
        engine: "google",
        q,
        gl: "il",
        hl: "en",
        tbs: "qdr:m",
        api_key: apiKey,
      });

      const res = await fetch(`https://serpapi.com/search.json?${params.toString()}`);
      if (!res.ok) {
        console.warn(`SerpApi web search failed for "${q}": HTTP ${res.status}`);
        continue;
      }

      const data = (await res.json()) as {
        error?: string;
        organic_results?: Array<{
          position?: number;
          title?: string;
          link?: string;
          snippet?: string;
          displayed_link?: string;
        }>;
      };

      if (data.error) {
        console.warn(`SerpApi web error for "${q}":`, data.error);
        continue;
      }

      console.log(`Web query "${q}" -> ${data.organic_results?.length ?? 0} results`);

      for (const item of data.organic_results ?? []) {
        if (!item.link || !item.title) continue;
        allJobs.push({
          id: `gweb:${item.link}`,
          title: item.title.trim(),
          company: item.displayed_link?.trim() || "Google Web",
          location: "Israel",
          url: item.link,
          description: [
            `Title: ${item.title.trim()}`,
            `Source: ${item.displayed_link ?? ""}`,
            item.snippet ?? "",
          ]
            .join("\n")
            .slice(0, 6000),
        });
      }
    } catch (err) {
      console.warn(`Error searching Google web for "${q}":`, err);
    }
  }

  return allJobs;
}
export async function fetchJobsFromGoogleJobs(
  queries: string[],
  location = "Israel"
): Promise<FetchedJob[]> {
  const apiKey = process.env.SERPAPI_KEY;
  if (!apiKey) {
    console.warn("SERPAPI_KEY is missing in .env — skipping Google Jobs search.");
    return [];
  }

  const allJobs: FetchedJob[] = [];

  for (const q of queries) {
    let attempt = 0;
    const maxRetries = 3;

    while (true) {
      try {
  const params = new URLSearchParams({
  engine: "google_jobs",
  q,
  location,
  api_key: apiKey,
});

        const res = await fetch(`https://serpapi.com/search.json?${params.toString()}`);

        if (res.status === 503 || res.status === 429) {
       attempt++;
       if (attempt > maxRetries) {
         const errBody = await res.text();
         console.warn(
           `SerpApi search failed for "${q}": HTTP ${res.status} after ${maxRetries} retries — ${errBody}`
         );
         break;
       }
       const delayMs = attempt * 2000;
       console.warn(
         `SerpApi busy (${res.status}) for "${q}", retrying in ${delayMs}ms (attempt ${attempt}/${maxRetries})...`
       );
       await sleep(delayMs);
       continue;
     }

     if (!res.ok) {
       const errBody = await res.text();
       console.warn(`SerpApi search failed for "${q}": HTTP ${res.status} — ${errBody}`);
       break;
     }
       const data = (await res.json()) as {
          error?: string;
          jobs_results?: Array<{
            job_id?: string;
            title?: string;
            company_name?: string;
            location?: string;
            description?: string;
            share_link?: string;
            related_links?: Array<{ link?: string }>;
            apply_options?: Array<{ link?: string }>;
          }>;
        };

        if (data.error) {
          console.warn(`SerpApi error for "${q}":`, data.error);
          break;
        }
        console.log(`Query "${q}" -> ${data.jobs_results?.length ?? 0} results`);

        for (const item of data.jobs_results ?? []) {
          const title = item.title?.trim() || "משרה ללא כותרת";
          const company = item.company_name?.trim() || "חברה לא מצוינת";
          const url =
            item.apply_options?.[0]?.link ||
            item.share_link ||
            item.related_links?.[0]?.link ||
            "";
          const uniqueId = item.job_id
            ? `gjobs:${item.job_id}`
            : `gjobs:${company}:${title}:${item.location ?? ""}`;

          allJobs.push({
            id: uniqueId,
            title,
            company,
            location: item.location,
            url,
            description: [
              `Title: ${title}`,
              `Company: ${company}`,
              `Location: ${item.location ?? "Not specified"}`,
              item.description ?? "",
            ]
              .join("\n")
              .slice(0, 6000),
          });
        }
        break;
      } catch (err) {
        console.warn(`Error searching Google Jobs for "${q}":`, err);
        break;
      }
    }
  }

  return allJobs;
}

export async function fetchJobsFromSource(source: CareerSource): Promise<FetchedJob[]> {
  try {
    if (source.ats === "greenhouse") {
      return await fetchGreenhouseJobs(source);
    }
    if (source.ats === "lever") {
      return await fetchLeverJobs(source);
    }

    const res = await fetch(source.careersUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) JobScoutAgent/1.0",
      },
    });

    if (!res.ok) {
      console.warn(`Could not fetch ${source.companyName} (${source.careersUrl}): HTTP ${res.status}`);
      return [];
    }

    const html = await res.text();
    const cleanText = stripHtml(html);

    if (cleanText.length < 150) {
      console.warn(
        `Page content too short or rendered client-side for ${source.companyName}: ${source.careersUrl}`
      );
      return [];
    }

    return [
      {
        id: `page:${source.id}:${source.careersUrl}`,
        title: `משרות פתוחות - ${source.companyName}`,
        company: source.companyName,
        url: source.careersUrl,
        description: cleanText.slice(0, 6000),
      },
    ];
  } catch (err) {
    console.warn(`Failed fetching ${source.companyName} (${source.careersUrl}):`, err);
    return [];
  }
}