import { z } from "zod";

export const Seniority = z.enum(["intern", "new_grad", "junior", "mid", "senior"]);

/** Output of the job-description analysis step (Haiku, tool use). */
export const JobAnalysis = z.object({
  company: z.string(),
  title: z.string(),
  seniority: Seniority,
  requiredSkills: z.array(z.string()),
  preferredSkills: z.array(z.string()),
  responsibilities: z.array(z.string()),
  keywords: z.array(z.string()),
  domain: z.string().optional(),
  location: z.string().optional(),
});

export type Seniority = z.infer<typeof Seniority>;
export type JobAnalysis = z.infer<typeof JobAnalysis>;
