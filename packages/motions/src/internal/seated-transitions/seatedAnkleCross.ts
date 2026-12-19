import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCrossAnkleOverKnee,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { bindBySide } from "../layered-action/bindBySide";
import { SEATED_ANKLE_CROSS } from "./SEATED_ANKLE_CROSS";

/** Rest one ankle on the other knee for the hold and set the foot down again. */
export function seatedAnkleCross(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrossAnkleOverKnee>,
): ReturnType<typeof SEATED_ANKLE_CROSS> {
  // Provisional seconds of the lift and of the return.
  const travel: IAutoMovieMotionHumanPhases.Length = {
    type: "action-tempo",
    seconds: 0.85,
  };
  return SEATED_ANKLE_CROSS(
    context,
    bindBySide<"lift" | "ankleContact" | "ankleRelease" | "footDown">(
      context.params.side ?? { type: "dominant", limb: "foot" },
      (side: AutoMovieHumanSide) => ({
        timing: {
          phases: [
            { name: "lift", length: travel, fixed: true, event: false },
            { name: "ankleContact", length: context.params.hold ?? 1, fixed: true },
            { name: "ankleRelease", length: travel, fixed: true },
            { name: "footDown", length: 0 },
          ],
        },
        operands: [
          AutoMovieMotionHumanReach.leg({
            side,
            stages: [
              {
                type: "goal",
                goal: {
                  effector: { type: "shin", side, at: 1 },
                  target: {
                    type: "segment",
                    link: side === "left" ? "rightUpperLeg" : "leftUpperLeg",
                    share: 1,
                  },
                },
                start: "ankleContact",
                end: "ankleRelease",
              },
            ],
            back: "footDown",
          }),
        ],
      }),
    ),
  );
}
