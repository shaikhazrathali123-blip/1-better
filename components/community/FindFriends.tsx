"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { MapPin, Search, Share, X } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { PillButton } from "@/components/ui/PillButton";
import { Sheet } from "@/components/ui/Sheet";
import { useToast } from "@/components/ui/Toast";
import { disableNearby, followUser, setNearby, unfollowUser } from "@/actions/follows";
import { cn } from "@/lib/utils";
import type { FriendsData, PersonView } from "@/lib/types";

const fetcher = async <T,>(url: string): Promise<T> => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
};

/**
 * Find Friends: search, follow back, people nearby (opt-in), suggestions,
 * and your friends (mutual follows). `onChanged` fires after any follow change
 * so Circle can refresh its feed.
 */
export function FindFriendsSheet({ open, onOpenChange, onChanged }: { open: boolean; onOpenChange: (v: boolean) => void; onChanged: () => void }) {
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  const searching = debounced.length >= 2;
  const home = useSWR<FriendsData>(open ? "/api/friends" : null, fetcher, { revalidateOnFocus: false });
  const search = useSWR<{ results: PersonView[] }>(open && searching ? `/api/friends?q=${encodeURIComponent(debounced)}` : null, fetcher, {
    keepPreviousData: true,
  });

  // Keep a shared location fresh while the feature is on (only if permission was already granted).
  const refreshed = useRef(false);
  useEffect(() => {
    if (!open || !home.data?.nearbyOn || refreshed.current) return;
    refreshed.current = true;
    void navigator.permissions?.query({ name: "geolocation" }).then((p) => {
      if (p.state !== "granted") return;
      navigator.geolocation.getCurrentPosition(
        (pos) => void setNearby({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {},
        { enableHighAccuracy: false, maximumAge: 30 * 60_000, timeout: 10_000 },
      );
    });
  }, [open, home.data?.nearbyOn]);

  const d = home.data;

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Find friends">
      <div className="relative mb-2">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-label3" strokeWidth={2.25} />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name"
          className="h-11 w-full rounded-[12px] bg-fill pl-9 pr-9 text-[16px] outline-none placeholder:text-label3"
          aria-label="Search people by name"
        />
        {q && (
          <button onClick={() => setQ("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-label3" aria-label="Clear search">
            <X className="h-4 w-4" strokeWidth={2.5} />
          </button>
        )}
      </div>

      {searching ? (
        <Section>
          {search.data?.results.length ? (
            <PeopleList people={search.data.results} onChanged={onChanged} />
          ) : (
            <Empty>{search.isLoading ? "Searching..." : `No one called “${debounced}” yet.`}</Empty>
          )}
        </Section>
      ) : !d ? (
        <Empty>{home.error ? "Couldn't load. Pull down and try again." : "Loading..."}</Empty>
      ) : (
        <>
          {d.followBack.length > 0 && (
            <Section title="Follow back">
              <PeopleList people={d.followBack} onChanged={onChanged} />
            </Section>
          )}

          <Section title="Nearby">
            <Nearby data={d} onToggled={() => void home.mutate()} onChanged={onChanged} />
          </Section>

          {d.suggested.length > 0 && (
            <Section title="Suggested">
              <PeopleList people={d.suggested} onChanged={onChanged} />
            </Section>
          )}

          {d.friends.length > 0 && (
            <Section title={`Friends · ${d.friends.length}`}>
              <PeopleList people={d.friends} onChanged={onChanged} />
            </Section>
          )}

          <InviteButton />
        </>
      )}
    </Sheet>
  );
}

function Section({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="mt-5 first:mt-3">
      {title && <div className="mb-2 text-[13px] font-semibold text-label2">{title}</div>}
      {children}
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-6 text-center text-subhead text-label2">{children}</p>;
}

function PeopleList({ people, onChanged }: { people: PersonView[]; onChanged: () => void }) {
  return (
    <div className="card overflow-hidden [&>*+*]:shadow-[inset_0_0.5px_0_var(--separator)]">
      {people.map((p) => (
        <PersonRow key={p.id} person={p} onChanged={onChanged} />
      ))}
    </div>
  );
}

function PersonRow({ person, onChanged }: { person: PersonView; onChanged: () => void }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <Link href={`/u/${person.id}`} className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar name={person.name} picture={person.picture} size={40} />
        <span className="min-w-0 flex-1">
          <span className="display block truncate text-[16px]">{person.name}</span>
          {person.reason && <span className="block truncate text-[12px] text-label2">{person.reason}</span>}
        </span>
      </Link>
      <FollowButton person={person} onChanged={onChanged} />
    </div>
  );
}

/** Follow / Follow back / Requested / Friends / Following. Tap again to undo. */
export function FollowButton({ person, onChanged }: { person: PersonView; onChanged?: () => void }) {
  const toast = useToast();
  const [relation, setRelation] = useState(person.relation);
  const [busy, setBusy] = useState(false);

  const label =
    relation === "following" ? (person.followsMe ? "Friends" : "Following") : relation === "pending" ? "Requested" : person.followsMe ? "Follow back" : "Follow";

  const toggle = async () => {
    setBusy(true);
    try {
      if (relation === "none") {
        const r = await followUser({ targetId: person.id });
        if (!r.ok) return toast("Couldn't follow right now.");
        setRelation(r.status === "accepted" ? "following" : "pending");
        if (r.status === "pending") toast("Request sent. Their account is private.");
      } else {
        await unfollowUser({ targetId: person.id });
        setRelation("none");
      }
      onChanged?.();
    } finally {
      setBusy(false);
    }
  };

  return (
    <PillButton size="sm" variant={relation === "none" ? "primary" : "ghost"} loading={busy} onClick={toggle} className="shrink-0">
      {label}
    </PillButton>
  );
}

function Nearby({ data, onToggled, onChanged }: { data: FriendsData; onToggled: () => void; onChanged: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const turnOn = () => {
    if (!("geolocation" in navigator)) return toast("Location isn't available on this device.");
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const r = await setNearby({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setBusy(false);
        if (!r.ok) return toast("Couldn't turn on Nearby.");
        onToggled();
      },
      (err) => {
        setBusy(false);
        toast(err.code === err.PERMISSION_DENIED ? "Location is blocked. Allow it in your browser settings." : "Couldn't get your location.");
      },
      { enableHighAccuracy: false, maximumAge: 30 * 60_000, timeout: 15_000 },
    );
  };

  const turnOff = async () => {
    setBusy(true);
    await disableNearby();
    setBusy(false);
    toast("Nearby is off. Your location was deleted.");
    onToggled();
  };

  if (!data.nearbyOn) {
    return (
      <div className="card p-5">
        <MapPin className="h-6 w-6 text-accent" strokeWidth={1.8} />
        <div className="display mt-2 text-[19px] leading-tight">Find people building habits near you</div>
        <p className="mt-1.5 text-footnote text-label2">
          Only people who also turn this on can see you. We keep your area rounded to about 2 km, never your exact spot, and show distance in rough steps. Turn it off any time.
        </p>
        <PillButton className="mt-4" block size="md" variant="secondary" loading={busy} onClick={turnOn}>
          Turn on Nearby
        </PillButton>
      </div>
    );
  }

  return (
    <>
      {data.nearby.length ? (
        <PeopleList people={data.nearby} onChanged={onChanged} />
      ) : (
        <div className="card p-5 text-subhead text-label2">No one nearby has turned this on yet. Invite a friend below.</div>
      )}
      <button onClick={turnOff} disabled={busy} className={cn("mt-2 text-[13px] font-semibold text-label3", busy && "opacity-50")}>
        Turn off Nearby
      </button>
    </>
  );
}

function InviteButton() {
  const toast = useToast();
  const share = async () => {
    const url = window.location.origin;
    try {
      if (navigator.share) {
        await navigator.share({ title: "37x", text: "Build habits with me on 37x.", url });
        return;
      }
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast("Link copied.");
    } catch {
      toast(url);
    }
  };
  return (
    <PillButton className="mt-6" block size="md" variant="ghost" onClick={share}>
      <Share className="h-4 w-4" strokeWidth={2.25} />
      Invite friends
    </PillButton>
  );
}
