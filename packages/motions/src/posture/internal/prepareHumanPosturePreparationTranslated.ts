import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanPosturePreparationPrepared } from "./IHumanPosturePreparationPrepared";
import type { IHumanPosturePreparationPlaced } from "./IHumanPosturePreparationPlaced";
import { prepareHumanPostureRawTranslated } from "./prepareHumanPostureRawTranslated";
import { prepareHumanPosturePreparationPlacedAt } from "./prepareHumanPosturePreparationPlacedAt";

/*
 * Translate the raw root and world demands by one world-metre displacement.
 * Attached goals and external colliders keep their own frames.
 */
export function prepareHumanPosturePreparationTranslated(
  prepared: IHumanPosturePreparationPrepared,
): (root: IAutoMovieVector3) => IHumanPosturePreparationPlaced {
  const placed = prepareHumanPosturePreparationPlacedAt(prepared.source);
  const translated = prepareHumanPostureRawTranslated(prepared.source.raw);
  return (root: IAutoMovieVector3): IHumanPosturePreparationPlaced =>
    placed(translated(root));
}
