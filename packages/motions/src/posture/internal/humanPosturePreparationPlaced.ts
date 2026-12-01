import type { IHumanPosturePreparationPrepared } from "./IHumanPosturePreparationPrepared";
import type {
  IAutoMovieResolveCenterOfMass,
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import type { IHumanPosturePreparationPlaced } from "./IHumanPosturePreparationPlaced";
import { AutoMovieEngineKinematics } from "@automovie/engine";
import { prepareHumanPosturePreparationBones } from "./humanPosturePreparationBones";
import { prepareHumanPosturePreparationTranslated } from "./humanPosturePreparationTranslated";

/*
 * Place a prepared solve at a world-metre centre of mass.
 */
export function prepareHumanPosturePreparationPlaced(
  prepared: IHumanPosturePreparationPrepared,
  model: IAutoMovieResolveCenterOfMass.IModel,
  requested: readonly AutoMovieHumanoidBone[],
): (centre: IAutoMovieVector3) => IHumanPosturePreparationPlaced {
  const com: IAutoMovieVector3 = AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(
    model,
    prepareHumanPosturePreparationBones(
      prepared.source.body,
      requested,
    )(prepared),
  );
  const raw: IAutoMovieMotionHumanPosture = prepared.source.raw;
  const apart: IAutoMovieVector3 = {
    x: com.x - raw.root.x,
    y: com.y - raw.root.y,
    z: com.z - raw.root.z,
  };
  const translated = prepareHumanPosturePreparationTranslated(prepared);
  return (centre: IAutoMovieVector3): IHumanPosturePreparationPlaced =>
    translated({
      x: centre.x - apart.x,
      y: centre.y - apart.y,
      z: centre.z - apart.z,
    });
}
