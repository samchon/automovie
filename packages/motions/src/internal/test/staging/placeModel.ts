import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieModelDeclaration, IAutoMoviePartModel, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IPlacedModel } from "./IPlacedModel";
import { assure } from "./assure";
import { rotatedBy } from "./rotatedBy";
import { withStageCompiler } from "./withStageCompiler";

/**
 * A declared model that stands in a staging under its own id.
 *
 * @param props.at Where the origin of the model is.
 * @param props.facing Degrees by which it is turned about the vertical.
 * @param props.fixed Whether it stays there unless a statement moves it.
 * @param props.compiler Owned compiler session to reuse. Absent, uses the active scoped session or opens a standalone one.
 */
export function placeModel(props: {
  readonly declaration: IAutoMovieModelDeclaration | IAutoMoviePartModel;
  readonly at: IAutoMovieVector3;
  readonly facing?: number;
  /** A site at which to measure the standing height, in the model's own frame. */
  readonly heightAt?: string;
  readonly fixed?: boolean;
  readonly compiler?: AutoMovieCompiler;
}): IPlacedModel {
  const { declaration, at, facing = 0, fixed = false, compiler } = props;
  const { id, type } = declaration;
  const owned: AutoMovieCompiler | undefined = compiler ?? withStageCompiler.current();
  const session: AutoMovieCompiler = owned ?? new AutoMovieCompiler();
  let root: IAutoMovieRigidTransform;
  let height: number;
  try {
    const entity = session.model.product(declaration, { type: "entity" });
    assure(entity.success, () => JSON.stringify(entity));
    // A model without joints has no entity, and its root is its origin.
    root = entity.value?.root.frame ??
      { position: { x: 0, y: 0, z: 0 }, rotation: rotatedBy("y", 0) };
    height = root.position.y;
    if (props.heightAt !== undefined) {
      const places = session.model.product(declaration, { type: "affordances" });
      assure(places.success, () => JSON.stringify(places));
      const site = places.value.find(({ id }) => id === props.heightAt);
      assure(site, () => `Missing standing site ${props.heightAt} on ${id}: ${places.value.map((one) => one.id).join(", ")}`);
      height = site.frame.translation.y;
      assure(height > 0, () => `The standing height at ${props.heightAt} on ${id} is ${height}`);
    }
  } finally {
    if (owned === undefined) session.close();
  }
  return {
    declaration, height,
    body: {
      id, rig: { type: "reference", target: type, id },
      start: { in: { type: "world" }, place: AutoMovieGeometryRigidTransform.prepareCompose({ position: at, rotation: rotatedBy("y", facing) })(root) },
      ...(fixed ? { fixed } : {}),
    },
  };
}
