import type { Pitch as HumanFingeringPitch } from "./Pitch";

/** Whether a pitch is a black key's: C#, D#, F#, G# or A#. */
export function isBlack(pitch: HumanFingeringPitch): boolean {
  const c: number = ((pitch % 12) + 12) % 12;
  return c === 1 || c === 3 || c === 6 || c === 8 || c === 10;
}
