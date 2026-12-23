import type { IRacketMark } from "./IRacketMark";
import type { IRacketSeconds } from "./IRacketSeconds";

/** One stroke of a racket sport, as its technique is taught. */
export interface IRacketMove {
  /** The hand and racket set for the stroke. */
  readonly ready: IRacketMark;

  /** The farthest point behind, from which the racket goes forward. */
  readonly back: IRacketMark;

  /** The racket meets the ball. */
  readonly contact: IRacketMark;

  /** The end of the follow-through. */
  readonly finish: IRacketMark;

  /** Degrees the shoulders turn toward the racket before the swing, and past the front after it. */
  readonly turn: readonly [back: number, through: number];

  /** Degrees the trunk bows over the stroke. */
  readonly bow: number;

  /** Degrees the knees bend as the racket is set, and at the contact. */
  readonly knees: readonly [ready: number, contact: number];

  /**
   * The foot that steps ahead into the stroke, on the racket's side or on the other, and
   * how far in leg lengths of a thigh and a shank. Both feet stay when absent.
   */
  readonly step?: { readonly foot: "racket" | "other"; readonly ahead: number };

  /** The stroke's own pace. */
  readonly seconds: IRacketSeconds;
}
