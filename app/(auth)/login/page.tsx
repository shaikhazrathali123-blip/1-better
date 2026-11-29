import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginView } from "./LoginView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  access_denied: "Sign-in was cancelled. Whenever you're ready.",
  state: "That sign-in link expired. Let's try again.",
  token: "Google couldn't finish signing you in. Try again.",
  id_token: "We couldn't verify your Google account. Try again.",
  email_unverified: "Your Google email isn't verified yet.",
  email_in_use: "That email is already linked to another Google account.",
  server: "Something went wrong on our side. Try again.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await getCurrentUser().catch(() => null);
  if (user) redirect(user.onboarded ? "/today" : "/onboarding");
  const { error } = await searchParams;
  return <LoginView error={error ? (ERRORS[error] ?? ERRORS.server!) : null} />;
}
