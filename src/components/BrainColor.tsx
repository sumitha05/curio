"use client";

import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveProfile } from "@/app/people-actions";
import { Avatar } from "@/components/Avatar";
import { Brain } from "@/components/Brain";
import { ColorPicker } from "@/components/ColorPicker";
import { StackPage } from "@/components/StackPage";
import { BRAIN_COLORS, fromHsv, inkOn, isHex, shine, toHsv } from "@/lib/color";
import type { getMe } from "@/lib/people";
import { useAct } from "@/lib/use-act";
import { useDark } from "@/lib/use-dark";

const nothing = () => {};

/** Chooses the colour of your brain. */
export function BrainColor({ me }: { me: Awaited<ReturnType<typeof getMe>> }) {
  const router = useRouter();
  const dark = useDark();
  const own = dark ? "#ffffff" : "#2a42aa"; // Curio's own colour
  const [picked, setPicked] = useState(me.brainColor ?? ""); // empty for Curio's own
  const [hsv, setHsv] = useState(() => toHsv(me.brainColor ?? BRAIN_COLORS[0].hex)); // kept apart, because grey and black have no hue of their own
  const [typed, setTyped] = useState<string | null>(null);
  const { busy, error, run } = useAct();

  function choose(hex: string) {
    setPicked(hex);
    setTyped(null);
    if (hex) setHsv(toHsv(hex));
  }

  return (
    <StackPage title="Brain colour" back="/profile">
      <div className="flex justify-center">
        <Brain width={290} height={256} tint={picked} facing={null} onTap={nothing} onTurn={nothing} label="Your brain in this colour" />
      </div>
      <div role="radiogroup" aria-label="Colours to start from" className="flex justify-between md:justify-center md:gap-5">
        {[{ hex: "", name: "Curio’s own" }, ...BRAIN_COLORS].map(({ hex, name }) => (
          <button key={name} type="button" role="radio" aria-checked={hex === picked} aria-label={name} onClick={() => choose(hex)} className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-line/40" style={{ backgroundColor: hex || own, color: inkOn(hex || own) }}>
            {hex === picked && <Check aria-hidden="true" size={22} />}
          </button>
        ))}
      </div>
      <ColorPicker
        value={hsv}
        onChange={(next) => {
          setHsv(next);
          setPicked(fromHsv(next));
          setTyped(null);
        }}
      />
      <div className="flex items-center gap-3.5">
        <Avatar person={{ handle: me.handle ?? "", avatar: me.avatar, color: picked || null }} size={56} />
        <p className="flex-1 text-soft">{picked && shine(picked, dark ? "#0d1017" : "#f3f4f7").lift > 0 ? "This one is hard to see here, so your brain glows a little." : "Visitors see this colour too, and your picture gets a ring to match."}</p>
        <input
          aria-label="Colour code"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={7}
          value={typed ?? (picked || own)}
          onChange={(event) => {
            const hex = `#${event.target.value.replace(/[^0-9a-f]/gi, "").toLowerCase()}`;
            if (isHex(hex)) choose(hex);
            else setTyped(event.target.value);
          }}
          onBlur={() => setTyped(null)}
          className="field !w-28 text-center"
        />
      </div>
      {error && <p role="alert" className="notice">{error}</p>}
      <button type="button" disabled={busy || picked === (me.brainColor ?? "")} onClick={() => run(() => saveProfile({ brainColor: picked }), () => router.push("/profile", { transitionTypes: ["nav-back"] }))} className="btn btn-primary min-h-12">
        {busy ? "Saving…" : "Use this colour"}
      </button>
    </StackPage>
  );
}
