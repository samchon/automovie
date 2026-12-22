import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One sampled state along an integrated free-flight rotation trajectory. */
export interface IFreeFlightRotationRecord {
  readonly time: number;
  readonly q: IAutoMovieQuaternion;
  readonly spin: IAutoMovieVector3;
  readonly centre: IAutoMovieVector3;
  readonly velocity: IAutoMovieVector3;
}
