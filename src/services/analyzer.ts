import { GoogleGenAI } from "@google/genai";
import { zodToJsonSchema } from "zod-to-json-schema";
import { candidateProfile } from "../config/profile.js";
import { jobAnalysisSchema, type JobAnalysis } from "../schemas/jobAnalysis.js";

const ai = new GoogleGenAI({});

export async function analyzeJobPosting(rawJobText: string): Promise<JobAnalysis> {
  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: `
You are a pragmatic technical job-matching evaluator.
Evaluate the following job posting strictly against the candidate profile.
Do not invent skills or experience the candidate does not have.
Be realistic about strict years-of-experience requirements.
Be realistic about strict years-of-experience requirements.
If a job strictly requires a completed B.Sc./B.A. degree 
(especially from a "top university") or active enrollment with 2+ remaining semesters, lower the matchScore significantly and explicitly flag it under redFlagsOrGaps.

Candidate Profile:
${JSON.stringify(candidateProfile, null, 2)}

Job Posting:
${rawJobText}
`,
    config: {
      responseMimeType: "application/json",
      responseJsonSchema: zodToJsonSchema(jobAnalysisSchema)
    }
  });

  if (!response.text) {
    throw new Error("Empty response from model");
  }

  const parsed = JSON.parse(response.text);
  return jobAnalysisSchema.parse(parsed);
}