import {
  AutoMovieGeometryArticulationOperations,
  AutoMovieGeometryPhysicalInertiaOperations,
  type AutoMovieGeometryKinematicsTypes,
} from "@automovie/geometry";
import type {
  IAutoMovieBodyMomentum,
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPartRate } from "./IPartRate";
import type { IPosedBody } from "./IPosedBody";

const segmentIndices = AutoMovieGeometryArticulationOperations.segmentIndices;
const preparePhysicalInertiaSpin = AutoMovieGeometryPhysicalInertiaOperations.preparePhysicalInertiaSpin;

export function prepareResolveMomentumRates(
  model: IAutoMovieResolveCenterOfMass.IModel,
): (
  posed: IPosedBody,
  bones: IAutoMovieResolvedBones,
  rates: readonly (
    | AutoMovieGeometryKinematicsTypes.IAutoMovieGeometryKinematicsBoneRate
    | undefined
  )[],
) => IAutoMovieBodyMomentum {
  const indices: readonly number[] = segmentIndices(model);
  return (
    posed: IPosedBody,
    bones: IAutoMovieResolvedBones,
    rates: readonly (
      | AutoMovieGeometryKinematicsTypes.IAutoMovieGeometryKinematicsBoneRate
      | undefined
    )[],
  ): IAutoMovieBodyMomentum => {
    if (model.mass <= 0)
    throw new Error("Instantaneous momentum needs positive total mass");
    if (posed.parts.length !== model.segments.length)
    throw new Error(
      "Instantaneous momentum needs this model's ordered posed parts",
    );

    const partRates: IPartRate[] = [];
    let mass: number = 0;
    let linearX: number = 0;
    let linearY: number = 0;
    let linearZ: number = 0;
    for (let i: number = 0; i < model.segments.length; i++) {
      const segment: IAutoMovieResolveCenterOfMass.ISegment =
      model.segments[i]!;
      const part: IAutoMovieCombinePhysicalMassProperties.IPart =
      posed.parts[i]!;
      const index: number = indices[i]!;
      const bone: IAutoMovieResolvedBone | undefined = bones[index];
      const rate:
      | AutoMovieGeometryKinematicsTypes.IAutoMovieGeometryKinematicsBoneRate
      | undefined = rates[index];
      if (bone === undefined || rate === undefined)
      throw new Error(
        `Instantaneous momentum needs the posed bone and rate ${segment.bone}`,
      );
      if (part.mass < 0 || !Object.is(part.mass, segment.mass))
      throw new Error(
        `Instantaneous momentum needs this model's part mass for ${segment.bone}`,
      );

    // The posed COM already contains the actual rotated bone-local offset.
    // Its difference from the bone origin is in the rate's common frame.
      const x: number = part.centerOfMass.x - bone.worldPosition.x;
      const y: number = part.centerOfMass.y - bone.worldPosition.y;
      const z: number = part.centerOfMass.z - bone.worldPosition.z;
      const angular: IAutoMovieVector3 = {
        x: rate.angular.x,
        y: rate.angular.y,
        z: rate.angular.z,
      };
      const linear: IAutoMovieVector3 = {
        x: rate.linear.x + (angular.y * z - angular.z * y),
        y: rate.linear.y + (angular.z * x - angular.x * z),
        z: rate.linear.z + (angular.x * y - angular.y * x),
      };
      partRates.push({ velocity: linear, angular });
      mass += part.mass;
      linearX += part.mass * linear.x;
      linearY += part.mass * linear.y;
      linearZ += part.mass * linear.z;
    }
    if (!Object.is(mass, model.mass))
    throw new Error(
      "Instantaneous momentum needs the model's exact ordered mass sum",
    );

    const velocity: IAutoMovieVector3 = {
      x: linearX / model.mass,
      y: linearY / model.mass,
      z: linearZ / model.mass,
    };
    let angularX: number = 0;
    let angularY: number = 0;
    let angularZ: number = 0;
    for (let i: number = 0; i < posed.parts.length; i++) {
      const part: IAutoMovieCombinePhysicalMassProperties.IPart =
      posed.parts[i]!;
      const rate: IPartRate = partRates[i]!;
      const x: number = part.centerOfMass.x - posed.centre.x;
      const y: number = part.centerOfMass.y - posed.centre.y;
      const z: number = part.centerOfMass.z - posed.centre.z;
      const vx: number = rate.velocity.x - velocity.x;
      const vy: number = rate.velocity.y - velocity.y;
      const vz: number = rate.velocity.z - velocity.z;
      const spin: IAutoMovieVector3 =
      preparePhysicalInertiaSpin(part)(part.inertiaRotation, rate.angular);

    // Removing the COM velocity before each cross product keeps uniform
    // translation out of the orbital momentum about that same COM.
      angularX += (y * vz - z * vy) * part.mass + spin.x;
      angularY += (z * vx - x * vz) * part.mass + spin.y;
      angularZ += (x * vy - y * vx) * part.mass + spin.z;
    }
    const linear: IAutoMovieVector3 = { x: linearX, y: linearY, z: linearZ };
    const angular: IAutoMovieVector3 = {
      x: angularX,
      y: angularY,
      z: angularZ,
    };
    return {
      centre: { x: posed.centre.x, y: posed.centre.y, z: posed.centre.z },
      velocity,
      linear,
      angular,
    };
  };
}
