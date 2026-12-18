import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { PICK_UP } from "./PICK_UP";
import type { PickUpPhase } from "./PickUpPhase";

/** Close one hand on a prop's handle, then raise the prop and bring it to a carry. */
export function prepareHumanPickUp(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  interrupts?: IAutoMovieMotionHumanPreparedCuts,
): ReturnType<typeof PICK_UP> {
  const { prop, handle, along, hand, lift = 0.1, use }: IAutoMovieMotionHumanPickUp.IParams =
    context.params;
  const target: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: prop,
    site: handle,
  };
  const dominant: IAutoMovieMotionHumanSideRule = { type: "dominant", limb: "hand" };
  const reach: IAutoMovieMotionHumanPhases.Length = hand === undefined
    ? { type: "sided", by: dominant, left: reaching("left"), right: reaching("right") }
    : reaching(hand);
  return PICK_UP(context, {
    timing: {
      phases: [
        { name: "reach", length: reach, event: false },
        ...(lift === 0
          ? [
              { name: "gripClosed", length: 0 } as const,
              { name: "lifted", length: 0 } as const,
            ]
          : [
              {
                name: "gripClosed",
                length: { type: "default", key: "grip.load" },
                still: true,
              } as const,
              {
                name: "liftOff",
                length: { type: "aimed", reach: lift, target: 0 },
              } as const,
              { name: "lifted", length: reach } as const,
              { name: "upright", length: 0 } as const,
            ]),
      ],
    },
    groups: [[
      hand === undefined
        ? { type: "sided", by: dominant, left: grip("left"), right: grip("right") }
        : grip(hand),
    ]],
    ...(interrupts === undefined ? {} : { interrupts }),
  });

  function reaching(side: AutoMovieHumanSide): IAutoMovieMotionHumanPhases.Length {
    return {
      type: "aimed",
      reach: {
        type: "effector",
        limb: side === "left" ? "leftArm" : "rightArm",
        side,
        target,
      },
      target: { type: "grip", target, side },
    };
  }

  function grip(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanOperand<PickUpPhase | "start" | "end"> {
    const rise: readonly IAutoMovieMotionHumanReach.IStage<PickUpPhase>[] = [
      {
        type: "goal",
        goal: {
          effector: { type: "held", prop },
          target: {
            type: "offset",
            of: { type: "root", entity: prop },
            axes: "world",
            transform: {
              position: { x: 0, y: lift, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
          align: "frame",
          track: "frozen",
        },
        start: "lifted",
      },
      {
        type: "goal",
        goal: {
          effector: { type: "held", prop, site: handle },
          target: { type: "place", name: "carry", side },
        },
        start: "upright",
      },
    ];
    return {
      type: "gripOn",
      props: {
        target,
        side,
        ...(along === undefined ? {} : { along }),
        ...(use === undefined ? {} : { use }),
        time: "gripClosed",
        ...(lift === 0 ? {} : { stages: rise }),
      },
    };
  }
}
