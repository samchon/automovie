import type { IAutoMovieRecoveryPhotoSubject } from "@automovie/interface";

import type { IPhotoFamily } from "./IPhotoFamily";

/** The usable part of a subject and the measures that one oblique mark can mix. */
export interface IPhotoPreparedSubject {
  readonly families: readonly IPhotoFamily[];

  /** The subject with unit directions, without the parts that cannot be used. */
  readonly subject: IAutoMovieRecoveryPhotoSubject;
}
