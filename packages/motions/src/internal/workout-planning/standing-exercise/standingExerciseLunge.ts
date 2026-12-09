import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExercise,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanJoints,
} from "@automovie/interface";

import { AutoMovieMotionHumanFoot } from "../../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanLimits } from "../../../authoring/AutoMovieMotionHumanLimits";
import { standingWorkoutArms } from "../standing-workout/standingWorkoutArms";
import { standingWorkoutUpright } from "../standing-workout/standingWorkoutUpright";
import type { IStandingExerciseRow } from "./IStandingExerciseRow";
import { standingExerciseFeet } from "./standingExerciseFeet";

/**
 * The forward lunge's repetition: the lead foot swings out over the first
 * quarter of the eccentric span and lands at `plant`, and from `lower` the
 * hips come down until the lead thigh is level over an upright shank and the
 * trailing thigh hangs under its hip at `bottom`, that leg's shank level
 * behind it on a foot stood on its ball with the ankle at the performer's
 * dorsiflexion range; the hips rise again until `push`, and from `recover`
 * the lead foot swings back beside the other over the last quarter of the
 * concentric span to stand at `top`. The lead foot lands a thigh and a shank
 * ahead of its entry place, so the hips stand a thigh behind it at the
 * bottom (the contract's geometry; the quarter-span swing is provisional).
 *
 * @param context The standing entry and the lunge.
 * @param tempo The spans.
 * @param top Seconds paused on top.
 * @returns The row.
 */
export function standingExerciseLunge(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanExercise.IParams>,
  tempo: IAutoMovieMotionHumanExercise.ITempo,
  top: number,
): IStandingExerciseRow {
  const lead: AutoMovieHumanSide = context.params.side ?? "right";
  const trail: AutoMovieHumanSide = lead === "right" ? "left" : "right";
  const count: number = context.params.count ?? 3;
  const { thigh, shank, shoulderHalfWidth } = context.body.measure;
  // The lead footprint, a thigh and a shank ahead of its entry place, in the
  // pattern's shoulder widths.
  const step: IAutoMovieMotionHumanBase.IFootfall<string> =
    AutoMovieMotionHumanFoot.pattern<string>(context, {
      lead,
      pattern: [[true, 0, (thigh + shank) / (2 * shoulderHalfWidth)]],
      windows: [{ leave: "eccentricStart1", time: "plant1" }],
      clearance: 0,
    }).steps[0]!;
  const dorsiflexion: number =
    AutoMovieMotionHumanLimits.of(context).joints[`${trail}Foot`]?.flexion
      .maximum ?? 0;
  const arms: IAutoMovieMotionHumanJoints.Angles = standingWorkoutArms([0, 5, 0], 5);
  const standing: IAutoMovieMotionHumanExerciseKey.IKey =
    standingWorkoutUpright(arms);
  // Landed, the legs straddle the step with the hips still high.
  const planted: IAutoMovieMotionHumanExerciseKey.IKey = standingWorkoutUpright({
    ...arms,
    [`${lead}UpperLeg`]: [30, 0, 0],
    [`${lead}LowerLeg`]: [15, 0, 0],
    [`${trail}UpperLeg`]: [-20, 0, 0],
    [`${trail}LowerLeg`]: [20, 0, 0],
  });
  const bottom: IAutoMovieMotionHumanExerciseKey.IKey = standingWorkoutUpright({
    ...arms,
    [`${lead}UpperLeg`]: [90, 0, 0],
    [`${lead}LowerLeg`]: [90, 0, 0],
    [`${lead}Foot`]: [0, 0, 0],
    [`${trail}UpperLeg`]: [0, 0, 0],
    [`${trail}LowerLeg`]: [90, 0, 0],
    [`${trail}Foot`]: [dorsiflexion, 0, 0],
  });
  const reps: number[] = Array.from({ length: count }, (_, i: number) => i + 1);
  return {
    steps: [
      {
        leave: "eccentricStart",
        arrive: "plant",
        seconds: tempo.eccentricDuration * SWING,
        key: planted,
      },
      {
        leave: "lower",
        arrive: "bottom",
        seconds: tempo.eccentricDuration * (1 - SWING),
        hold: tempo.bottomPauseDuration,
        key: bottom,
      },
      {
        leave: "concentricStart",
        arrive: "push",
        seconds: tempo.concentricDuration * (1 - SWING),
        key: planted,
      },
      {
        leave: "recover",
        arrive: "top",
        seconds: tempo.concentricDuration * SWING,
        hold: top,
        key: standing,
      },
    ],
    contacts: [
      AutoMovieMotionHumanFoot.entryContact<string>(context, trail, "ball"),
      ...standingExerciseFeet(
        context,
        lead,
        reps.map((n: number): IAutoMovieMotionHumanFoot.IPatternWindow<string> => ({
          leave: `eccentricStart${n}`,
          time: `top${n}`,
        })),
      ),
      ...reps.map(
        (n: number): IAutoMovieMotionHumanBase.ISupportContact<string> => ({
          effector: { type: "foot", side: lead, point: step.point ?? "ball" },
          target: step.target,
          start: `plant${n}`,
          end: `recover${n}`,
        }),
      ),
    ],
    balance: "free",
  };
}

/** The share of a lunge's eccentric or concentric span its foot swings. */
const SWING: number = 0.25;
