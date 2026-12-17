import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFloorStretch,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import { AutoMovieMotionHumanPose } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { keyJoints } from "../layered-action/keyJoints";
import { performLayered } from "../layered-action/performLayered";

/** Raise a straight leg from lying, hold it, let it go further and lower it. */
export function contractRelax(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFloorStretch.IPnf>,
): ReturnType<typeof performLayered> {
  const {
    side,
    initial,
    relaxed,
    raise,
    acquire,
    contract,
    deepen,
    hold,
    release,
  }: typeof context.params = context.params;
  return performLayered<string>(context, {
    timing: {
      phases: [
        { name: "raise", length: raise, fixed: true },
        { name: "reachEnd1", length: acquire, fixed: true },
        { name: "contract", length: contract, fixed: true },
        { name: "relax", length: deepen, fixed: true },
        { name: "reachEnd2", length: hold, fixed: true },
        { name: "release", length: release, fixed: true },
      ],
    },
    limbs: [
      AutoMovieMotionHumanPose.keys<string>({
        frame: "entry",
        channels: [`${side}Leg`],
        keys: [
          keyJoints("start"),
          raised("reachEnd1", initial),
          raised("relax", initial),
          raised("reachEnd2", relaxed),
          raised("release", relaxed),
          keyJoints("end"),
        ],
      }),
    ],
    decisive: "reachEnd2",
    interrupts: defineHumanCuts({
      rows: [
        { target: "any", window: { start: "release", end: 1 }, blend: "smooth" },
      ],
    }),
  });

  /** The straight leg held at a hip angle. */
  function raised(
    time: string,
    angle: number,
  ): IAutoMovieMotionHumanPose.IKey<string> {
    return {
      ...keyJoints(time, {
        [`${side}UpperLeg`]: [angle, 0, 0],
        [`${side}LowerLeg`]: [0, 0, 0],
      }),
      stop: true,
    };
  }
}
