import type {
  AutoMovieGeometryMeshCrossingQuery,
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryMeshSeparationOperations,
} from "@automovie/geometry";

/** Internal query factories injectable by unit tests without module-level mocking overhead. */
export interface IGarmentGapFactories {
  readonly prepareCrossing: typeof AutoMovieGeometryMeshCrossingQuery.prepare;
  readonly prepareSurface: typeof AutoMovieGeometryMeshSeparationOperations.prepareMeshGapSurface;
  readonly createSignedMeshQuery: typeof AutoMovieGeometryMeshInspectionOperations.createSignedMeshQuery;
  readonly createMeshWindingQuery: typeof AutoMovieGeometryMeshInspectionOperations.createMeshWindingQuery;
  readonly locatePointGap?: typeof AutoMovieGeometryMeshSeparationOperations.locatePointMeshGap;
}
