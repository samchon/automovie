import { RADIANS } from "../../../angle-units/RADIANS";
import type { FixedSeatPair } from "../FixedSeatPair";
import type { AngleConversion } from "./AngleConversion";
import type { OptionalRange } from "./OptionalRange";

export function range(
  axis: OptionalRange,
  rig: AngleConversion,
): FixedSeatPair {
  const a: number = (rig(axis?.min ?? 0) ?? 0) * RADIANS;
  const b: number = (rig(axis?.max ?? 0) ?? 0) * RADIANS;
  return [Math.min(a, b), Math.max(a, b)];
}
