import { HUMAN_LABOUR_HAMMER } from "../lexicon/presets/HUMAN_LABOUR_HAMMER";
import { HUMAN_LABOUR_HAUL } from "../lexicon/presets/HUMAN_LABOUR_HAUL";
import { HUMAN_LABOUR_SCRUB } from "../lexicon/presets/HUMAN_LABOUR_SCRUB";
import type { IAutoMovieMotionHumanLabour } from "@automovie/interface";

/**
 * Work with the hands and with loads: carrying a box, a bag or a load on the
 * hip, hauling, pushing a cart, hammering, sawing, stirring, screwing,
 * scrubbing, digging, raking and chopping, tossing and hurling, and holding an
 * infant. It is a behaviour, not a mechanism: it adds no method of its own, and
 * each act is a row of a law its families own (carry of Gait, the tools of
 * Operate, the throw of ThrowCatch). The rows that fix values the law's
 * parameters leave open are data on `AutoMovieMotionHumanLabour` (`HAUL`,
 * `HAMMER` and `SCRUB`); the rows that only choose a kind or a tool are plain
 * rows.
 *
 * Presets, named parameter values spread into a law's parameters beside the
 * hold; a preset adds no method:
 *
 * - `HAUL`: The haul preset: both hands carry a load of 0.25 of the body mass,
 *   the most a carry accepts, at the `slow` walk (about 0.82 m/s); labour,
 *   strain.
 * - `HAMMER`: The hammer preset: a hammer swung 4 times, which at 2 Hz take 2 s
 *   (the tool cycle's stock periods); building, repair.
 * - `SCRUB`: The scrub preset: six passes of the cloth, circles at the
 *   tool-stroke hand speed (the stock tool-stroke speed); cleaning a table, a
 *   window, a floor.
 *
 * A member here is the shipped law, preset or row itself, typed by its public
 * contract and never wrapped, so its parameters, units, frames and refusals are
 * those its own comment states. The family's shared model and each law's
 * parameters are declared by {@link IAutoMovieMotionHumanLabour} in
 * `@automovie/interface`.
 */
export namespace AutoMovieMotionHumanLabour {
  /**
   * The haul preset: both hands carry a load of 0.25 of the body mass, the most
   * a carry accepts, at the `slow` walk (about 0.82 m/s); labour, strain.
   * Spread into `carry`'s parameters with the destination; the `haul` row of
   * `HumanLabour` fixes these values.
   */
  export const HAUL: IAutoMovieMotionHumanLabour.IHaulPreset =
    HUMAN_LABOUR_HAUL;

  /**
   * The hammer preset: a hammer swung 4 times, which at 2 Hz take 2 s
   * (the tool cycle's stock periods); building, repair. Spread into
   * `useTool`'s parameters; the `hammer` row of `HumanLabour` fixes these
   * values.
   */
  export const HAMMER: IAutoMovieMotionHumanLabour.IHammerPreset =
    HUMAN_LABOUR_HAMMER;

  /**
   * The scrub preset: six passes of the cloth, circles at the tool-stroke hand
   * speed (the stock tool-stroke speed); cleaning a table, a window, a floor.
   * Spread into `wipe`'s parameters; the `scrub` row of `HumanLabour` fixes
   * this value.
   */
  export const SCRUB: IAutoMovieMotionHumanLabour.IScrubPreset =
    HUMAN_LABOUR_SCRUB;
}
