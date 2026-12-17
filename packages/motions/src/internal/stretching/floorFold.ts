import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFloorStretch,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { performLayered } from "../layered-action/performLayered";

/** Fold a seated body over its extended legs, hold it and sit up again. */
export function floorFold(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanFloorStretch.IFold | IAutoMovieMotionHumanFloorStretch.IHurdler
  >,
): ReturnType<typeof performLayered> {
  const { params }: typeof context = context;
  const { enter, hold, release, bend }: typeof params = params;
  const straight: AutoMovieHumanSide | undefined =
    "side" in params ? params.side : undefined;
  const folded: IAutoMovieMotionHumanPose.IBodyShape = {
    pitch: bend[0],
    // The pelvis turns slightly toward the bent knee.
    yaw: straight === undefined ? 0 : straight === "right" ? 15 : -15,
    joints: {
      spine: [bend[1], 0, 0],
      chest: [bend[2], 0, 0],
      ...("side" in params
        ? hurdler(params)
        : { leftLowerLeg: [0, 0, 0], rightLowerLeg: [0, 0, 0] }),
    },
  };
  return performLayered<string>(context, {
    timing: {
      phases: [
        { name: "enter", length: enter, fixed: true },
        { name: "reached", length: hold, fixed: true },
        { name: "release", length: release, fixed: true },
      ],
    },
    body: [
      AutoMovieMotionHumanBase.support<string>({
        contacts: [
          { effector: { type: "region", region: "seat" } },
          ...(["left", "right"] as const)
            .filter((side) => straight === undefined || side === straight)
            .map((side) => ({
              effector: { type: "foot", side, point: "heel" } as const,
            })),
        ],
        selfContacts:
          straight === undefined
            ? undefined
            : [
                {
                  effector: {
                    type: "foot",
                    side: AutoMovieMotionHumanDominance.other(straight),
                    point: "sole",
                  },
                  on: {
                    type: "segment",
                    link: `${straight}UpperLeg`,
                    share: 0.78,
                    face: AutoMovieMotionHumanDominance.other(straight),
                  },
                  start: "reached",
                  end: "release",
                },
              ],
        keys: [
          { time: "reached", posture: folded, stop: true },
          { time: "release", posture: folded, stop: true },
          { time: "end", posture: "entered", stop: true },
        ],
        ends: "seated",
      }),
    ],
    decisive: "reached",
    interrupts: defineHumanCuts({
      rows: [
        { target: "any", window: { start: "release", end: 1 }, blend: "smooth" },
      ],
    }),
  });
}

/** One leg extended, the other opened to the side, the arms reaching forward. */
function hurdler({
  side,
  bent: [open, turn, knee],
}: IAutoMovieMotionHumanFloorStretch.IHurdler): IAutoMovieMotionHumanPose.IBodyShape["joints"] {
  const other: AutoMovieHumanSide = AutoMovieMotionHumanDominance.other(side);
  return {
    leftUpperArm: [50, 10, 0],
    leftLowerArm: [15, 0, 0],
    rightUpperArm: [50, 10, 0],
    rightLowerArm: [15, 0, 0],
    [`${side}UpperLeg`]: [93, 20, 0],
    [`${side}LowerLeg`]: [0, 0, 0],
    [`${other}UpperLeg`]: { abduction: open, twist: turn },
    [`${other}LowerLeg`]: [knee, 0, 0],
    [`${other}Foot`]: [-25, -10, 0],
  };
}
