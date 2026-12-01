import type { IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanPosturePreparationPrepared } from "./IHumanPosturePreparationPrepared";
import type { IHumanPosturePreparationSource } from "./IHumanPosturePreparationSource";
import type { IHumanPosturePreparationPlaced } from "./IHumanPosturePreparationPlaced";
import { humanPostureRawTranslated } from "./humanPostureRawTranslated";
import { humanPosturePreparationPlacedAt } from "./humanPosturePreparationPlacedAt";

/*
 * Construct the same rigid shape, declining a source that is not placeable or
 * has limb goals.
 */
export function humanPosturePreparationTryRigid(
  prepared: IHumanPosturePreparationPrepared,
  root: IAutoMovieVector3,
  yaw: number,
  pitch: number,
  roll: number,
): IHumanPosturePreparationPlaced | undefined {
  const source: IHumanPosturePreparationSource = prepared.source;
  if (!source.placeable || Object.keys(source.raw.limbs).length !== 0)
    return undefined;
  const raw: IAutoMovieMotionHumanPosture = humanPostureRawTranslated(source.raw, root);
  raw.yaw = yaw;
  raw.pitch = pitch;
  raw.roll = roll;
  return humanPosturePreparationPlacedAt(source, raw);
}
