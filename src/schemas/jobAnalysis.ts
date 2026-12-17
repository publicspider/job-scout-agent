import { z } from "zod";

export const jobAnalysisSchema = z.object({
  jobTitle: z.string(),
  companyOrSector: z.string(),
  matchScore: z.number().min(0).max(100),
  verdict: z.enum(["Strong Match", "Possible / Stretch", "Skip"]),
  recommendedTrack: z.enum(["Dev / Full-Stack", "QA / Automation", "Technical / Other", "None"]),
  reasonsForFit: z.array(z.string()),
  redFlagsOrGaps: z.array(z.string()),
  suggestedOutreachNote: z.string()
});

export type JobAnalysis = z.infer<typeof jobAnalysisSchema>;