import { describe, expect, it } from "vitest";
import { JobAnalysis } from "./job-analysis";
import { ResumeDocument } from "./resume-document";

const validDoc = {
  header: {
    name: "Ada Lovelace",
    email: "ada@example.com",
    links: [{ label: "GitHub", url: "https://github.com/ada" }],
  },
  sections: [
    {
      kind: "experience",
      title: "Experience",
      items: [
        {
          entryId: "entry-1",
          heading: "Software Engineer Intern",
          subheading: "Analytical Engines Ltd",
          dates: "May 2026 – Aug 2026",
          bullets: [
            { text: "Built a thing that did 3x more", sourceBulletIds: ["b-1"], status: "ok" },
          ],
        },
      ],
    },
  ],
};

describe("ResumeDocument", () => {
  it("parses a valid document", () => {
    expect(ResumeDocument.parse(validDoc)).toEqual(validDoc);
  });

  it("rejects a bullet with no sourceBulletIds", () => {
    const doc = structuredClone(validDoc);
    doc.sections[0]!.items[0]!.bullets[0]!.sourceBulletIds = [];
    expect(ResumeDocument.safeParse(doc).success).toBe(false);
  });

  it("rejects an unknown bullet status", () => {
    const doc = structuredClone(validDoc) as {
      sections: { items: { bullets: { status: string }[] }[] }[];
    };
    doc.sections[0]!.items[0]!.bullets[0]!.status = "approved";
    expect(ResumeDocument.safeParse(doc).success).toBe(false);
  });

  it("rejects an unknown section kind", () => {
    const doc = structuredClone(validDoc) as { sections: { kind: string }[] };
    doc.sections[0]!.kind = "hobbies";
    expect(ResumeDocument.safeParse(doc).success).toBe(false);
  });
});

describe("JobAnalysis", () => {
  it("parses a minimal analysis", () => {
    const analysis = {
      company: "Acme",
      title: "SWE Intern",
      seniority: "intern",
      requiredSkills: ["TypeScript"],
      preferredSkills: [],
      responsibilities: ["Build features"],
      keywords: ["React"],
    };
    expect(JobAnalysis.parse(analysis)).toEqual(analysis);
  });

  it("rejects an unknown seniority", () => {
    const result = JobAnalysis.safeParse({
      company: "Acme",
      title: "SWE",
      seniority: "principal",
      requiredSkills: [],
      preferredSkills: [],
      responsibilities: [],
      keywords: [],
    });
    expect(result.success).toBe(false);
  });
});
