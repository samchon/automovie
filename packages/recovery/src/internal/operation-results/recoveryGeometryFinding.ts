import type {
  IAutoMovieGeometryError,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../contracts";

/** Attach the original geometry finding to the recovery result. */
export function recoveryGeometryFinding(
  source: IAutoMovieGeometryError,
): IAutoMovieRecoveryError.IGeometry {
  return { ...source, domain: "recovery", kind: "geometry", source };
}
