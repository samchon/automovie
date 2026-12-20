import {
  AutoMovieGeometryPlanarArea,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieMeshPlaneContour,
  IAutoMovieMeshPlaneIntersection,
  IAutoMoviePlaneFrame,
  IAutoMovieRecoveryIndexedMesh,
} from "@automovie/interface";

import { projectRecoveryPlanePoint } from "./projectRecoveryPlanePoint";

/**
 * Prepare a supporting-face orientation witness for classifying section
 * contours.
 */
export function findRecoverySourceOrientation(
  skin: IAutoMovieRecoveryIndexedMesh,
  orientation: ("signed-volume" | 1 | -1) | undefined = "signed-volume",
): (
  plane: IAutoMoviePlaneFrame,
  polyline: IAutoMovieMeshPlaneContour,
) => number {
  const edges: Map<string, number[]> = new Map();
  function key(a: number, b: number): string {
    return a < b ? `${a},${b}` : `${b},${a}`;
  }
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
      const id: string = key(skin.canon[t[k]], skin.canon[t[(k + 1) % 3]]);
      if (!edges.has(id)) edges.set(id, []);
      edges.get(id)!.push(i);
      if (orientation !== "signed-volume") {
        const at: string = key(skin.canon[t[k]], skin.canon[t[k]]);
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
    for (let i: number = 0; i < polyline.pts.length; i++) {
      const a: IAutoMovieMeshPlaneIntersection = polyline.pts[i],
        b: IAutoMovieMeshPlaneIntersection =
          polyline.pts[(i + 1) % polyline.pts.length];
      const other: number[] = edges.get(key(b.a, b.b)) ?? [];
      const triangle: number | undefined = (
        edges.get(key(a.a, a.b)) ?? []
      ).find((t: number): boolean => other.includes(t));
      if (
        triangle === undefined ||
        AutoMovieGeometrySolidVector.distance(a.p, b.p) < 1e-12
      )
        continue;
      const t: [number, number, number] = skin.triangles[triangle];
      const normal: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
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
        outward,
      );
      const sense: number = Math.sign(
        AutoMovieGeometrySolidVector.dot(
          AutoMovieGeometrySolidVector.sub(b.p, a.p),
          AutoMovieGeometrySolidVector.cross(plane.n, normal),
        ),
      );
      if (sense)
        return (
          sense *
          Math.sign(
            AutoMovieGeometryPlanarArea.measureTuples(
              polyline.pts.map(
                (p: IAutoMovieMeshPlaneIntersection): AutoMovieVector2Tuple =>
                  projectRecoveryPlanePoint(plane, p.p),
              ),
            ),
          )
        );
    }
    throw new Error(
      "Closed source contour lacks a supporting-face orientation witness",
    );
  };
}
