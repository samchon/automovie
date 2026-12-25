import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieHumanParameters } from "@automovie/human";
import type { IAutoMovieHumanInput, IAutoMovieStagingValue, IAutoMovieVector3 } from "@automovie/interface";

import { turnedBy } from "../../statement/turnedBy";
import type { IPlacedModel } from "./IPlacedModel";
import { STAGED_PEOPLE } from "./STAGED_PEOPLE";
import { assure } from "./assure";
import { withStageCompiler } from "./withStageCompiler";

/**
 * One of the known people who stands with hanging arms and faces +Z.
 *
 * @param props.person Name of the person in `STAGED_PEOPLE`.
 * @param props.at The ground below the hips.
 * @param props.facing Degrees by which the person is turned about the vertical.
 * @param props.values Coordinates that differ from standing at rest.
 * @param props.compiler Owned compiler session to reuse. Absent, uses the active scoped session or opens a standalone one.
 */
export function placePerson(props: {
  readonly id: string;
  readonly person: keyof typeof STAGED_PEOPLE;
  readonly at: IAutoMovieVector3;
  readonly facing?: number;
  readonly values?: readonly IAutoMovieStagingValue[];
  readonly compiler?: AutoMovieCompiler;
}): IPlacedModel {
  const { id, person, at, facing = 0, values = [], compiler } = props;
  const declaration: IAutoMovieHumanInput = { type: "human", id, ...AutoMovieHumanParameters.fromRecord(STAGED_PEOPLE[person]) };
  const owned: AutoMovieCompiler | undefined = compiler ?? withStageCompiler.current();
  const session: AutoMovieCompiler = owned ?? new AutoMovieCompiler();
  let height: number;
  try {
    const rig = session.model.product(declaration, { type: "rig" });
    assure(rig.success, JSON.stringify(rig));
    // The heel rests below the hips, in whose frame its place is stated.
    const heel = rig.value.ends?.find((end) => end.id === "leftHeel");
    assure(heel !== undefined, `${person} has no heel`);
    height = -heel.rest.position.y;
  } finally {
    if (owned === undefined) session.close();
  }
  return {
    declaration, height,
    body: {
      id, rig: { type: "reference", target: "human", id },
      start: { in: { type: "world" }, place: { position: { ...at, y: at.y + height }, rotation: turnedBy("y", facing) }, values },
    },
  };
}
