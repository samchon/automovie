import type { IPhotoControl } from "./IPhotoControl";

/** What a silhouette model reads and what it estimates. */
export interface IPhotoFitLayout {
  /** The estimated controls in output order. */
  readonly controls: readonly IPhotoControl[];

  /** Views in input order. Each contributes one width per level. */
  readonly views: readonly string[];

  /** Section heights as fractions of stature from the soles, in input order. */
  readonly levels: readonly number[];
}
