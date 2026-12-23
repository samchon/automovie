import type { stretchedArm } from "./stretchedArm";

/** One low stance of a ball player, alike for every body. */
export interface ICourtStance {
  /** Seconds to sink into it, in it and back out of it. */
  readonly seconds: { readonly set: number; readonly hold: number; readonly relax: number };

  /** How far the hips sink, a share of the stature. */
  readonly depth: number;

  /** Degrees the trunk leans forward. */
  readonly pitch: number;

  /** Both hands, seen by the left one. */
  readonly hand: stretchedArm.IPlace;
}
