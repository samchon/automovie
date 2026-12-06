import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";
import { prepareCollisionWindingRay } from "./prepareCollisionWindingRay";
import { POSED_EDGES } from "./POSED_EDGES";
import type { IDrawnEdges } from "./IDrawnEdges";
import { POSED_TRIANGLES } from "./POSED_TRIANGLES";
import type { ITriangleHierarchy } from "./ITriangleHierarchy";
import { POSED_WINDING } from "./POSED_WINDING";

export interface IPosedSurface extends AutoMovieRenderInspectionGeometry.ISurface {
  readonly [POSED_EDGES]?: () => IDrawnEdges;
  readonly [POSED_TRIANGLES]?: () => ITriangleHierarchy;
  readonly [POSED_WINDING]?: () => ReturnType<typeof prepareCollisionWindingRay>;
}
