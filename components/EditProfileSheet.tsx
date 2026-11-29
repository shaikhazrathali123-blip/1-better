"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera, LoaderCircle } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { Field, inputCls } from "@/components/HabitSheets";
import { PillButton } from "@/components/ui/PillButton";
import { Sheet } from "@/components/ui/Sheet";
import { useToast } from "@/components/ui/Toast";
import { updateProfile } from "@/actions/profile";
import { squareImage, uploadToCloudinary } from "@/lib/image";
import { cn } from "@/lib/utils";
import type { CurrentUser } from "@/lib/auth";

const MAX_PHOTO_MB = 15;

/** What will happen to the photo on Save. */
type PhotoChange = { kind: "keep" } | { kind: "upload"; url: string; preview: string } | { kind: "remove" } | { kind: "google" };

/**
 * Edit profile: photo (upload, remove, or back to Google), name and bio.
 * The photo uploads as soon as it's picked, so Save is instant.
 */
export function EditProfileSheet({ open, onOpenChange, user }: { open: boolean; onOpenChange: (v: boolean) => void; user: CurrentUser }) {
  const router = useRouter();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState(user.bio);
  const [photo, setPhoto] = useState<PhotoChange>({ kind: "keep" });
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // Start fresh each time the sheet opens.
  useEffect(() => {
    if (!open) return;
    setName(user.name);
    setBio(user.bio);
    setPhoto({ kind: "keep" });
    setError(null);
  }, [open, user.name, user.bio]);

  // Free the local preview when it's replaced.
  useEffect(() => () => void (photo.kind === "upload" && URL.revokeObjectURL(photo.preview)), [photo]);

  const shownPicture =
    photo.kind === "upload" ? photo.preview : photo.kind === "remove" ? null : photo.kind === "google" ? user.googlePicture : user.picture;
  const hasPicture = !!shownPicture;
  const canUseGoogle = !!user.googlePicture && shownPicture !== user.googlePicture;

  const trimmedName = name.trim();
  const dirty = trimmedName !== user.name || bio.trim() !== user.bio || photo.kind !== "keep";
  const nameError = !trimmedName ? "Add your name." : null;

  const pick = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast("Pick a photo.");
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) return toast(`That photo is over ${MAX_PHOTO_MB} MB.`);
    setUploading(true);
    setError(null);
    try {
      const blob = await squareImage(file);
      const url = await uploadToCloudinary(blob, "avatar");
      setPhoto({ kind: "upload", url, preview: URL.createObjectURL(blob) });
    } catch (e) {
      toast((e as Error).message || "Upload failed. Try again.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const save = () =>
    start(async () => {
      setError(null);
      const r = await updateProfile({
        name: trimmedName,
        bio: bio.trim(),
        photo: photo.kind === "upload" ? `upload:${photo.url}` : photo.kind === "keep" ? undefined : photo.kind,
      });
      if (!r.ok) return setError(r.error);
      toast("Profile saved.");
      onOpenChange(false);
      router.refresh();
    });

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Edit profile">
      {/* Photo */}
      <div className="mb-8 flex flex-col items-center">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="relative rounded-full active:scale-95"
          aria-label={hasPicture ? "Change photo" : "Add photo"}
        >
          {photo.kind === "upload" ? (
            // Local preview (blob URL), so a plain img.
            <img src={photo.preview} alt="" className="h-24 w-24 rounded-full object-cover" />
          ) : (
            <Avatar name={trimmedName || user.name} picture={shownPicture} size={96} />
          )}
          <span
            className={cn(
              "absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white transition-opacity",
              uploading ? "opacity-100" : "opacity-0",
            )}
          >
            <LoaderCircle className="h-7 w-7 animate-spin" strokeWidth={2} />
          </span>
          <span className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-accent text-white ring-[3px] ring-bg">
            <Camera className="h-4 w-4" strokeWidth={2.25} />
          </span>
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => void pick(e.target.files?.[0])} />

        <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[14px] font-semibold">
          <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="text-accent active:opacity-60">
            {hasPicture ? "Change photo" : "Add photo"}
          </button>
          {canUseGoogle && (
            <button type="button" onClick={() => setPhoto({ kind: "google" })} disabled={uploading} className="text-label2 active:opacity-60">
              Use Google photo
            </button>
          )}
          {hasPicture && (
            <button type="button" onClick={() => setPhoto({ kind: "remove" })} disabled={uploading} className="text-label2 active:opacity-60">
              Remove
            </button>
          )}
        </div>
      </div>

      <Field label="Name" hint={`${name.length}/60`}>
        <input
          className={inputCls}
          value={name}
          maxLength={60}
          autoComplete="name"
          placeholder="Your name"
          onChange={(e) => setName(e.target.value)}
          aria-invalid={!!nameError}
        />
      </Field>
      <Field label="Bio" hint={`${bio.length}/160`}>
        <textarea
          className={`${inputCls} h-24 resize-none py-3`}
          value={bio}
          maxLength={160}
          placeholder="What are you working on? e.g. Morning runs and less phone."
          onChange={(e) => setBio(e.target.value)}
        />
      </Field>
      <div className="-mt-3 mb-7 text-footnote text-label3">
        Signed in as {user.email}. Your name, photo and bio are what people see on your profile and in Circle.
      </div>

      {error && <p className="mb-3 text-center text-subhead text-[#E2412B]">{error}</p>}
      <PillButton block loading={pending} disabled={!dirty || !!nameError || uploading} onClick={save}>
        Save
      </PillButton>
    </Sheet>
  );
}
