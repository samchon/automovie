import type { IAutoMovieStagingGroup } from "@automovie/interface";

import { inTurn } from "../../../executable/cases/staged/inTurn";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionFloor } from "../../../templates/locomotion/floor/AutoMovieMotionFloor";
import { AutoMovieMotionKneel } from "../../../templates/locomotion/floor/AutoMovieMotionKneel";
import { AutoMovieMotionSeat } from "../../../templates/locomotion/floor/AutoMovieMotionSeat";
import { AutoMovieMotionWalk } from "../../../templates/locomotion/walking/AutoMovieMotionWalk";
import { UNSTATED } from "../../statement/UNSTATED";
import { onPart } from "../../statement/onPart";
import { STAGE_START } from "../staging/STAGE_START";
import type { MATRIX_PERFORMERS } from "./MATRIX_PERFORMERS";

type Performer = keyof typeof MATRIX_PERFORMERS;

const START = { id: "act", from: STAGE_START, body: "actor" } as const;
const GROUND = onPart("ground", "top");
const PEOPLE = ["longArms", "small", "child"] as const satisfies readonly Performer[];

/** Templates that name the parts of a body themselves, each with the performers that have such parts. The scene has a `ground` and a `stool`. */
export const MATRIX_ACTS: Readonly<Record<string, IMatrixAct>> = {
  walk: {
    by: PEOPLE,
    act: () => AutoMovieMotionWalk.walk({
      ...START, ...inTurn([{ side: "left", z: 0.3 }, { side: "right", z: 0.6 }, { side: "left", z: 0.6 }]),
      by: "leg", seconds: 0.6, still: 0.3, loads: 0.3, shared: 0.2, on: AutoMovieMotionWalk.ROLLS, lifts: 0.05, arms: { swings: 0.1, out: 0.2, ahead: 0.07, back: 0.8 }, trunk: AutoMovieMotionWalk.TRUNK,
    }),
  },
  sit: { by: PEOPLE, act: () => AutoMovieMotionSeat.sit({ ...START, on: onPart("stool", "top"), seconds: { lowers: 0.77, sits: 0.63 }, lowerLean: 0.13, lowerShare: 0.65, leans: 0 }) },
  kneel: { by: PEOPLE, act: () => AutoMovieMotionKneel.kneel({ ...START, ground: GROUND, side: "left", on: "both", form: AutoMovieMotionKneel.FORM, still: 0.3, leans: 0, braced: true, rises: true, seconds: { ...AutoMovieMotionKneel.SHIFTS, step: 0.4, lower: 0.5, settle: 0.3, hold: 0.3 } }) },
  lieDown: { by: PEOPLE, act: () => AutoMovieMotionFloor.down({ ...START, ground: GROUND, side: "right", form: AutoMovieMotionFloor.FORM, onto: "back", still: 0.3 }) },
  dig: {
    by: ["machine"],
    act: () => AutoMovieMotionReach.bring({ ...START, end: onPart("actor", "teeth"), target: GROUND, hold: { turnX: { type: "held", value: -60 } }, arrives: 5, stance: UNSTATED }),
  },
};

interface IMatrixAct {
  readonly by: readonly Performer[];
  readonly act: () => IAutoMovieStagingGroup;
}
