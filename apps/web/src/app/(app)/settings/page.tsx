import { Settings } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export const metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader
        title="Settings"
        description="Profile header, template choice, usage and export."
      />
      <EmptyState
        icon={Settings}
        title="Settings are coming soon"
        description="You'll edit the contact header used on every resume here."
      />
    </>
  );
}
