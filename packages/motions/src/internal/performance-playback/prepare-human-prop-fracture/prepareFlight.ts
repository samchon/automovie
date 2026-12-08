import {
  AutoMovieEngineAir,
  AutoMovieEngineGravity,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanObject,
  IAutoMoviePhysicalShape,
  IAutoMovieProjectile,
  IAutoMovieProjectileState,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Prepare world gravity flight and the inelastic floor stop of one fragment.
 */
export function prepareFlight(
  model: IAutoMovieMotionHumanObject.IModel,
  frame: IAutoMovieRigidTransform,
  localVelocity: IAutoMovieVector3,
): (t: number) => IAutoMovieRigidTransform {
  const shapes: readonly IAutoMoviePhysicalShape[] = model.shapes?.() ?? [];
  let height: number = Infinity;
  for (const shape of shapes)
    height = Math.min(
      height,
      AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(frame).min.y,
    );
  if (height < 0 || height === Infinity)
    throw new RangeError(
      "A departing fragment needs colliders on or above the floor at the fracture.",
    );

  const velocity: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    localVelocity,
  );
  const projectile: IAutoMovieProjectile = {
    origin: frame.position,
    velocity,
    gravity: AutoMovieEngineGravity.DOWN,
  };

  // The positive root of h + vy*t - g*t²/2. Rationalize the descending
  // branch to avoid subtracting nearly equal speeds near the floor.
  const gravity: number = AutoMovieEngineGravity.STANDARD;
  const impactSpeed: number = Math.hypot(
    velocity.y,
    Math.sqrt(height) * Math.sqrt(2 * gravity),
  );
  const stop: number =
    velocity.y < 0
      ? height / (impactSpeed / 2 - velocity.y / 2)
      : velocity.y / gravity + impactSpeed / gravity;
  const fall: (t: number) => IAutoMovieProjectileState =
    AutoMovieEngineAir.prepareProjectile(projectile);
  const rest: IAutoMovieVector3 = {
    ...fall(stop).position,
    y: frame.position.y - height,
  };
  return (t: number): IAutoMovieRigidTransform => ({
    position: t < stop ? fall(t).position : { ...rest },
    rotation: { ...frame.rotation },
  });
}
