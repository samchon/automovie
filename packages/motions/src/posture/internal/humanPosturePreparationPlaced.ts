import type { IHumanPosturePreparationPrepared } from "./IHumanPosturePreparationPrepared";
import type { IAutoMovieResolveCenterOfMass, AutoMovieHumanoidBone, IAutoMovieVector3, IAutoMoviePoseResolution, IAutoMovieMotionHumanPosture } from "@automovie/interface";
import type { IHumanPosturePreparationPlaced } from "./IHumanPosturePreparationPlaced";
import { AutoMovieEngineKinematics } from "@automovie/engine";
import { humanPosturePreparationBones } from "./humanPosturePreparationBones";
import { humanPosturePreparationTranslated } from "./humanPosturePreparationTranslated";

/*
 * Place a prepared solve at a world-metre centre of mass.
 */
export function humanPosturePreparationPlaced(
  prepared: IHumanPosturePreparationPrepared,
  model: IAutoMovieResolveCenterOfMass.IModel,
  requested: ReadonlySet<AutoMovieHumanoidBone>,
  centre: IAutoMovieVector3,
  resolution?: IAutoMoviePoseResolution.ISource,
): IHumanPosturePreparationPlaced {
  const com: IAutoMovieVector3 = AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(
    model,
    humanPosturePreparationBones(prepared, requested, resolution),
  );
  const raw: IAutoMovieMotionHumanPosture = prepared.source.raw;
  return humanPosturePreparationTranslated(prepared, {
    x: centre.x - (com.x - raw.root.x),
    y: centre.y - (com.y - raw.root.y),
    z: centre.z - (com.z - raw.root.z),
  });
}
