import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

/**
 * A foot bearing where it stood as the action was entered, except over the
 * windows it is away.
 */
export function footPlaces(
  side: AutoMovieHumanSide,
  away: readonly IAutoMovieMotionHumanFoot.IPatternWindow<string>[],
  bearing: "sole" | "ball" | "pivot" = "sole",
): IAutoMovieMotionHumanBase.ISupportContact<string>[] {
  return [undefined, ...away].map((before, index) => ({
    effector: {
      type: "foot",
      side,
      point: bearing === "sole" ? "sole" : "ball",
    },
    kind: bearing === "pivot" ? "pivot" : "bear",
    start: before?.time,
    end: away[index]?.leave,
  }));
}
