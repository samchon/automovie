import { AutoMovieArchetypeHorse } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

import { HORSE_INPUTS } from "../motions/horseInputs";
import type { IPlacedModel } from "./IPlacedModel";
import { STAGE_LOCATION } from "./STAGE_LOCATION";

/**
 * A horse that stands on its four hooves and faces +Z.
 *
 * @param props.horse Which of the two bare adults.
 * @param props.at The ground below the origin of its model.
 */
export function placeHorse(props: { readonly id: string; readonly horse: "horse" | "cob"; readonly at: IAutoMovieVector3 }): IPlacedModel {
  const { id, horse, at } = props;
  const declaration = AutoMovieArchetypeHorse.create({ ...HORSE_INPUTS[horse], location: STAGE_LOCATION, id }, 3);
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const entity = compiler.model.product(declaration, { type: "entity" });
  compiler.close();
  assert.ok(entity.success, JSON.stringify(entity));
  const root = entity.value?.rig.bones.find((bone) => bone.parent === null);
  assert.ok(root !== undefined, `${horse} has no root`);
  const { translation: { x, y, z }, rotation } = root.rest;
  return {
    declaration, height: y,
    body: {
      id, location: STAGE_LOCATION, rig: { type: "reference", target: "model", id, location: STAGE_LOCATION },
      start: { in: { type: "world" }, place: { position: { x: at.x + x, y: at.y + y, z: at.z + z }, rotation } },
    },
  };
}
