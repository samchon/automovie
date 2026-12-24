import type {
  IAutoMovieHumanParameters,
  IAutoMovieRecoveryHumanPhotoMeasurement,
} from "@automovie/interface";

import type { IPhotoPartEstimate } from "./IPhotoPartEstimate";
import type { IPhotoPartFit } from "./IPhotoPartFit";
import type { IPhotoMarks } from "./photoMarks";

export interface IPhotoRecovery {
  parameters: IAutoMovieHumanParameters;
  measurement: IAutoMovieRecoveryHumanPhotoMeasurement;
  views: IPhotoMarks[];

  /** Changed head fields in portrait preference order, then fit order. */
  face: IPhotoPartEstimate[];

  /** Source photo index by estimated field when using additional neutral views. */
  faceSources?: Record<string, number>;

  /** Selected portrait findings and fields still omitted after all views. */
  faceFindings: Omit<IPhotoPartFit<"lips">, "estimates"> | null;
}
