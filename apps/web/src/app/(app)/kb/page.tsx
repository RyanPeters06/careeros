import { Library } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export const metadata = { title: "Knowledge base" };

export default function KnowledgeBasePage() {
  return (
    <>
      <PageHeader
        title="Knowledge base"
        description="Every job, project, award and bullet you've ever written."
      />
      <EmptyState
        icon={Library}
        title="Your knowledge base is empty"
        description="Soon you'll be able to import your existing .tex, PDF or Word resumes and review what was extracted."
      />
    </>
  );
}
