import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanExercise,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import { exerciseKeyMirror } from "../../exercise-keys/exerciseKeyMirror";
import { standingWorkoutArms } from "../standing-workout/standingWorkoutArms";
import { standingWorkoutUpright } from "../standing-workout/standingWorkoutUpright";
import type { IStandingExerciseRow } from "./IStandingExerciseRow";
import { standingExerciseFeet } from "./standingExerciseFeet";

/**
 * High knees' repetition: one knee rises over the eccentric span until its
 * thigh is level ahead of the hip with the ankle under the knee at `bottom`,
 * the opposite arm swung forward and the same arm back, both elbows at a
 * right angle as in running; it lowers over the concentric span to stand at
 * `top`. Repetitions alternate the knee, the first on `side`, and the fit
 * keeps the hips over the standing foot (the contract's keys; the arm swing
 * is provisional).
 *
 * @param context The standing entry and the drill.
 * @param tempo The spans.
 * @param top Seconds paused on top.
 * @returns The row.
 */
export function standingExerciseHighKnees(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanExercise.IParams>,
  tempo: IAutoMovieMotionHumanExercise.ITempo,
  top: number,
): IStandingExerciseRow {
  const first: AutoMovieHumanSide = context.params.side ?? "right";
  const other: AutoMovieHumanSide = first === "right" ? "left" : "right";
  const count: number = context.params.count ?? 3;
  const raised: IAutoMovieMotionHumanExerciseKey.IKey = standingWorkoutUpright({
    [`${first}UpperLeg`]: [90, 0, 0],
    [`${first}LowerLeg`]: [90, 0, 0],
    [`${first}Foot`]: [-15, 0, 0],
    [`${other}UpperArm`]: [45, 10, 0],
    [`${other}LowerArm`]: [90, 0, 0],
    [`${first}UpperArm`]: [-30, 10, 0],
    [`${first}LowerArm`]: [90, 0, 0],
  });
  // The knee of repetition n: the first side on odd repetitions.
  function lifts(side: AutoMovieHumanSide): IAutoMovieMotionHumanFoot.IPatternWindow<string>[] {
    return Array.from({ length: count }, (_, i: number) => i + 1)
      .filter((n: number): boolean => (n % 2 === 1) === (side === first))
      .map((n: number): IAutoMovieMotionHumanFoot.IPatternWindow<string> => ({ leave: `eccentricStart${n}`, time: `top${n}` }));
  }
  return {
    steps: [
      {
        leave: "eccentricStart",
        arrive: "bottom",
        seconds: tempo.eccentricDuration,
        hold: tempo.bottomPauseDuration,
        key: raised,
      },
      {
        leave: "concentricStart",
        arrive: "top",
        seconds: tempo.concentricDuration,
        hold: top,
        key: standingWorkoutUpright(standingWorkoutArms([0, 10, 0], 60)),
      },
    ],
    alternate: exerciseKeyMirror,
    contacts: [
      ...standingExerciseFeet(context, first, lifts(first)),
      ...standingExerciseFeet(context, other, lifts(other)),
    ],
    balance: "static",
  };
}
