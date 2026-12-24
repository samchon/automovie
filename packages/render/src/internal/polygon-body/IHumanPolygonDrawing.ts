import type { Object3D } from "three";

import type { AutoMovieRenderHumanPolygon } from "../../scene/skeletal/AutoMovieRenderHumanPolygon";

/** A polygon drawing whose owner adds the layers that are only seen. */
export interface IHumanPolygonDrawing extends AutoMovieRenderHumanPolygon.IDrawing {
  readonly opaque: Map<Object3D, readonly never[]>;

  /** Depth of the chest at rest, metres. */
  readonly chestDepth: number;
}
