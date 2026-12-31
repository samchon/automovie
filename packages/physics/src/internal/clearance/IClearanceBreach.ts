import type { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";

/** Keep the exact ordering key off the published witness's enumerable fields. */
export interface IClearanceBreach extends AutoMoviePhysicsClearanceProof.IWorst {
  readonly projection?: AutoMovieGeometrySeparationOperations.ISeparationGap;
}
