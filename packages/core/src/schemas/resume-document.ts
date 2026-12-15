import { z } from "zod";

/** Provenance status of a single bullet in a generated resume. */
export const BulletStatus = z.enum(["ok", "needs_approval", "user_edited"]);

export const ResumeBullet = z.object({
  text: z.string().min(1),
  // Every generated bullet must cite at least one knowledge-base bullet.
  sourceBulletIds: z.array(z.string().min(1)).min(1),
  status: BulletStatus,
});

export const ResumeItem = z.object({
  entryId: z.string().min(1),
  heading: z.string().min(1),
  subheading: z.string().optional(),
  dates: z.string().optional(),
  location: z.string().optional(),
  tech: z.array(z.string()).optional(),
  bullets: z.array(ResumeBullet),
});

export const SectionKind = z.enum([
  "education",
  "experience",
  "projects",
  "skills",
  "awards",
  "leadership",
  "custom",
]);

export const ResumeSection = z.object({
  kind: SectionKind,
  title: z.string().min(1),
  items: z.array(ResumeItem),
});

export const ResumeHeader = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  location: z.string().optional(),
  links: z.array(z.object({ label: z.string().min(1), url: z.string().url() })),
});

/** The LLM returns this JSON; packages/core renders it to .tex. Section order is meaningful. */
export const ResumeDocument = z.object({
  header: ResumeHeader,
  sections: z.array(ResumeSection),
});

export type BulletStatus = z.infer<typeof BulletStatus>;
export type ResumeBullet = z.infer<typeof ResumeBullet>;
export type ResumeItem = z.infer<typeof ResumeItem>;
export type SectionKind = z.infer<typeof SectionKind>;
export type ResumeSection = z.infer<typeof ResumeSection>;
export type ResumeHeader = z.infer<typeof ResumeHeader>;
export type ResumeDocument = z.infer<typeof ResumeDocument>;
