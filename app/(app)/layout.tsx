import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { AppProviders } from "@/components/AppProviders";
import { TabBar } from "@/components/ui/TabBar";

export const dynamic = "force-dynamic";

/** Signed-in app shell: providers, vaul wrapper and the floating tab bar. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (!user.onboarded) redirect("/onboarding");

  return (
    <AppProviders
      viewer={{
        id: user.id,
        name: user.name,
        picture: user.picture,
        soundOn: user.soundOn,
        theme: user.theme,
        timezone: user.timezone,
      }}
    >
      <div vaul-drawer-wrapper="" className="min-h-dvh">
        <main className="pb-tabbar mx-auto min-h-dvh max-w-app">{children}</main>
      </div>
      <TabBar />
    </AppProviders>
  );
}
