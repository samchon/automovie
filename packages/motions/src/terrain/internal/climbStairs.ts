import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanClimbStairs,
  IAutoMovieMotionHumanCut,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";

/**
 * Climbing a flight of stairs up or down from standing before its first nosing,
 * step over step (one foot per tread) or step by step (both feet on each
 * tread), ending with both feet on the last tread.
 *
 * The steps are `AutoMovieMotionHumanStep.climb`'s: each foot on the middle of
 * its tread, each swing clearing every nosing, the pelvis as high as both legs
 * reach, the trunk inclined forward going up and by a walk's inclination going
 * down, at 90 steps a minute scaled by the square root of the hip height (Mian,
 * Narici, Minetti and Baltzopoulos 2007, Gait Posture 26:463; Alexander 1984),
 * timed by `AutoMovieMotionHumanStep.climbing` and varied by the manner's
 * tempo. Events: `toeOff<n>` and `treadContact<n>` per step, numbered from 1,
 * and `arrived` when the last foot lands. A foot on a tread bears on the prop
 * `on` names, or on the fixed floor frame when no prop is named. An optional
 * handrail names the gripping hand and a bar on the fixed stair prop; the grip
 * bears along that axis, then releases before the final stance. A following
 * walk can turn on the landing. The caller gives the tread count, direction and
 * pattern, with tread dimensions and the distance to the first nosing in
 * metres. Defaults and refusals follow {@link AutoMovieMotionHumanStep.climb}.
 * Skill and seed vary the time of each intermediate step while preserving the
 * final arrival.
 */
export const climbStairs: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanClimbStairs.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "climbStairs",
    // The climb ends into standing or walking once both feet are on the last
    // tread.
    interrupts: AutoMovieMotionHumanCut.table({
      rows: (["stand", "walk"] as const).map(
        (target: "stand" | "walk"): IAutoMovieMotionHumanCut.IRow => ({
          target,
          window: { start: "arrived", end: 1 },
          blend: "deliberate",
        }),
      ),
    }),
    // The legs and trunk carry the climb while the head, arms and hands
    // remain free.
    yields: ["head", "leftHand", "rightHand", "leftArm", "rightArm"],
    plan: act,
  });

/*
 * A climb's act: the steps up to the arrival, then the settle on the last
 * tread, over the entry stance.
 * Parameter context: The flight, the pattern, the lead, the prop, the rail
 * and the manner.
 * Returns: The act.
 * When the flight refuses the stairs or the rail is out of reach.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanClimbStairs.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const { manner, ...flight }: IAutoMovieMotionHumanClimbStairs.IParams =
    context.params;
  const climbed: IAutoMovieMotionHumanStep.IClimbed =
    AutoMovieMotionHumanStep.climbing(context, flight);
  const phases: IAutoMovieMotionHumanPhases<ClimbInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      ...(manner === undefined ? {} : { manner }),
      phases: [
        { name: "climb", length: climbed.seconds, event: false },
        { name: "arrived", length: climbed.settle },
      ],
    });
  const hand: IAutoMovieMotionHumanClimbStairs.IRail["hand"] | undefined =
    flight.rail?.hand;
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    decisive: "arrived",
    // A hand on the rail is the rail's; the other arm stays free.
    ...(hand === undefined
      ? {}
      : {
          yields: [
            "head",
            hand === "left" ? "rightArm" : "leftArm",
            hand === "left" ? "rightHand" : "leftHand",
          ],
        }),
    parts: [
      AutoMovieMotionHumanStep.climb(context, {
        ...flight,
        phases,
        to: "arrived",
      }),
    ],
  };
}

/*
 * The climb's instants.
 */
type ClimbInstant = "start" | "climb" | "arrived" | "end";
