import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
    > =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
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
      AutoMovieEngineVector3.add(
        frame.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(frame.worldRotation, at.point),
      ),
  };
}
