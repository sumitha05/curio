"use client";

import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { saveProfile } from "@/app/people-actions";
import { Avatar } from "@/components/Avatar";
import { StackPage } from "@/components/StackPage";
import { Switch } from "@/components/Switch";
import { DOT_SET } from "@/lib/halftone";
import type { getMe } from "@/lib/people";
import { toPortrait } from "@/lib/shrink-image";
import { useAct } from "@/lib/use-act";

export function EditProfile({ me }: { me: Awaited<ReturnType<typeof getMe>> }) {
  const router = useRouter();
  const [name, setName] = useState(me.name);
  const [handle, setHandle] = useState(me.handle ?? "");
  const [bio, setBio] = useState(me.bio);
  const [avatar, setAvatar] = useState(me.avatar ?? "");
  const [photo, setPhoto] = useState<string | null>(null); // base64, chosen here and not sent yet
  const [noPhoto, setNoPhoto] = useState(false);
  const [isPublic, setPublic] = useState(me.isPublic);
  const picker = useRef<HTMLInputElement>(null);
  const { busy, error, run } = useAct();
  const changed = name !== me.name || handle !== (me.handle ?? "") || bio !== me.bio || photo !== null || avatar !== (me.avatar ?? "") || isPublic !== me.isPublic;
  useEffect(() => {
    if (!changed) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [changed]);

  // Only what changed is sent, so an unfinished part doesn't stop the rest.
  const save = () =>
    run(
      () => saveProfile({ ...(name !== me.name && { name }), ...(handle !== (me.handle ?? "") && { handle }), ...(bio !== me.bio && { bio }), ...(!photo && avatar !== (me.avatar ?? "") && { avatar }), isPublic }, photo ?? undefined),
      () => router.push("/profile", { transitionTypes: ["nav-back"] }),
    );

  async function choosePhoto(file: File | undefined) {
    if (!file) return;
    const picked = await toPortrait(file).catch(() => null);
    setNoPhoto(!picked);
    if (picked) setPhoto(picked);
  }

  return (
    <StackPage
      title="Your profile"
      back="/profile"
      action={
        <button type="button" onClick={save} disabled={!changed || busy} className="btn btn-primary">
          {busy ? "Saving…" : "Save"}
        </button>
      }
    >
      {error && <p role="alert" className="notice">{error}</p>}
      <div className="flex flex-col items-center gap-5">
        <Avatar person={{ handle, avatar: avatar || null, color: me.brainColor }} size={112} preview={photo ? `data:image/jpeg;base64,${photo}` : undefined} />
        {noPhoto && <p role="alert" className="notice">That photo couldn’t be opened. Try a different one.</p>}
        <input
          ref={picker}
          type="file"
          accept="image/*"
          hidden
          aria-label="Photo"
          onChange={(event) => {
            choosePhoto(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <button type="button" disabled={busy} onClick={() => picker.current?.click()} className="btn btn-outline">
          {photo || avatar.startsWith("photo:") ? "Change photo" : "Use a photo"}
        </button>
        <div role="radiogroup" aria-label="Your picture" className="-mx-5 flex max-w-[calc(100%+2.5rem)] gap-2.5 overflow-x-auto px-5 py-1 md:mx-0 md:max-w-full md:flex-wrap md:justify-center md:px-0">
          {[{ id: "", name: "From your username" }, ...DOT_SET].map((one) => {
            const on = !photo && one.id === avatar;
            return (
              <button
                key={one.id}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={one.name}
                onClick={() => {
                  setPhoto(null);
                  setAvatar(one.id);
                }}
                className="relative flex-none cursor-pointer rounded-full"
              >
                <Avatar person={{ handle, avatar: one.id || null }} size={56} />
                {on && (
                  <span aria-hidden="true" className="absolute -right-0.5 -bottom-0.5 flex size-[22px] items-center justify-center rounded-full bg-fill text-on-fill">
                    <Check size={14} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <label className="flex flex-col gap-2">
        <span className="label">Name</span>
        <input className="field" placeholder="What others call you" maxLength={50} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <label className="flex flex-col gap-2">
        <span className="label">Username</span>
        <input className="field" placeholder="Such as maya_r" maxLength={20} autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} value={handle} onChange={(event) => setHandle(event.target.value.replace(/^@|\s/g, "").toLowerCase())} />
      </label>
      <label className="flex flex-col gap-2">
        <span className="label">
          About you <span className="text-muted">(optional)</span>
        </span>
        <textarea rows={3} className="field py-3" placeholder="What are you curious about?" maxLength={200} value={bio} onChange={(event) => setBio(event.target.value)} />
      </label>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-3">
          <span className="flex-1 text-base font-semibold">Share my brain</span>
          <Switch label="Share my brain" on={isPublic} onChange={setPublic} />
        </div>
        <p className="text-[15px] leading-[22px] text-soft">{isPublic ? "Anyone can find your brain and read your topics, with their notes, photos and sources, in Curio and through your link." : "Your brain is private. Nobody else can see anything in it."}</p>
        <p className="text-muted">Your email and Rabbit Holes are never shown. To keep one topic to yourself, open it and turn on “Only me”.</p>
      </div>
    </StackPage>
  );
}
