import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryInput,
  IAutoMovieRecoverySlabObservation,
  IAutoMovieRecoverySourceLineage,
} from "@automovie/interface";

/** The usable triangles of a source mesh and their numbers in the source. */
export interface IRecoveryTriangleSelection {
  /** Triangles whose corners all exist, in source order. */
  triangles: IAutoMovieRecoveryInput["triangles"];

  /** One finding for every triangle that was left out. */
  findings: IAutoMovieRecoveryError.IAdmission[];

  /** Number the faces of a record as in the source. */
  restoreLineage: (
    record: IAutoMovieRecoverySourceLineage,
  ) => IAutoMovieRecoverySourceLineage;

  /** Number the faces of a source record as in the selection, -1 for one that was left out. */
  locateLineage: (
    record: IAutoMovieRecoverySourceLineage,
  ) => IAutoMovieRecoverySourceLineage;

  /** Number the faces of a slab as in the source. */
  restoreSlab: (
    slab: IAutoMovieRecoverySlabObservation,
  ) => IAutoMovieRecoverySlabObservation;
}
