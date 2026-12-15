import { Briefcase } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export const metadata = { title: "Applications" };

export default function ApplicationsPage() {
  return (
    <>
      <PageHeader
        title="Applications"
        description="Every application, linked to the exact resume you sent."
      />
      <EmptyState
        icon={Briefcase}
        title="No applications yet"
        description="Save a tailored resume and track it here, from applied to offer."
      />
    </>
  );
}
