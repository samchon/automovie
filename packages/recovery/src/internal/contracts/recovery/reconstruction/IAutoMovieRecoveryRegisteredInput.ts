import type { IAutoMovieRecoveryInput } from "./IAutoMovieRecoveryInput";
import type {
  IAutoMovieRecoveryRegistration,
} from "./IAutoMovieRecoveryRegistration";

/** Evaluated triangles in an already applied registration. */
export interface IAutoMovieRecoveryRegisteredInput {
  /**
   * Caller-supplied frame, evaluated pose and transform already applied to the
   * positions.
   */
  registration: IAutoMovieRecoveryRegistration;

  /**
   * Caller-owned evaluated positions in the unit of the registration. Admission
   * converts them to millimetres and leaves them unchanged.
   */
  vertices: IAutoMovieRecoveryInput["verticesMm"];

  /** Caller-owned oriented triples of indices into vertices. */
  triangles: IAutoMovieRecoveryInput["triangles"];

  /** Explicit section extraction and fitting limits. */
  policy: Omit<IAutoMovieRecoveryInput, "verticesMm" | "triangles">;
}
