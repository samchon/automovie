import type { IAutoMovieModel } from "@automovie/interface";

import { exportPolygonMesh } from "./exportPolygonMesh";
import type { readPolygonFigure } from "./readPolygonFigure";

/** Make a model of a polygon figure, with all of its rigid parts in one skin. */
export function polygonModel(
  id: string,
  { rig, parts }: readPolygonFigure.IFigure,
): IAutoMovieModel {
  return {
    id,
    name: null,
    origin: "generated",
    rig,
    body: null,
    asset: null,
    materials: [],
    parts: [
      {
        id: "body",
        name: null,
        attachedBone: null,
        material: null,
        transform: null,
        geometry: { type: "mesh", mesh: exportPolygonMesh(rig, parts) },
      },
    ],
  };
}
