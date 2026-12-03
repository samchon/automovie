import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanPosturePreparationPrepared } from "./IHumanPosturePreparationPrepared";
import type { IHumanPosturePreparationSource } from "./IHumanPosturePreparationSource";
import type { IHumanPosturePreparationPlaced } from "./IHumanPosturePreparationPlaced";
import { prepareHumanPostureRawTranslated } from "./prepareHumanPostureRawTranslated";
import { prepareHumanPosturePreparationPlacedAt } from "./prepareHumanPosturePreparationPlacedAt";

/*
 * Construct the same rigid shape, declining a source that is not placeable or
 * has limb goals.
 */
export function prepareHumanPosturePreparationTryRigid(
  prepared: IHumanPosturePreparationPrepared,
): (
  root: IAutoMovieVector3,
  yaw: number,
  pitch: number,
  roll: number,
) => IHumanPosturePreparationPlaced | undefined {
  const source: IHumanPosturePreparationSource = prepared.source;
  if (!source.placeable || Object.keys(source.raw.limbs).length !== 0)
    return (): undefined => undefined;
  const translated = prepareHumanPostureRawTranslated(source.raw);
  const placed = prepareHumanPosturePreparationPlacedAt(source);
  return (
    root: IAutoMovieVector3,
    yaw: number,
    pitch: number,
    roll: number,
  ): IHumanPosturePreparationPlaced =>
    placed({ ...translated(root), yaw, pitch, roll });
}
