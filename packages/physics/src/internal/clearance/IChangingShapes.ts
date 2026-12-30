import type { IClearancePair } from "./IClearancePair";
import type { IClearancePart } from "./IClearancePart";
import type { IClearancePose } from "./IClearancePose";

/** Request-scoped dynamic-shape lookup, fault propagation and conservative surface-travel helper. */
export interface IChangingShapes {
  /** Whether this link can share a moving carrier without moving a world terrain. */
  readonly isFixedLocal: (link: number) => boolean;

  /**
   * Resolve `pair` at `pose`, checking empty solids, dynamic preparation faults,
   * `clearanceFault` and `proofFault`. Returns `pair` unchanged when both sides are
   * valid static links, or a non-null `fault` when the pair cannot be tested.
   */
  readonly resolvePair: (
    pair: IClearancePair,
    pose: IClearancePose,
  ) => { readonly pair: IClearancePair; readonly fault: string | null };

  /**
   * Bound total point travel of `part` over `[from, to]`, combining rigid motion against
   * `common` with surface change in the link's own frame. Returns `-1` when unbound or invalid.
   */
  readonly travelOf: (
    part: IClearancePart,
    common: number,
    from: IClearancePose,
    to: IClearancePose,
    moves: Float64Array,
    scratch: Float64Array,
    turnsCheck?: (link: number, part: IClearancePart, places: Float64Array) => boolean,
  ) => number;

  /**
   * Bound point travel of `part` from box centre `pose` to any point in `[from, to]`,
   * combining rigid motion with surface change in the link's own frame.
   */
  readonly boxTravelOf: (
    part: IClearancePart,
    common: number,
    pose: IClearancePose,
    from: Float64Array,
    to: Float64Array,
    moves: Float64Array,
    scratch: Float64Array,
    turnsCheck?: (link: number, part: IClearancePart, places: Float64Array) => boolean,
  ) => number;

  /** Whether either side of `pair` has dynamic shapes at `from` or `to`, or changes over `[from, to]`. */
  readonly isDynamic: (
    pair: IClearancePair,
    from: IClearancePose,
    to: IClearancePose,
  ) => boolean;

  /** Whether either side of `pair` is dynamic at `pose` or changes across `[from, to]`. */
  readonly isDynamicInBox: (
    pair: IClearancePair,
    pose: IClearancePose,
    from: Float64Array,
    to: Float64Array,
  ) => boolean;
}
