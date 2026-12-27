import {
  AutoMovieGeometryPlanarArea,
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMoviePlaneFrame,
} from "@automovie/interface";
import type {
  IAutoMovieMeshPlaneContour,
  IAutoMovieMeshPlaneIntersection,
  IAutoMovieRecoveryIndexedMesh,
} from "../contracts";

import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import { projectRecoveryPlanePoint } from "./projectRecoveryPlanePoint";

/**
 * Prepare a supporting-face orientation witness for classifying section
 * contours.
 *
 * Among the segments that lie on a source face, the one that runs farthest
 * across its face's normal decides, so no length limit is needed.
 */
export function findRecoverySourceOrientation(
  skin: IAutoMovieRecoveryIndexedMesh,
  orientation: ("signed-volume" | 1 | -1) | undefined = "signed-volume",
): (
  plane: IAutoMoviePlaneFrame,
  polyline: IAutoMovieMeshPlaneContour,
) => number {
  const edges: Map<number, number[]> = new Map();
  let volume: number = 0;
  skin.triangles.forEach((t: [number, number, number], i: number): void => {
    volume += AutoMovieGeometrySolidVector.dot(
      skin.vertices[t[0]],
      AutoMovieGeometrySolidVector.cross(
        AutoMovieGeometrySolidVector.sub(skin.vertices[t[1]], skin.vertices[t[0]]),
        AutoMovieGeometrySolidVector.sub(skin.vertices[t[2]], skin.vertices[t[0]]),
      ),
    );
    for (let k: number = 0; k < 3; k++) {
      const id: number = keyRecoveryMeshEdge(skin.canon[t[k]], skin.canon[t[(k + 1) % 3]]);
      if (!edges.has(id)) edges.set(id, []);
      edges.get(id)!.push(i);
      if (orientation !== "signed-volume") {
        const at: number = keyRecoveryMeshEdge(skin.canon[t[k]], skin.canon[t[k]]);
        if (!edges.has(at)) edges.set(at, []);
        edges.get(at)!.push(i);
      }
    }
  });
  const outward: number =
    orientation === "signed-volume" ? Math.sign(volume) : orientation;
  if (!outward) throw new Error("Source orientation has zero signed volume");
  return (
    plane: IAutoMoviePlaneFrame,
    polyline: IAutoMovieMeshPlaneContour,
  ): number => {
    if (!polyline.closed)
      throw new Error("An open arc does not define a material winding");
    let witness: number = 0;
    for (let i: number = 0; i < polyline.pts.length; i++) {
      const a: IAutoMovieMeshPlaneIntersection = polyline.pts[i],
        b: IAutoMovieMeshPlaneIntersection =
          polyline.pts[(i + 1) % polyline.pts.length];
      const other: number[] = edges.get(keyRecoveryMeshEdge(b.a, b.b)) ?? [];
      const triangle: number | undefined = (
        edges.get(keyRecoveryMeshEdge(a.a, a.b)) ?? []
      ).find((t: number): boolean => other.includes(t));
      if (triangle === undefined) continue;
      const t: [number, number, number] = skin.triangles[triangle];
      const normal: AutoMovieVector3Tuple = AutoMovieGeometryVector3.normalizeTuple(
        AutoMovieGeometrySolidVector.cross(
          AutoMovieGeometrySolidVector.sub(
            skin.vertices[t[1]],
            skin.vertices[t[0]],
          ),
          AutoMovieGeometrySolidVector.sub(
            skin.vertices[t[2]],
            skin.vertices[t[0]],
          ),
        ),
      );
      const run: number = AutoMovieGeometrySolidVector.dot(
        AutoMovieGeometrySolidVector.sub(b.p, a.p),
        AutoMovieGeometrySolidVector.cross(plane.n, normal),
      );
      if (Math.abs(run) > Math.abs(witness)) witness = run;
    }
    if (witness === 0)
      throw new Error(
        "Closed source contour lacks a supporting-face orientation witness",
      );
    return (
      outward *
      Math.sign(witness) *
      Math.sign(
        AutoMovieGeometryPlanarArea.measureTuples(
          polyline.pts.map(
            (p: IAutoMovieMeshPlaneIntersection): AutoMovieVector2Tuple =>
              projectRecoveryPlanePoint(plane, p.p),
          ),
        ),
      )
    );
  };
}
