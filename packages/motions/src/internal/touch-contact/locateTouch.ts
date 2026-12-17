import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanTouchSite,
  IAutoMovieMotionHumanTouchSiteSite,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanVariation } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";
import { strikeTarget } from "../striking-actions/strikeTarget";
import { admitHumanTouchSite } from "./admitHumanTouchSite";

/** Name the place on the target that one hand lands on. */
export function locateTouch(
  target: IAutoMovieMotionTarget,
  site: IAutoMovieMotionHumanTouchSite.ISite | undefined,
  side: AutoMovieHumanSide,
): IAutoMovieMotionFrameTarget {
  const of: IAutoMovieMotionFrameTarget = strikeTarget(target);
  if (site === undefined) return of;
  const placed: IAutoMovieMotionHumanTouchSiteSite = admitHumanTouchSite(site);
  switch (placed.type) {
    case "along":
      return of.type === "site" ? { ...of, along: placed.along } : of;
    case "draw":
      // Each component of a point drawn evenly over a disc deviates by half its radius.
      return AutoMovieMotionHumanVariation.offset(of, {
        key: "touch.site",
        deviation: placed.draw / 2,
        bound: placed.draw,
        dimensions: 2,
      });
    case "reach":
      return {
        type: "surfacePatch",
        of,
        placement: {
          type: "nearest",
          radius: placed.within,
          toward: { type: "link", link: `${side}UpperArm` },
        },
      };
    case "offset":
      return {
        type: "surfacePatch",
        of,
        placement: {
          type: "offset",
          up: placed.up ?? 0,
          out: placed.out ?? 0,
        },
      };
  }
}
