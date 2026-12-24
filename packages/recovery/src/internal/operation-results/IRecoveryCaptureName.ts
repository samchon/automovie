import type { IAutoMovieRecoveryError } from "@automovie/interface";

/** The object and frame names that a result carries. */
export interface IRecoveryCaptureName {
  /** Given object name, or a stand-in for a blank one. */
  objectId: string;

  /** Given frame name, or a stand-in for a blank one. */
  frame: string;

  /** One finding for each blank name. */
  findings: IAutoMovieRecoveryError.IAdmission[];
}
