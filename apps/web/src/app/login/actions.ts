"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { publicEnv } from "@/lib/env";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { status: "idle" | "sent" | "error"; message?: string };

async function callbackUrl(next: string): Promise<string> {
  const h = await headers();
  const origin =
    h.get("origin") ??
    `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const url = new URL("/auth/callback", origin);
  url.searchParams.set("next", safeRedirectPath(next));
  return url.toString();
}

const emailSchema = z.object({ email: z.string().trim().email(), next: z.string().optional() });

export async function signInWithEmail(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = emailSchema.safeParse({
    email: formData.get("email"),
    next: formData.get("next") ?? undefined,
  });
  if (!parsed.success) return { status: "error", message: "Enter a valid email address." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: { emailRedirectTo: await callbackUrl(parsed.data.next ?? "/") },
  });
  if (error)
    return { status: "error", message: "Couldn't send the sign-in link. Try again in a minute." };
  return { status: "sent", message: `Check ${parsed.data.email} for a sign-in link.` };
}

export async function signInWithGoogle(formData: FormData) {
  if (!publicEnv().NEXT_PUBLIC_AUTH_GOOGLE_ENABLED) redirect("/login?error=google_disabled");

  const next = String(formData.get("next") ?? "/");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: await callbackUrl(next) },
  });
  if (error || !data.url) redirect("/login?error=oauth");
  redirect(data.url);
}
