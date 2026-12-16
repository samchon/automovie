import type { IAutoMovieHumanParameters, IAutoMovieRecoveryHumanPhotoMeasurement } from "@automovie/interface";
import type { IPhotoFaceEstimate } from "./fit";
import type { IPhotoMarks } from "./photoMarks";

export interface IPhotoRecovery {
  parameters: IAutoMovieHumanParameters;
  measurement: IAutoMovieRecoveryHumanPhotoMeasurement;
  views: IPhotoMarks[];
  face: IPhotoFaceEstimate[];
}
