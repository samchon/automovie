import type { AutoMovieHumanModel } from "@automovie/human";
import type { Object3D } from "three";

import type { AutoMovieRenderHumanPolygon } from "../../scene/skeletal/AutoMovieRenderHumanPolygon";
import type { IHumanPolygonPressed } from "./IHumanPolygonPressed";

/** A polygon drawing whose owner adds the layers that are only seen. */
export interface IHumanPolygonDrawing extends AutoMovieRenderHumanPolygon.IDrawing {
  readonly opaque: Map<Object3D, readonly never[]>;

  /** The part that a pose compresses, or null for a figure without it. */
  readonly pressed: IHumanPolygonPressed | null;

  /** The bones that the figure states for its face. */
  readonly roles: AutoMovieHumanModel.IRings["parts"];
}
