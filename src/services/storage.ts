import fs from "node:fs";
import path from "node:path";

const SEEN_JOBS_PATH = path.resolve(process.cwd(), "seen-jobs.json");

export interface SeenJobsStore {
  seenIds: string[];
  updatedAt: string;
}

export function loadSeenJobIds(): Set<string> {
  if (!fs.existsSync(SEEN_JOBS_PATH)) {
    return new Set<string>();
  }

  try {
    const raw = fs.readFileSync(SEEN_JOBS_PATH, "utf-8");
    const parsed = JSON.parse(raw) as SeenJobsStore;
    return new Set<string>(Array.isArray(parsed.seenIds) ? parsed.seenIds : []);
  } catch {
    return new Set<string>();
  }
}

export function markJobAsSeen(seenSet: Set<string>, jobId: string): void {
  seenSet.add(jobId);
  const payload: SeenJobsStore = {
    seenIds: Array.from(seenSet),
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(SEEN_JOBS_PATH, JSON.stringify(payload, null, 2), "utf-8");
}