import { eq, getDb, profiles } from "@careeros/db";
import { Briefcase, FileText, Library } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { serverEnv } from "@/lib/env.server";
import { getUser } from "@/lib/supabase/server";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await getUser();
  if (!user) redirect("/login");

  // The Drizzle client bypasses RLS, so always scope by the signed-in user's id.
  const db = getDb(serverEnv().DATABASE_URL);
  const profile = await db.query.profiles.findFirst({ where: eq(profiles.id, user.id) });
  const name = profile?.fullName?.split(" ")[0];

  const stats = [
    { label: "Entries", value: 0, icon: Library },
    { label: "Bullets", value: 0, icon: FileText },
    { label: "Applications", value: 0, icon: Briefcase },
  ];

  return (
    <>
      <PageHeader
        title={name ? `Welcome back, ${name}` : "Welcome to CareerOS"}
        description="Build your knowledge base once, then tailor a grounded resume for every job."
        actions={
          <Button asChild>
            <Link href="/tailor">Tailor a resume</Link>
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon }) => (
          <Card key={label}>
            <CardHeader>
              <CardDescription className="flex items-center gap-2">
                <Icon className="size-4" aria-hidden />
                {label}
              </CardDescription>
              <CardTitle className="text-3xl">{value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>
      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Get started</CardTitle>
          <CardDescription>
            Your knowledge base is empty. Import an existing resume to fill it in a few minutes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" asChild>
            <Link href="/kb">Go to knowledge base</Link>
          </Button>
        </CardContent>
      </Card>
      {!profile ? (
        <p className="mt-6 text-sm text-destructive" role="status">
          No profile row was found for your account. Check that the database migrations ran
          (docs/SETUP.md).
        </p>
      ) : null}
    </>
  );
}
