import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { INVITE_COOKIE } from "@/lib/cookies";
import { INVITE_CODE_RE } from "@/lib/crews";
import { getTodayData } from "@/lib/data";
import { eyebrowDate } from "@/lib/dates";
import { archetypeFor, levelName } from "@/lib/identity";
import { TodayView } from "./TodayView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Today" };

export default async function TodayPage({ searchParams }: { searchParams: Promise<{ proof?: string }> }) {
  const user = await requireUser();
  // A crew invite remembered through sign-in/onboarding: finish joining first.
  const invite = (await cookies()).get(INVITE_COOKIE)?.value;
  if (invite && INVITE_CODE_RE.test(invite)) redirect(`/join/${invite}`);
  const data = await getTodayData(user);
  const { proof } = await searchParams;
  return (
    <TodayView
      eyebrow={eyebrowDate(user.timezone)}
      habits={data.habits}
      checkins={data.checkins}
      streak={data.streak}
      proof={data.proof}
      openProof={proof === "1"}
      identity={{
        statement: user.identity,
        archetype: archetypeFor(user.identity),
        level: user.identityLevel,
        levelName: levelName(user.identityLevel),
        name: user.name,
      }}
      soundOn={user.soundOn}
    />
  );
}
