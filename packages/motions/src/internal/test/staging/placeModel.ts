import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieModelDeclaration, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IPlacedModel } from "./IPlacedModel";
import { assure } from "./assure";
import { withStageCompiler } from "./withStageCompiler";
import { turnedBy } from "../../statement/turnedBy";

/**
 * A declared model that stands in a staging under its own id.
 *
 * @param props.at Where the origin of the model is.
 * @param props.facing Degrees by which it is turned about the vertical.
 * @param props.fixed Whether it stays there unless a statement moves it.
 * @param props.compiler Owned compiler session to reuse. Absent, uses the active scoped session or opens a standalone one.
 */
export function placeModel(props: {
  readonly declaration: IAutoMovieModelDeclaration;
  readonly at: IAutoMovieVector3;
  readonly facing?: number;
  readonly fixed?: boolean;
  readonly compiler?: AutoMovieCompiler;
}): IPlacedModel {
  const { declaration, at, facing = 0, fixed = false, compiler } = props;
  const { id } = declaration;
  const owned: AutoMovieCompiler | undefined = compiler ?? withStageCompiler.current();
  const session: AutoMovieCompiler = owned ?? new AutoMovieCompiler();
  let root: IAutoMovieRigidTransform;
  try {
    const entity = session.model.product(declaration, { type: "entity" });
    assure(entity.success, () => JSON.stringify(entity));
    // A model without joints has no entity, and its root is its origin.
    root = entity.value?.root.frame ??
      { position: { x: 0, y: 0, z: 0 }, rotation: turnedBy("y", 0) };
  } finally {
    if (owned === undefined) session.close();
  }
  return {
    declaration, height: root.position.y,
    body: {
      id, rig: { type: "reference", target: "model", id },
      start: { in: { type: "world" }, place: AutoMovieGeometryRigidTransform.prepareCompose({ position: at, rotation: turnedBy("y", facing) })(root) },
      ...(fixed ? { fixed } : {}),
    },
  };
}
