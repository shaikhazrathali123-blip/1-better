import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { ToastProvider } from "@/components/ui/Toast";
import { OnboardingFlow } from "./OnboardingFlow";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Welcome" };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ redo?: string }> }) {
  const user = await requireUser();
  const { redo } = await searchParams;
  if (user.onboarded && redo !== "1") redirect("/today");
  return (
    <ToastProvider>
      <div vaul-drawer-wrapper="">
        <OnboardingFlow name={user.name.split(" ")[0] ?? user.name} />
      </div>
    </ToastProvider>
  );
}
