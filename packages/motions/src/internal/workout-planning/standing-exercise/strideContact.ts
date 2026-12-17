import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

/** A foot bearing a thigh and a shank ahead of where it was entered. */
export function strideContact(
  side: AutoMovieHumanSide,
  start: string,
  end: string,
): IAutoMovieMotionHumanBase.ISupportContact<string> {
  return {
    effector: { type: "foot", side, point: "sole" },
    target: {
      type: "proportional",
      of: { type: "site", site: side === "left" ? "soleLeft" : "soleRight" },
      axes: "heading",
      z: { shares: { thigh: 1, shank: 1 } },
    },
    start,
    end,
  };
}
