import { FileText } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export const metadata = { title: "Tailor" };

export default function TailorPage() {
  return (
    <>
      <PageHeader
        title="Tailor a resume"
        description="Paste a job description and get a grounded, one-page resume."
      />
      <EmptyState
        icon={FileText}
        title="Tailoring is coming soon"
        description="Fill your knowledge base first. Every tailored bullet will cite the bullets it came from."
      />
    </>
  );
}
