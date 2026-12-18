import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanTouchSite,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanVariation } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";
import { strikeTarget } from "../striking-actions/strikeTarget";

/** Name the place on the target that one hand lands on. */
export function locateTouch(
  target: IAutoMovieMotionTarget,
  site: IAutoMovieMotionHumanTouchSite.ISite | undefined,
  side: AutoMovieHumanSide,
): IAutoMovieMotionFrameTarget {
  const of: IAutoMovieMotionFrameTarget = strikeTarget(target);
  if (site === undefined) return of;
  switch (site.type) {
    case "along":
      return of.type === "site" ? { ...of, along: site.along } : of;
    case "draw":
      // Each component of a point drawn evenly over a disc deviates by half its radius.
      return AutoMovieMotionHumanVariation.offset(of, {
        key: "touch.site",
        deviation: site.draw / 2,
        bound: site.draw,
        dimensions: 2,
      });
    case "reach":
      return {
        type: "surfacePatch",
        of,
        placement: {
          type: "nearest",
          radius: site.within,
          toward: { type: "link", link: `${side}UpperArm` },
        },
      };
    case "offset":
      return {
        type: "surfacePatch",
        of,
        placement: {
          type: "offset",
          up: site.up ?? 0,
          out: site.out ?? 0,
        },
      };
  }
}
