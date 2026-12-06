import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";

/** The triangles and posed vertex values of a surface. */
export type ICollisionTriangleSurface = Pick<
  AutoMovieRenderInspectionGeometry.ISurface,
  "triangles" | "values"
>;
