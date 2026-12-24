import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieHumanInput, IAutoMovieStagingValue, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

import { captureBody } from "../../../executable/cases/captureBody";
import type { IPlacedModel } from "./IPlacedModel";
import { STAGE_LOCATION } from "./STAGE_LOCATION";
import { turnedBy } from "../../statement/turnedBy";

/**
 * A person of the measured population who stands with hanging arms and faces +Z.
 *
 * @param props.person Name of the person in the population.
 * @param props.at The ground below the hips.
 * @param props.facing Degrees by which the person is turned about the vertical.
 * @param props.values Coordinates that differ from standing at rest.
 */
export function placePerson(props: {
  readonly id: string;
  readonly person: Extract<Parameters<typeof captureBody>[0], string>;
  readonly at: IAutoMovieVector3;
  readonly facing?: number;
  readonly values?: readonly IAutoMovieStagingValue[];
}): IPlacedModel {
  const { id, person, at, facing = 0, values = [] } = props;
  const declaration: IAutoMovieHumanInput = { ...captureBody(person, STAGE_LOCATION), id };
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const rig = compiler.model.product(declaration, { type: "rig" });
  compiler.close();
  assert.ok(rig.success, JSON.stringify(rig));
  // The heel rests below the hips, in whose frame its place is stated.
  const heel = rig.value.ends?.find((end) => end.id === "leftHeel");
  assert.ok(heel !== undefined, `${person} has no heel`);
  const height: number = -heel.rest.position.y;
  return {
    declaration, height,
    body: {
      id, location: STAGE_LOCATION, rig: { type: "reference", target: "human", id, location: STAGE_LOCATION },
      start: { in: { type: "world" }, place: { position: { ...at, y: at.y + height }, rotation: turnedBy("y", facing) }, values },
    },
  };
}
