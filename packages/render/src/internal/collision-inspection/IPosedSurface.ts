import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { IDrawnEdges } from "./IDrawnEdges";
import type { ITriangleHierarchy } from "./ITriangleHierarchy";
import { POSED_COMPONENTS } from "./POSED_COMPONENTS";
import { POSED_EDGES } from "./POSED_EDGES";
import { POSED_TRIANGLES } from "./POSED_TRIANGLES";
import { POSED_WINDING } from "./POSED_WINDING";
import { prepareCollisionWindingRay } from "./prepareCollisionWindingRay";

export interface IPosedSurface extends AutoMovieRenderInspectionGeometry.ISurface {
  readonly [POSED_EDGES]?: () => IDrawnEdges;
  readonly [POSED_TRIANGLES]?: () => ITriangleHierarchy;
  readonly [POSED_WINDING]?: () => ReturnType<typeof prepareCollisionWindingRay>;
  readonly [POSED_COMPONENTS]?: () => Uint32Array;
}
