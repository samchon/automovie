import { AutoMovieEngineViolationCollector, AutoMovieEngineShapeValidation, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanProp, IAutoMovieMotionHumanPropDynamics, IAutoMovieBody, IAutoMovieConstraintViolation, IAutoMovieVector3, IAutoMovieRigidTransform, IAutoMovieIntegrateMotionTrajectory } from "@automovie/interface";

import { slide as humanPropDynamicsSlide } from "./slide";

/**
 * Give a rigid prop a straight ground slide in a performance. The supplied
 * force is sampled at plan time. The prop starts at rest, keeps its
 * orientation and holds each boundary placement outside the drive's film
 * interval. Its local affordances travel with its frame.
 * Parameter prop: The rigid prop at its starting frame with body contact data.
 * Parameter drive: The horizontal direction, force in newtons and film interval.
 * Returns: A shallow copy of the prop with an authored `motion` reader.
 * When the prop already has an incompatible placement source
 * or lacks admissible body contact data, or when the drive has an invalid
 * direction, interval or sampled force.
 */
export function slideProp(
  prop: IAutoMovieMotionHumanProp,
  drive: IAutoMovieMotionHumanPropDynamics.ISlideDrive,
): IAutoMovieMotionHumanProp {
  if (
    prop.motion !== undefined ||
    prop.worn !== undefined ||
    prop.mounted !== undefined ||
    prop.held !== undefined ||
    prop.point !== undefined ||
    prop.soft !== undefined
  )
    throw new Error(
      `${prop.subject}: a force-driven slide needs a rigid prop with a rest frame and local contacts`,
    );
  const body: IAutoMovieBody | undefined = prop.body;
  if (body?.friction === undefined || body.kineticFriction === undefined)
    throw new Error(
      `${prop.subject}: a force-driven slide needs both static and kinetic friction`,
    );
  const violations: AutoMovieEngineViolationCollector =
    new AutoMovieEngineViolationCollector();
  AutoMovieEngineShapeValidation.validateBody(
    body,
    `${prop.subject}.body`,
    violations,
  );
  violations.unitQuaternion(
    `${prop.subject}.frame.rotation`,
    prop.frame.rotation,
    "slide start rotation",
  );
  if (violations.items.length > 0)
    throw new Error(
      violations.items
        .map(
          (item: IAutoMovieConstraintViolation): string =>
            `${item.path}: ${item.expected}`,
        )
        .join(". "),
    );

  const length: number = Math.hypot(drive.direction.x, drive.direction.z);
  if (drive.direction.y !== 0 || length <= 0)
    throw new Error(
      `${prop.subject}: a force-driven slide needs a nonzero horizontal direction`,
    );
  const direction: IAutoMovieVector3 = {
    x: drive.direction.x / length,
    y: 0,
    z: drive.direction.z / length,
  };
  const frame: IAutoMovieRigidTransform = {
    position: { ...prop.frame.position },
    rotation: { ...prop.frame.rotation },
  };
  const mass: number = body.mass;
  const path: IAutoMovieIntegrateMotionTrajectory.ITrajectory = humanPropDynamicsSlide({
    start: drive.start,
    end: drive.end,
    ...(drive.breaks === undefined ? {} : { breaks: drive.breaks }),
    mass,
    friction: body.friction,
    kinetic: body.kineticFriction,
    force: (t: number): number => {
      const force: number = drive.force(t);
      if (force < 0)
        throw new Error(
          `${prop.subject}: a force-driven slide needs a nonnegative force with force and acceleration at ${t}s`,
        );
      return force;
    },
  });
  return {
    ...prop,
    motion: (t: number): IAutoMovieRigidTransform => ({
      position: AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineVector3.scale(direction, path.at(t).x[0]!),
      ),
      rotation: { ...frame.rotation },
    }),
  };
}
