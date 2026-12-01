import type { IAutoMoviePoseResolution } from "@automovie/interface";
import type { HumanPosturePreparation } from "./HumanPosturePreparation";

/*
 * Fit the authored goals at a normalized phase, with an optional same-read FK
 * source.
 */
export interface IPrepareHumanFreeCurveReader {
  (
    share: number,
    resolution?: IAutoMoviePoseResolution.ISource,
  ): HumanPosturePreparation.IPrepared;
}
