import type { IHumanPosturePreparationPrepared } from "../../posture/internal/IHumanPosturePreparationPrepared";

/*
 * Fit the authored goals at a normalized phase, with an optional same-read FK
 * source.
 */
export interface IPrepareHumanFreeCurveReader {
  (
    ratio: number,
  ): IHumanPosturePreparationPrepared;
}
