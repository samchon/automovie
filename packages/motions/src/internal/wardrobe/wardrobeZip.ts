import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHand,
  IAutoMovieMotionHumanPartGripDrive,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import type { AutoMovieMotionHumanWardrobe } from "../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { admitHumanEntryFreeHand } from "../action-entry/admitHumanEntryFreeHand";
import { WARDROBE_ZIP } from "./WARDROBE_ZIP";
import type { WardrobeZipPhase } from "./WardrobeZipPhase";

/** Take the pull, draw it to the stop the row names and let go. */
export function wardrobeZip(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IZip>,
): ReturnType<typeof WARDROBE_ZIP> {
  const { kind, prop, side }: AutoMovieMotionHumanWardrobe.IZip =
    context.params;
  const free: ReturnType<typeof admitHumanEntryFreeHand> = admitHumanEntryFreeHand(
    context,
    { side, axis: "side" },
  );
  if (!free.success) return free;
  const target: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: prop,
    site: "zip",
  };
  const effector: IAutoMovieMotionHumanEffectorHand = {
    type: "hand",
    side,
    surface: "grip",
  };
  const travel: IAutoMovieMotionHumanPhases.Length = {
    type: "transport",
    reach: {
      type: "effector",
      limb: side === "left" ? "leftArm" : "rightArm",
      side,
      target,
      effector,
    },
  };
  const operation: IAutoMovieMotionHumanPartGripDrive<
    WardrobeZipPhase | "end"
  > = {
    type: "gripDrive",
    props: {
      target,
      effector,
      mechanism: {
        type: "slide",
        travel: kind === "closeZip" ? "forwardStop" : "rest",
      },
      time: "zipHeld",
      holdEnd: "strokeEnd",
      end: "end",
    },
  };
  return WARDROBE_ZIP(context, {
    timing: {
      phases: [
        { name: "approach", length: travel, event: false },
        {
          name: "zipHeld",
          length: { type: "operation", operation, start: "drive", end: "driven" },
        },
        { name: "strokeEnd", length: travel },
      ],
      names: { end: "relax" },
    },
    operands: [operation],
  });
}
