import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPrepareSupportHeldFramesHeldFrames } from "../locomotion/IPrepareSupportHeldFramesHeldFrames";
import type { IGoal } from "./IGoal";
import type { IMaterial } from "./IMaterial";
import type { IPoint } from "./IPoint";
import { prepareMix } from "./prepareMix";
import { prepareRetainedPoint } from "./prepareRetainedPoint";

/**
 * Rotate a held joint about its retained contact and carry its bend pole.
 */
export function prepareHeldGoal(
  frame: IPrepareSupportHeldFramesHeldFrames,
  material: IMaterial | undefined,
): IGoal {
  const { pivot, seed, reference }: IPrepareSupportHeldFramesHeldFrames = frame;
  const point: IPoint = prepareRetainedPoint(
    pivot?.at ?? frame.point,
    material,
  );
  const bend: IPoint = prepareRetainedPoint(frame.bend, material);
  const local: (u: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(
      material === undefined
        ? frame.rotation[0]
        : AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.inverse(material.endpoints[0].rotation),
            frame.rotation[0],
          ),
      material === undefined
        ? frame.rotation[1]
        : AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.inverse(material.endpoints[1].rotation),
            frame.rotation[1],
          ),
    );
  const rotationAt: (
    ratio: number,
    sites: readonly IAutoMovieRigidTransform[],
  ) => IAutoMovieQuaternion =
    material === undefined
      ? local
      : (ratio, sites) =>
          AutoMovieEngineQuaternion.multiply(
            sites[material.index]!.rotation,
            local(ratio),
          );
  const upper: ReturnType<typeof prepareMix> = prepareMix(
    reference[0].upper,
    reference[1].upper,
  );
  const lower: ReturnType<typeof prepareMix> = prepareMix(
    reference[0].lower,
    reference[1].lower,
  );
  return (ratio, sites) => {
    const rotation: IAutoMovieQuaternion = rotationAt(ratio, sites);
    const at: IAutoMovieVector3 = point(ratio, sites);
    return {
      point:
        pivot === undefined
          ? at
          : AutoMovieEngineVector3.subtract(
              at,
              AutoMovieEngineQuaternion.rotateVector(rotation, pivot.local),
            ),
      rotation,
      bend: bend(ratio, sites),
      reference: { upper: upper(ratio), lower: lower(ratio) },
      // One trajectory of swivel from the key before to the key after; the held
      // datum is the goal's contact, so wherever the turn gives way to the
      // range at that swivel the end joint is re-aimed and the plant stays
      // where it holds (`IAutoMovieHumanLimbGoal.contact`).
      ...(seed === undefined ? {} : { seed: seed(ratio) }),
      ...(pivot === undefined ? {} : { contact: pivot.local }),
      planted: true,
    };
  };
}
