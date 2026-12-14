import {
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanImpulse,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IImpulseSite } from "../IImpulseSite";
import type { IPerformer } from "./IPerformer";

/** Resolve the same site bone for row demand and for world-space placement. */
export function bindSite(
  force: IAutoMovieMotionHumanImpulse,
  { displayed }: IPerformer,
  place: number,
  step: number,
): IImpulseSite {
  const { at }: IAutoMovieMotionHumanImpulse = force;
  if (at.type === "region") {
    const region: IAutoMovieHumanoidSurfaces.IFrame =
      displayed.body.surfaces.regions[at.region];
    const resolve: ReturnType<
      typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
    > =
      AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
        region,
      );
    return {
      force,
      place,
      step,
      bone: region.bone,
      point: (frame: IAutoMovieResolvedBone): IAutoMovieVector3 =>
        resolve(frame).point,
    };
  }
  return {
    force,
    place,
    step,
    bone: at.bone,
    point: (frame: IAutoMovieResolvedBone): IAutoMovieVector3 =>
      AutoMovieCoreVector3.add(
        frame.worldPosition,
        AutoMovieCoreQuaternion.rotateVector(frame.worldRotation, at.point),
      ),
  };
}
