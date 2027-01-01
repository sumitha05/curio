"use client";

import { Brain } from "@/components/Brain";

const nothing = () => {};

/** The brain as a picture to turn, where tapping it does nothing. */
export function StillBrain() {
  return (
    <div className="flex justify-center">
      <Brain width={260} height={229} onTap={nothing} onTurn={nothing} facing={null} label="A brain made of dots" />
    </div>
  );
}
