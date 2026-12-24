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
  support: { name: "support", expected: true },
  "scene-support": { name: "support", expected: true },
  grip: { name: "grip", expected: true },
  "scene-grip": { name: "grip", expected: true },
  step: { name: "transform-continuity", expected: true },
  custody: { name: "custody", expected: true },
  transform: { name: "authored-transform", expected: false },
  track: { name: "authored-track", expected: true },
};
