import type { IAutoMovieRenderObservePlacedSceneCheck } from "../../scene/inspection/IAutoMovieRenderObservePlacedSceneCheck";

/**
 * Check name of each obligation kind.
 */
export const CHECK_NAMES: Readonly<
  Record<IAutoMovieRenderObservePlacedSceneCheck["input"]["kind"], string>
> = {
  support: "support",
  "scene-support": "support",
  grip: "grip",
  "scene-grip": "grip",
  step: "transform-continuity",
  custody: "custody",
  transform: "authored-transform",
  track: "authored-track",
};
