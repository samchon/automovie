import type { Pair } from "./Pair";
import { RAD } from "./RAD";
import type { AngleConversion } from "./AngleConversion";
import type { OptionalRange } from "./OptionalRange";

export function range(axis: OptionalRange, rig: AngleConversion): Pair {
  const a: number = (rig(axis?.min ?? 0) ?? 0) * RAD;
  const b: number = (rig(axis?.max ?? 0) ?? 0) * RAD;
  return [Math.min(a, b), Math.max(a, b)];
}
