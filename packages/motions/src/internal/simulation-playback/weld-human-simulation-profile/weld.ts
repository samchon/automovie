import {
  AutoMovieCoreBoneIndex,
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IRider } from "./IRider";
import type { IWelded } from "./IWelded";
import { preparePlace } from "./preparePlace";

/**
 * A segment with the segments that ride it welded in. A welded segment's
 * collider takes the id of its bone, a dot and its own id.
 */
export function weld(
  s: IAutoMoviePhysicalSegment,
  riders: readonly IAutoMoviePhysicalSegment[],
): IWelded {
  const own: readonly number[] = s.shapes.map((): number => -1);
  if (riders.length === 0) return { segment: s, riders: own };
  const frame: IAutoMovieRigidTransform = s.neutral;
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    frame.rotation,
  );
  const placed: readonly IRider[] = riders.map(
    (segment: IAutoMoviePhysicalSegment): IRider => {
      // The rider's frame in its carrier's frame at the neutral pose.
      const at: IAutoMovieRigidTransform = {
        position: AutoMovieCoreQuaternion.rotateVector(
          inverse,
          AutoMovieCoreVector3.subtract(
            segment.neutral.position,
            frame.position,
          ),
        ),
        rotation: AutoMovieCoreQuaternion.multiply(
          inverse,
          segment.neutral.rotation,
        ),
      };
      return {
        segment,
        index: AutoMovieCoreBoneIndex[segment.bone as AutoMovieHumanoidBone],
        rotation: at.rotation,
        place: preparePlace(at),
      };
    },
  );
  const whole: IAutoMovieCombinePhysicalMassProperties.IPart =
    AutoMovieCorePhysics.combineMassProperties([
      {
        mass: s.mass,
        centerOfMass: s.centerOfMass,
        inertia: s.inertia,
        inertiaRotation: s.inertiaRotation,
      },
      ...placed.map(
        ({
          segment,
          rotation,
          place,
        }: IRider): IAutoMovieCombinePhysicalMassProperties.IPart => ({
          mass: segment.mass,
          centerOfMass: place(segment.centerOfMass),
          inertia: segment.inertia,
          inertiaRotation: AutoMovieCoreQuaternion.multiply(
            rotation,
            segment.inertiaRotation,
          ),
        }),
      ),
    ]);
  return {
    segment: {
      ...s,
      mass: whole.mass,
      centerOfMass: whole.centerOfMass,
      inertia: whole.inertia,
      inertiaRotation: whole.inertiaRotation,
      shapes: [
        ...s.shapes,
        ...placed.flatMap(
          ({ segment, rotation, place }: IRider): IAutoMoviePhysicalShape[] =>
            segment.shapes.map(
              (shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape => ({
                ...shape,
                id: `${segment.bone}.${shape.id}`,
                transform: {
                  position: place(shape.transform.position),
                  rotation: AutoMovieCoreQuaternion.multiply(
                    rotation,
                    shape.transform.rotation,
                  ),
                },
              }),
            ),
        ),
      ],
    },
    riders: [
      ...own,
      ...placed.flatMap(({ segment, index }: IRider): number[] =>
        segment.shapes.map((): number => index),
      ),
    ],
  };
}
