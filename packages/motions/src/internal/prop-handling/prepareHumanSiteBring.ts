import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import type { AutoMovieMotionHumanHandling } from "../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { SITE_BRING } from "./SITE_BRING";

/** Lay a site of each held prop on its frame as the farther hand arrives. */
export function prepareHumanSiteBring(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHandling.IBring>,
): ReturnType<typeof SITE_BRING> {
  const { hands, width = 0, hold = 0 }: AutoMovieMotionHumanHandling.IBring =
    context.params;
  const brought: readonly IBrought[] = (["left", "right"] as const).flatMap(
    (side: AutoMovieHumanSide): IBrought[] => {
      const hand: AutoMovieMotionHumanHandling.IBringHand | undefined = hands[side];
      return hand === undefined
        ? []
        : [{ side, hand, effector: { type: "held", prop: hand.prop, site: hand.site } }];
    },
  );
  return SITE_BRING(context, {
    timing: {
      phases: [
        {
          name: "bring",
          length: {
            type: "longest",
            of: brought.map((
              { side, hand, effector }: IBrought,
            ): IAutoMovieMotionHumanPhases.Length => ({
              type: "aimed",
              reach: {
                type: "effector",
                limb: side === "left" ? "leftArm" : "rightArm",
                side,
                target: hand.target,
                effector,
              },
              target: width,
            })),
          },
          event: false,
        },
        { name: "brought", length: hold, fixed: true },
      ],
    },
    groups: [
      brought.flatMap((
        { side, hand, effector }: IBrought,
      ): IAutoMovieMotionHumanOperand<"bring" | "brought" | "start" | "end">[] => [
        {
          type: "reachArm",
          props: {
            side,
            stages: [
              {
                type: "goal",
                goal: { effector, target: hand.target, align: hand.align ?? "frame" },
                start: "brought",
              },
            ],
          },
        },
        {
          type: "custodyCarry",
          props: { prop: hand.prop, sides: [side], start: "start", end: "end" },
        },
      ]),
    ],
  });
}

/** One bringing hand and the point of its prop that is laid. */
interface IBrought {
  /** The hand's side. */
  side: AutoMovieHumanSide;

  /** The held prop, its site and its target. */
  hand: AutoMovieMotionHumanHandling.IBringHand;

  /** The held point. */
  effector: IAutoMovieMotionHumanEffectorHeld;
}
