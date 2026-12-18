import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHand,
  IAutoMovieMotionHumanRitual,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { SIGN_OF_CROSS } from "./SIGN_OF_CROSS";

/**
 * Touch the forehead, the sternum and the shoulders in the rite's order, each
 * touch aimed from the one before it, and return the arm.
 */
export function signOfCross(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRitual.ISignOfCross>,
): ReturnType<typeof SIGN_OF_CROSS> {
  const side: AutoMovieHumanSide = context.params.hand ?? "right";
  const latin: boolean = (context.params.rite ?? "latin") === "latin";
  const first: IAutoMovieMotionHumanRitual.ICrossRegion = latin
    ? "shoulderLeft"
    : "shoulderRight";
  const last: IAutoMovieMotionHumanRitual.ICrossRegion = latin
    ? "shoulderRight"
    : "shoulderLeft";
  const effector: IAutoMovieMotionHumanEffectorHand = {
    type: "hand",
    side,
    surface: "middlePad",
  };
  return SIGN_OF_CROSS(context, {
    timing: {
      phases: [
        {
          name: "approach",
          length: {
            type: "aimed",
            reach: AutoMovieMotionHumanReach.travel({
              limb: side === "left" ? "leftArm" : "rightArm",
              side,
              target: { type: "site", site: "forehead" },
              effector,
            }),
            target: 0,
          },
          event: false,
        },
        {
          name: "forehead",
          length: {
            type: "aimed",
            reach: {
              type: "frames",
              from: { type: "site", site: "forehead" },
              to: { type: "site", site: "sternum" },
            },
            target: 0,
          },
        },
        {
          name: "sternum",
          length: {
            type: "aimed",
            reach: {
              type: "frames",
              from: { type: "site", site: "sternum" },
              to: { type: "site", site: first },
            },
            target: 0,
          },
        },
        {
          name: first,
          length: {
            type: "aimed",
            reach: {
              type: "frames",
              from: { type: "site", site: first },
              to: { type: "site", site: last },
            },
            target: 0,
          },
        },
        {
          name: last,
          length: {
            type: "transport",
            reach: AutoMovieMotionHumanReach.travel({
              limb: side === "left" ? "leftArm" : "rightArm",
              side,
              target: { type: "site", site: last },
              effector,
            }),
          },
        },
      ],
    },
    operands: [
      AutoMovieMotionHumanReach.arm({
        side,
        stages: (["forehead", "sternum", first, last] as const).map(
          (region) => ({
            type: "goal" as const,
            goal: { effector, target: { type: "site" as const, site: region } },
            start: region,
          }),
        ),
        back: "end",
        shape: "flat",
        recourse: [],
      }),
    ],
  });
}
