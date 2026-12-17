import type {
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanInstrumentStroke,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPhasesTransport,
  IAutoMovieMotionHumanTimedOperation,
} from "@automovie/interface";

import type { HumanStickPhase } from "./HumanStickPhase";

/**
 * Raise a held stick, touch the surface, rebound and return the arm.
 *
 * @see https://ae.vicfirth.com/wp-content/uploads/FA-Drumset-Lessons-1-2.pdf
 */
export function declareHumanStickStroke({
  hand,
  stick,
  surface,
  height,
}: IAutoMovieMotionHumanInstrumentStroke.IStickStroke): IAutoMovieMotionHumanTimedOperation<
  HumanStickPhase,
  IAutoMovieMotionHumanPartReachArm<HumanStickPhase | "end">
> {
  const face: IAutoMovieMotionHumanEffectorHeld = {
    type: "held",
    prop: stick,
    site: "face",
  };
  const raised: IAutoMovieMotionFrameTargetOffset = {
    type: "offset",
    of: surface,
    transform: {
      position: { x: 0, y: height, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  const travel: IAutoMovieMotionHumanPhasesTransport = {
    type: "transport",
    reach: {
      type: "effector",
      limb: hand === "left" ? "leftArm" : "rightArm",
      side: hand,
      target: raised,
      effector: face,
    },
  };
  return {
    clock: {
      phases: [
        { name: "raise", length: travel, event: false },
        { name: "ready", length: { type: "transport", reach: height } },
        { name: "contact1", length: { type: "transport", reach: height } },
        { name: "recover", length: travel },
      ],
    },
    operation: {
      type: "reachArm",
      props: {
        side: hand,
        stages: [
          {
            type: "goal",
            start: "ready",
            goal: { effector: face, target: raised, align: "contact" },
          },
          {
            type: "goal",
            start: "contact1",
            touch: true,
            goal: { effector: face, target: surface, align: "contact" },
          },
          {
            type: "goal",
            start: "recover",
            goal: { effector: face, target: raised, align: "contact" },
          },
        ],
        back: "end",
      },
    },
  };
}
