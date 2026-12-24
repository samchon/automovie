import type {
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryCameraView,
  IAutoMovieRecoveryError,
} from "@automovie/interface";

/** The views of a scene that a camera can be estimated from. */
export interface IRecoveryCameraViewSelection {
  /** Name of the scene, or a stand-in for a blank one. */
  objectId: IAutoMovieRecoveryCameraPairInput["objectId"];

  /** Every given view with a name of its own and a stated pixel source. */
  named: IAutoMovieRecoveryCameraView[];

  /** Places of the usable views in the given list, increasing. */
  order: number[];

  /** Why a view that was left out cannot be used, by its place. */
  unusable: Map<number, string>;

  /** What was wrong in the scene and in its views. */
  findings: IAutoMovieRecoveryError.IAdmission[];
}
