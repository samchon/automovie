import { AutoMovieHumanParameters } from "@automovie/human";

import { ORIGIN } from "../../statement/ORIGIN";
import { STAGED_PEOPLE } from "../staging/STAGED_PEOPLE";
import { placeExcavator } from "../staging/placeExcavator";
import { placeHorse } from "../staging/placeHorse";
import type { IMatrixPerformer } from "./IMatrixPerformer";

/**
 * Bodies that share no proportion: two adults of different build, the rig of a child by its
 * stature alone, a horse and a machine. Each is made anew, in the session that is then active.
 */
export const MATRIX_PERFORMERS = {
  longArms: () => person(STAGED_PEOPLE["m-long-armed"]),
  small: () => person(STAGED_PEOPLE["f-small"]),
  child: () => person({ sex: "female", measures: { stature: 1000 } }),
  horse: () => ({ ...placeHorse({ id: "actor", horse: "horse", at: ORIGIN }), takes: "leftFore", around: ["leftForeCannon", "leftForePastern"] }),
  machine: () => ({ body: placeExcavator({ id: "actor", at: ORIGIN, start: [6, 2, -40] }), takes: "hook", around: ["stickLink", "bucketLink"] }),
} as const satisfies Readonly<Record<string, () => IMatrixPerformer>>;

function person(record: AutoMovieHumanParameters.IRecord): IMatrixPerformer {
  return {
    declaration: { type: "human", id: "actor", ...AutoMovieHumanParameters.fromRecord(record) },
    body: {
      id: "actor", rig: { type: "reference", target: "human", id: "actor" },
      start: { in: { type: "world" }, place: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    },
    takes: "rightPalm", around: ["leftLowerLeg", "leftFoot"],
  };
}
