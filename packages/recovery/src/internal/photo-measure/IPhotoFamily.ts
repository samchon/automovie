import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryPhotoSubject } from "../contracts";

/** Measures that oblique photos mix: those of one landmark pair or one section. */
export interface IPhotoFamily {
  readonly name: string;

  /** Exponent of `length^n = sum |c_k a_k|^n`. Distances have 1 and keep their signs. */
  readonly power: number;

  /** Orthonormal directions, those of the measures first. */
  readonly axes: readonly AutoMovieVector3Tuple[];

  /** Measure of each axis, where the subject declares one. */
  readonly fields: readonly (string | undefined)[];

  readonly ends: { readonly from: string; readonly to: string } | null;
  readonly section: IAutoMovieRecoveryPhotoSubject.ISection | null;
}
