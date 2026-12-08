import type {
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieSpatialQueryEntry,
} from "@automovie/interface";

/** The bounding hierarchy over a surface's triangles. */
export type IHierarchy = IAutoMovieMeshQueryHierarchy<IAutoMovieSpatialQueryEntry>;
