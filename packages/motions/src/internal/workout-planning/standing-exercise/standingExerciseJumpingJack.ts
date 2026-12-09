import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExercise,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import { AutoMovieMotionHumanFoot } from "../../../authoring/AutoMovieMotionHumanFoot";
import { STANDING_WORKOUT_BOTH_FEET } from "../standing-workout/STANDING_WORKOUT_BOTH_FEET";
import { standingWorkoutArms } from "../standing-workout/standingWorkoutArms";
import { standingWorkoutUpright } from "../standing-workout/standingWorkoutUpright";
import type { IStandingExerciseRow } from "./IStandingExerciseRow";
import { standingExerciseFeet } from "./standingExerciseFeet";

/**
 * The jumping jack's repetition: from `eccentricStart` both feet leave the
 * floor, the body rising 4 cm to `apexOut` halfway through the flight, and
 * land apart at `bottom`, each 1.5 half shoulder widths from the midline,
 * the straight arms swept up over the head; after the bottom pause they jump
 * back from `concentricStart` over `apexIn` to land together at `top` with
 * the arms down at the sides. The flight spans are the eccentric and
 * concentric seconds; the feet bear on their balls on landing (the
 * contract's spacing and hop, provisional).
 *
 * @param context The standing entry and the drill.
 * @param tempo The spans.
 * @param top Seconds paused on top.
 * @returns The row.
 */
export function standingExerciseJumpingJack(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanExercise.IParams>,
  tempo: IAutoMovieMotionHumanExercise.ITempo,
  top: number,
): IStandingExerciseRow {
  const count: number = context.params.count ?? 3;
  const { shoulderHalfWidth, hipHalfWidth, stature } = context.body.measure;
  // Each foot moves out from under its hip to 1.5 half shoulder widths from
  // the midline, in the pattern's shoulder widths.
  const out: number = (1.5 * shoulderHalfWidth - hipHalfWidth) / (2 * shoulderHalfWidth);
  const apart: readonly IAutoMovieMotionHumanBase.IFootfall<string>[] =
    AutoMovieMotionHumanFoot.pattern<string>(context, {
      lead: "right",
      pattern: [
        [true, -out, 0],
        [false, out, 0],
      ],
      windows: [
        { leave: "eccentricStart1", time: "bottom1" },
        { leave: "eccentricStart1", time: "bottom1" },
      ],
      clearance: 0,
    }).steps;
  const hop: number = HOP / stature;
  const open: IAutoMovieMotionHumanExerciseKey.IKey = standingWorkoutUpright({
    leftUpperLeg: [0, OPEN, 0],
    rightUpperLeg: [0, OPEN, 0],
    leftUpperArm: [0, 170, 0],
    rightUpperArm: [0, 170, 0],
    leftLowerArm: [10, 0, 0],
    rightLowerArm: [10, 0, 0],
  });
  const closed: IAutoMovieMotionHumanExerciseKey.IKey = standingWorkoutUpright(
    standingWorkoutArms([0, 10, 0], 10),
  );
  // Halfway through a flight the legs and arms are halfway between.
  const between: IAutoMovieMotionHumanExerciseKey.IKey = {
    ...standingWorkoutUpright({
      leftUpperLeg: [0, OPEN / 2, 0],
      rightUpperLeg: [0, OPEN / 2, 0],
      leftUpperArm: [0, 90, 0],
      rightUpperArm: [0, 90, 0],
      leftLowerArm: [10, 0, 0],
      rightLowerArm: [10, 0, 0],
    }),
    lift: hop,
  };
  const reps: number[] = Array.from({ length: count }, (_, i: number) => i + 1);
  return {
    steps: [
      {
        leave: "eccentricStart",
        arrive: "apexOut",
        seconds: tempo.eccentricDuration / 2,
        key: between,
      },
      {
        leave: "fallOut",
        arrive: "bottom",
        seconds: tempo.eccentricDuration / 2,
        hold: tempo.bottomPauseDuration,
        key: open,
      },
      {
        leave: "concentricStart",
        arrive: "apexIn",
        seconds: tempo.concentricDuration / 2,
        key: between,
      },
      {
        leave: "fallIn",
        arrive: "top",
        seconds: tempo.concentricDuration / 2,
        hold: top,
        key: closed,
      },
    ],
    contacts: STANDING_WORKOUT_BOTH_FEET.flatMap((side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.ISupportContact<string>[] => [
      ...standingExerciseFeet(
        context,
        side,
        reps.map((n: number): IAutoMovieMotionHumanFoot.IPatternWindow<string> => ({
          leave: `eccentricStart${n}`,
          time: `top${n}`,
        })),
        "ball",
      ),
      ...reps.map(
        (n: number): IAutoMovieMotionHumanBase.ISupportContact<string> => {
          // The pattern lists the right (lead) footprint first.
          const footprint: IAutoMovieMotionHumanBase.IFootfall<string> =
            apart[side === "right" ? 0 : 1]!;
          return {
            effector: { type: "foot", side, point: footprint.point ?? "ball" },
            target: footprint.target,
            start: `bottom${n}`,
            end: `concentricStart${n}`,
          };
        },
      ),
    ]),
    balance: "free",
  };
}

/** The hop each jump lifts the body by, metres (the contract's, provisional). */
const HOP: number = 0.04;

/** Each hip's abduction with the feet apart, degrees (provisional). */
const OPEN: number = 12;
