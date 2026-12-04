import type { IBackToBackLoadSegment } from "./IBackToBackLoadSegment";

/** The `massModel` of `IBody`. */
export interface IBackToBackLoadMassModel {
  mass: number;
  segments: readonly IBackToBackLoadSegment[];
}
