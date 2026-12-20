import {
  AutoMovieGeometryArticulationOperations as Articulation,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { AutoMoviePhysicsMomentumOperations as Momentum } from "../../operations/AutoMoviePhysicsMomentumOperations";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPreparedMassModel } from "./IPreparedMassModel";

const copyQuaternion = AutoMovieGeometryQuaternion.copy;
const multiply = AutoMovieGeometryQuaternion.multiply;
const copyVector = AutoMovieGeometryVector3.copy;

export function prepareMassModel(
  source: IAutoMovieResolveCenterOfMass.IModel,
): IPreparedMassModel {
  const segments: IAutoMovieResolveCenterOfMass.ISegment[] =
    source.segments.map(
      (
        segment: IAutoMovieResolveCenterOfMass.ISegment,
      ): IAutoMovieResolveCenterOfMass.ISegment => {
        const copied: IAutoMovieResolveCenterOfMass.ISegment = {
          bone: segment.bone,
          mass: segment.mass,
          point: copyVector(segment.point),
          inertia: copyVector(segment.inertia),
          axes: copyQuaternion(segment.axes),
        };
        if (
          !Number.isFinite(copied.mass) ||
          !Object.values(copied.inertia).every(Number.isFinite) ||
          !Object.values(copied.point).every(Number.isFinite) ||
          !Object.values(copied.axes).every(Number.isFinite) ||
          copied.mass < 0 ||
          copied.inertia.x < 0 ||
          copied.inertia.y < 0 ||
          copied.inertia.z < 0 ||
          Math.hypot(
            copied.axes.x,
            copied.axes.y,
            copied.axes.z,
            copied.axes.w,
          ) <= 0
        )
          throw new Error(
            `The prepared mass model needs nonnegative mass and inertia and a nonzero frame for ${copied.bone}`,
          );
        return copied;
      },
    );
  const mass: number = segments.reduce(
    (sum: number, segment: IAutoMovieResolveCenterOfMass.ISegment): number =>
      sum + segment.mass,
    0,
  );
  if (!Number.isFinite(mass) || mass <= 0 || !Object.is(mass, source.mass))
    throw new Error(
      "The prepared mass model needs its positive segment mass sum",
    );
  const model: IAutoMovieResolveCenterOfMass.IModel = { mass, segments };
  const indices: readonly number[] = Articulation.segmentIndices(model);
  const mean: (
    read: (
      segment: IAutoMovieResolveCenterOfMass.ISegment,
      index: number,
    ) => IAutoMovieVector3,
  ) => IAutoMovieVector3 =
    Articulation.prepareResolveCenterOfMassMean(model);
  const places: readonly ((
    bone: IAutoMovieResolvedBone,
  ) => IAutoMovieVector3)[] = segments.map(
    (
      segment: IAutoMovieResolveCenterOfMass.ISegment,
    ): ((bone: IAutoMovieResolvedBone) => IAutoMovieVector3) =>
      Articulation.prepareResolveCenterOfMassPoint(segment),
  );
  const posed: readonly ((
    bones: IAutoMovieResolvedBones,
  ) => IAutoMovieResolvedBone)[] = segments.map(
    (
      segment: IAutoMovieResolveCenterOfMass.ISegment,
      at: number,
    ): ((bones: IAutoMovieResolvedBones) => IAutoMovieResolvedBone) =>
      Articulation.preparePosedSegmentBone(segment, indices[at]!),
  );
  const bones: AutoMovieHumanoidBone[] = [];
  segments.forEach(
    (
      segment: IAutoMovieResolveCenterOfMass.ISegment,
      at: number,
    ): void => {
      if (indices.indexOf(indices[at]!) === at) bones.push(segment.bone);
    },
  );
  return {
    type: "prepared-mass-model",
    model,
    bones,
    pose: (
      resolved: IAutoMovieResolvedBones,
    ): Momentum.IPosedBody => {
      const parts: IAutoMovieCombinePhysicalMassProperties.IPart[] = [];
      const centre: IAutoMovieVector3 = mean(
        (
          segment: IAutoMovieResolveCenterOfMass.ISegment,
          at: number,
        ): IAutoMovieVector3 => {
          const bone: IAutoMovieResolvedBone = posed[at]!(resolved);
          const point: IAutoMovieVector3 = places[at]!(bone);
          parts.push({
            mass: segment.mass,
            centerOfMass: copyVector(point),
            inertia: copyVector(segment.inertia),
            inertiaRotation: multiply(
              bone.worldRotation,
              segment.axes,
            ),
          });
          return point;
        },
      );
      return { parts, centre };
    },
    place: (resolved: IAutoMovieResolvedBones): IAutoMovieVector3 =>
      mean(
        (
          _segment: IAutoMovieResolveCenterOfMass.ISegment,
          at: number,
        ): IAutoMovieVector3 => places[at]!(posed[at]!(resolved)),
      ),
  };
}
