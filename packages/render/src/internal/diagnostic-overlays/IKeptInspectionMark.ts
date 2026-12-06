import type { IAutoMovieMark } from "@automovie/interface";

/** A mark the overlay keeps, with its colour. */
export interface IKeptInspectionMark {
  mark: IAutoMovieMark;
  color: number;
}
