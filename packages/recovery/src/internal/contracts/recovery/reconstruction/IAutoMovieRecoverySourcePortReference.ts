import type {
  IAutoMovieRecoverySourcePortReferenceCurve,
} from "../curve/IAutoMovieRecoverySourcePortReferenceCurve";
import type {
  IAutoMovieRecoverySourcePortReferenceBoundary,
} from "../geometry/IAutoMovieRecoverySourcePortReferenceBoundary";
import type {
  IAutoMovieRecoverySourcePortReferenceContact,
} from "./IAutoMovieRecoverySourcePortReferenceContact";

/**
 * Typed source-free address of a saved observation or named boundary associated
 * with a port.
 */
export type IAutoMovieRecoverySourcePortReference =
  | IAutoMovieRecoverySourcePortReferenceCurve
  | IAutoMovieRecoverySourcePortReferenceContact
  | IAutoMovieRecoverySourcePortReferenceBoundary;
