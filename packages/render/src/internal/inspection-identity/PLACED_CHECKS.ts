import type { IAutoMovieRenderObservePlacedSceneCheck } from "../../scene/inspection/IAutoMovieRenderObservePlacedSceneCheck";
import type { IPlacedCheck } from "./IPlacedCheck";

/**
 * The check each kind of obligation reports under. The kinds of one check share
 * its name.
 */
export const PLACED_CHECKS: Readonly<
  Record<
    IAutoMovieRenderObservePlacedSceneCheck["input"]["kind"],
    IPlacedCheck
  >
> = {
  step: { name: "transform-continuity", expected: true },
  transform: { name: "authored-transform", expected: false },
  track: { name: "authored-track", expected: true },
};
