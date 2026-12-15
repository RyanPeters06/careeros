import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { publicEnv } from "@/lib/env";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  auth: "That sign-in link is invalid or has expired. Request a new one.",
  oauth: "Google sign-in failed. Try again or use an email link.",
  google_disabled: "Google sign-in isn't enabled yet. Use an email link.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const errorMessage = error ? (ERRORS[error] ?? ERRORS.auth) : undefined;

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">
            Sign in to Career<span className="text-primary">OS</span>
          </CardTitle>
          <CardDescription>We&apos;ll email you a magic link. No password needed.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {errorMessage ? (
            <p
              role="alert"
              className="rounded-md border border-destructive/50 px-3 py-2 text-sm text-destructive"
            >
              {errorMessage}
            </p>
          ) : null}
          <LoginForm
            next={safeRedirectPath(next)}
            googleEnabled={publicEnv().NEXT_PUBLIC_AUTH_GOOGLE_ENABLED}
          />
        </CardContent>
      </Card>
    </main>
  );
}
