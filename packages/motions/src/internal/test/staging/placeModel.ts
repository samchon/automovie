import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieModelDeclaration, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IPlacedModel } from "./IPlacedModel";
import { STAGE_LOCATION } from "./STAGE_LOCATION";
import { turnedBy } from "../../statement/turnedBy";

/**
 * A declared model that stands in a staging under its own id.
 *
 * @param props.at Where the origin of the model is.
 * @param props.facing Degrees by which it is turned about the vertical.
 * @param props.fixed Whether it stays there unless a statement moves it.
 */
export function placeModel(props: {
  readonly declaration: IAutoMovieModelDeclaration;
  readonly at: IAutoMovieVector3;
  readonly facing?: number;
  readonly fixed?: boolean;
}): IPlacedModel {
  const { declaration, at, facing = 0, fixed = false } = props;
  const { id } = declaration;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const entity = compiler.model.product(declaration, { type: "entity" });
  compiler.close();
  assert.ok(entity.success, JSON.stringify(entity));
  // A model without joints has no entity, and its root is its origin.
  const rest = entity.value?.rig.bones.find((bone) => bone.parent === null)?.rest;
  const root: IAutoMovieRigidTransform = rest === undefined
    ? { position: { x: 0, y: 0, z: 0 }, rotation: turnedBy("y", 0) }
    : { position: rest.translation, rotation: rest.rotation };
  return {
    declaration, height: root.position.y,
    body: {
      id, location: STAGE_LOCATION, rig: { type: "reference", target: "model", id, location: STAGE_LOCATION },
      start: { in: { type: "world" }, place: AutoMovieGeometryRigidTransform.prepareCompose({ position: at, rotation: turnedBy("y", facing) })(root) },
      ...(fixed ? { fixed } : {}),
    },
  };
}
