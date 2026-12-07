import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanWorkout,
  IAutoMovieMotionHumanWorkoutKind,
} from "@automovie/interface";

import { readFloorEntryPosture } from "../../floor-support/readFloorEntryPosture";
import type { IWorkoutFloorEntry } from "./IWorkoutFloorEntry";

/** Classify the exercise's held floor stance at entry. */
export function prepareWorkoutFloorStance(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWorkout.IParams>,
  kind: IAutoMovieMotionHumanWorkoutKind,
): IWorkoutFloorEntry {
  const p: IAutoMovieMotionHumanWorkout.IParams = context.params;
  const floorStance: boolean =
    p.on === undefined &&
    p.load === undefined &&
    kind.hands === true &&
    kind.base === "leaning" &&
    kind.anchor === "hips";
  // Whether each part a held floor stance bears on has a ground plant or
  // bear in the entry's supports.
  let leftHand: boolean = false;
  let rightHand: boolean = false;
  let leftFoot: boolean = false;
  let rightFoot: boolean = false;
  for (const support of context.entry.supports) {
    if (
      support.support.kind !== "ground" ||
      (support.kind !== "plant" && support.kind !== "bear")
    )
      continue;
    if (support.part === "leftHand") leftHand = true;
    else if (support.part === "rightHand") rightHand = true;
    else if (support.part === "leftFoot") leftFoot = true;
    else if (support.part === "rightFoot") rightFoot = true;
  }
  const held: boolean =
    floorStance &&
    (p.kind === "plank" || p.kind === "pushUp") &&
    context.entry.base.kind === "leaning" &&
    leftHand &&
    rightHand &&
    leftFoot &&
    rightFoot;
  const lowered: boolean =
    floorStance &&
    (context.entry.base.kind === "kneeling" ||
      context.entry.base.kind === "crouched");
  return {
    held,
    entered: lowered || held ? readFloorEntryPosture(context) : null,
  };
}
