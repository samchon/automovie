import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieHumanParameters } from "@automovie/human";
import type { IAutoMovieHumanInput, IAutoMovieStagingValue, IAutoMovieVector3 } from "@automovie/interface";

import { turnedBy } from "../../statement/turnedBy";
import type { IPlacedModel } from "./IPlacedModel";
import { STAGED_PEOPLE } from "./STAGED_PEOPLE";
import { assure } from "./assure";

/**
 * One of the known people who stands with hanging arms and faces +Z.
 *
 * @param props.person Name of the person in `STAGED_PEOPLE`.
 * @param props.at The ground below the hips.
 * @param props.facing Degrees by which the person is turned about the vertical.
 * @param props.values Coordinates that differ from standing at rest.
 */
export function placePerson(props: {
  readonly id: string;
  readonly person: keyof typeof STAGED_PEOPLE;
  readonly at: IAutoMovieVector3;
  readonly facing?: number;
  readonly values?: readonly IAutoMovieStagingValue[];
}): IPlacedModel {
  const { id, person, at, facing = 0, values = [] } = props;
  const declaration: IAutoMovieHumanInput = { type: "human", id, ...AutoMovieHumanParameters.fromRecord(STAGED_PEOPLE[person]) };
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const rig = compiler.model.product(declaration, { type: "rig" });
  compiler.close();
  assure(rig.success, JSON.stringify(rig));
  // The heel rests below the hips, in whose frame its place is stated.
  const heel = rig.value.ends?.find((end) => end.id === "leftHeel");
  assure(heel !== undefined, `${person} has no heel`);
  const height: number = -heel.rest.position.y;
  return {
    declaration, height,
    body: {
      id, rig: { type: "reference", target: "human", id },
      start: { in: { type: "world" }, place: { position: { ...at, y: at.y + height }, rotation: turnedBy("y", facing) }, values },
    },
  };
}
