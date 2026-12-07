import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSupportTransfer,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { refuse } from "./refuse";
import type { SurfaceAxis } from "./SurfaceAxis";
import type { ISurface } from "./ISurface";

/**
 * Read a named level rectangle rigidly attached to its prop.
 */
export function surface(
  reader: IAutoMovieMotionHumanPropReader,
  target: IAutoMovieMotionHumanSupportTransfer.ISurface,
  axis: SurfaceAxis,
  start: number,
  through: number,
): ISurface {
  const found: IAutoMovieAffordance | undefined = reader.prop.affordances?.find(
    (item: IAutoMovieAffordance): boolean => item.id === target.surface,
  );
  if (
    found === undefined ||
    found.kind !== "surface" ||
    found.rides !== undefined ||
    found.frame.scale.x !== 1 ||
    found.frame.scale.y !== 1 ||
    found.frame.scale.z !== 1 ||
    found.width === undefined ||
    found.depth === undefined ||
    found.width <= 0 ||
    found.depth <= 0
  )
    refuse(
      axis,
      target,
      "The named affordance is not a rigid rectangular surface",
      "Declare an unarticulated surface with positive width and depth",
    );
  const propFrame: IAutoMovieRigidTransform = reader.frame(start);
  const rotation: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.multiply(
      propFrame.rotation,
      found.frame.rotation,
    );
  return {
    axis,
    frame: (seconds: number): IAutoMovieRigidTransform => reader.frame(seconds),
    propFrame,
    rests: reader.restsThrough?.(through) ?? false,
    origin: AutoMovieEngineVector3.add(
      propFrame.position,
      AutoMovieEngineQuaternion.rotateVector(
        propFrame.rotation,
        found.frame.translation,
      ),
    ),
    rotation,
    localRotation: found.frame.rotation,
    x: found.width / 2,
    z: found.depth / 2,
  };
}
