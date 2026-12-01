import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanPosturePreparationPrepared } from "./IHumanPosturePreparationPrepared";
import type { IHumanPosturePreparationPlaced } from "./IHumanPosturePreparationPlaced";
import { humanPostureRawTranslated } from "./humanPostureRawTranslated";
import { humanPosturePreparationPlacedAt } from "./humanPosturePreparationPlacedAt";

/*
 * Translate the raw root and world demands by one world-metre displacement.
 * Attached goals and external colliders keep their own frames.
 */
export function humanPosturePreparationTranslated(
  prepared: IHumanPosturePreparationPrepared,
  root: IAutoMovieVector3,
): IHumanPosturePreparationPlaced {
  return humanPosturePreparationPlacedAt(prepared.source, humanPostureRawTranslated(prepared.source.raw, root));
}
