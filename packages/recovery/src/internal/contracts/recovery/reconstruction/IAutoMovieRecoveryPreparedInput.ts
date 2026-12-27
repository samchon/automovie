import type { IAutoMovieRecoveryInput } from "./IAutoMovieRecoveryInput";
import type {
  IAutoMovieRecoveryRegistration,
} from "./IAutoMovieRecoveryRegistration";

/** Admitted observation input coupled to its declared registration. */
export interface IAutoMovieRecoveryPreparedInput {
  /**
   * Observation wrapper with the registered geometry in millimetres and the
   * policy fields; it borrows the supplied arrays that need no conversion, so
   * keep them stable during observation.
   */
  observation: IAutoMovieRecoveryInput;

  /**
   * Declared frame, evaluated pose, already applied transform and unit of the
   * source.
   */
  registration: IAutoMovieRecoveryRegistration;
}
