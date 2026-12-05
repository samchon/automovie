import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanPropReader, IAutoMovieAffordance, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IRead as IRopeLineRead } from "./IRead";
import type { ILine as IRopeLineLine } from "./ILine";
import { refusal as ropeLineRefusal } from "./refusal";

/**
 * Read a rope line.
 * Parameter context: The action's context.
 * Parameter subject: The rope prop.
 * Parameter id: Its bar affordance.
 * Returns: The line.
 * If the prop moves or has no bar of that id with a
 * length.
 */
export function read(
  context: IRopeLineRead,
  subject: string,
  id: string,
  mode?: "fixedRigid",
): IRopeLineLine {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const bar: IAutoMovieAffordance | undefined = reader.prop.affordances?.find(
    (item: IAutoMovieAffordance): boolean =>
      item.id === id && item.kind === "bar",
  );
  if (
    reader.prop.motion !== undefined ||
    bar?.length === undefined ||
    bar.length <= 0
  )
    throw ropeLineRefusal("line", id, `${subject} has no fixed rope line ${id}`);
  if (
    mode === "fixedRigid" &&
    (reader.prop.fixed !== true ||
      reader.prop.soft !== undefined ||
      (reader.prop.tethers?.length ?? 0) !== 0 ||
      bar.frame.scale.x !== 1)
  )
    throw ropeLineRefusal("line", id, "the crawl needs a fixed rigid rope of unit length scale");
  const world: IAutoMovieRigidTransform = reader.frame(context.offset);
  const center: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    world.position,
    AutoMovieEngineQuaternion.rotateVector(
      world.rotation,
      bar.frame.translation,
    ),
  );
  let axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.multiply(world.rotation, bar.frame.rotation),
    { x: 1, y: 0, z: 0 },
  );
  if (axis.y < -1e-6) axis = AutoMovieEngineVector3.scale(axis, -1);
  return {
    low: AutoMovieEngineVector3.add(
      center,
      AutoMovieEngineVector3.scale(axis, -bar.length / 2),
    ),
    high: AutoMovieEngineVector3.add(
      center,
      AutoMovieEngineVector3.scale(axis, bar.length / 2),
    ),
    axis,
    length: bar.length,
    floor: world.position.y,
  };
}
