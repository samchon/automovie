import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

import { prepareFrameRead } from "../../hand-placement/human-hand/prepareFrameRead";

/** The first tip to reach a plane facing a flat hand's extended fingers. */
export function leadingFingertip(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanHand.DigitSurface {
  const tips = ["indexTip", "middleTip", "ringTip", "littleTip"] as const;
  const readers = tips.map((tip) => prepareFrameRead(body, side, tip, "flat"));
  // All four fingers are straight in the flat shape. The thumb is outside
  // their ancestor closure. One FK read supplies all the projected tips.
  const demand = body.poseResolution.prepareBones(
    readers.flatMap((read) => read.requiredBones()),
  );
  const bones = demand.map({
    skeleton: body.skeleton.id,
    root: null,
    joints: [],
  });
  const index = readers[0]!.read(bones);
  let best: number = 0;
  let lead: number = 0;
  for (let i: number = 1; i < tips.length; ++i) {
    const delta = AutoMovieCoreVector3.subtract(
      readers[i]!.read(bones).point,
      index.point,
    );
    const projection: number = AutoMovieCoreVector3.dot(delta, index.normal);
    if (projection > lead) {
      best = i;
      lead = projection;
    }
  }
  return tips[best]!;
}
