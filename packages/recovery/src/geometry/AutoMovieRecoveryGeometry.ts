import {
  type AutoMovieVector2Tuple,
  type AutoMovieVector3Tuple,
  type IAutoMovieMeshCriticalVertex,
  type IAutoMovieMeshPlaneContour,
  type IAutoMovieMeshPlaneCut,
  type IAutoMoviePlaneFrame,
  type IAutoMovieRecoveryIndexedMesh,
} from "@automovie/interface";

import { cross as crossOperation } from "../internal/mesh-observations/cross";
import { cutExact as cutExactImplementation } from "../internal/mesh-observations/cutExact";
import { dist as distOperation } from "../internal/mesh-observations/dist";
import { dot as dotOperation } from "../internal/mesh-observations/dot";
import { len as lenOperation } from "../internal/mesh-observations/len";
import { mul as mulOperation } from "../internal/mesh-observations/mul";
import { norm as normOperation } from "../internal/mesh-observations/norm";
import { prepareCutExact as prepareCutExactImplementation } from "../internal/mesh-observations/prepareCutExact";
import { signedArea as signedAreaOperation } from "../internal/mesh-observations/signedArea";
import { sub as subOperation } from "../internal/mesh-observations/sub";
import { to2 as to2Operation } from "../internal/mesh-observations/to2";
import { critical as criticalImplementation } from "./internal/critical";
import { planeFrame as planeFrameImplementation } from "./internal/planeFrame";
import { sourceOrientation as sourceOrientationImplementation } from "./internal/sourceOrientation";

/** Pure vector and planar-coordinate operations for Recovery geometry. */
export namespace AutoMovieRecoveryGeometry {
  /**
   * Return the right-handed cross product of two vectors in the same Cartesian
   * frame. Reversing the argument order reverses the direction.
   */
  export function cross(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return crossOperation(a, b);
  }

  /**
   * Measure Euclidean distance between two points in the same frame. The result
   * uses their coordinate units.
   */
  export function dist(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): number {
    return distOperation(a, b);
  }

  /** Return the Euclidean inner product of two vectors in the same frame. */
  export function dot(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): number {
    return dotOperation(a, b);
  }

  /** Measure the Euclidean magnitude in the vector's coordinate units. */
  export function len(a: AutoMovieVector3Tuple): number {
    return lenOperation(a);
  }

  /**
   * Scale a Cartesian vector by the supplied multiplier. Return a new tuple in
   * its original frame.
   */
  export function mul(
    a: AutoMovieVector3Tuple,
    scale: number,
  ): AutoMovieVector3Tuple {
    return mulOperation(a, scale);
  }

  /**
   * Normalize a nonzero Cartesian vector to a unit direction. A zero vector
   * returns zero.
   */
  export function norm(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return normOperation(a);
  }

  /**
   * Measure a polygon's signed area in its planar coordinate units squared.
   * Counterclockwise order is positive. A contour with fewer than three
   * vertices has zero area.
   */
  export function signedArea(points: AutoMovieVector2Tuple[]): number {
    return signedAreaOperation(points);
  }

  /**
   * Subtract the second Cartesian tuple from the first. Both use the same frame
   * and units.
   */
  export function sub(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return subOperation(a, b);
  }

  /**
   * Project a point onto a cutting plane's `u` and `v` directions from its
   * origin. Return physical coordinates in the point's units.
   */
  export function to2(
    plane: IAutoMoviePlaneFrame,
    point: AutoMovieVector3Tuple,
  ): AutoMovieVector2Tuple {
    return to2Operation(plane, point);
  }

  /**
   * Intersect indexed triangles with a physical plane using binary64 cut
   * predicates. An optional supplied scalar chart determines signs and edge
   * fractions from height minus level. Keep isolated tangent contacts as
   * one-point open contours and split at graph junctions. An optional filter
   * receives original face IDs.
   */
  export function cutExact(
    skin: IAutoMovieRecoveryIndexedMesh,
    plane: IAutoMoviePlaneFrame,
    select?: ((triangle: number) => boolean) | undefined,
    chart?: IAutoMovieMeshPlaneCut.IScalarChart,
  ): IAutoMovieMeshPlaneContour[] {
    return cutExactImplementation(skin, plane, select, chart);
  }

  /**
   * Prepare reusable triangle cut queries. Keep source positions, incidence and
   * scalar heights unchanged while querying. Omit candidates to scan every
   * face. An explicit strictly increasing candidate list must include all faces
   * covering the level, including exact endpoints. Both provenance switches
   * default false. Enable them to retain exact emitting faces or ordered edge
   * ancestry.
   */
  export function prepareCutExact(
    skin: IAutoMovieRecoveryIndexedMesh,
    heights: readonly number[],
    retainSourceFaces: boolean | undefined = false,
    retainOrderedSource: boolean | undefined = false,
  ): (
    plane: IAutoMoviePlaneFrame,
    level: number,
    candidates?: readonly number[],
    select?: (triangle: number) => boolean,
  ) => IAutoMovieMeshPlaneContour[] {
    return prepareCutExactImplementation(
      skin,
      heights,
      retainSourceFaces,
      retainOrderedSource,
    );
  }
  /**
   * Classify critical vertices of a piecewise-linear height function. The
   * default `legacy-link-cycle-v1` qualifies a single cycle. Select
   * `boundary-regular-path-v1` to also recognize a qualifying regular boundary
   * fan. Equal heights are ordered by original vertex identity and physical
   * levels stay unchanged.
   */
  export function critical(
    skin: IAutoMovieRecoveryIndexedMesh,
    axis?: AutoMovieVector3Tuple | undefined,
    scalarHeights?: readonly number[] | undefined,
    policy?: ("legacy-link-cycle-v1" | "boundary-regular-path-v1") | undefined,
  ): IAutoMovieMeshCriticalVertex[] {
    return criticalImplementation(skin, axis, scalarHeights, policy);
  }

  /**
   * Build a right-handed orthonormal cutting frame from finite Cartesian
   * tuples. The supplied origin is retained by reference. The normal sets `n`,
   * and `v` follows the projected reference. A zero normal or projected
   * reference length below 1e-6 throws.
   */
  export function planeFrame(
    origin: AutoMovieVector3Tuple,
    normal: AutoMovieVector3Tuple,
    reference: AutoMovieVector3Tuple,
  ): IAutoMoviePlaneFrame {
    return planeFrameImplementation(origin, normal, reference);
  }

  /**
   * Prepare a supporting-face orientation witness for classifying section
   * contours. Supply the registered material-side sign when known. Omit it to
   * infer orientation from the source's signed volume. Zero inferred volume
   * throws.
   */
  export function sourceOrientation(
    skin: IAutoMovieRecoveryIndexedMesh,
    orientation?: ("signed-volume" | 1 | -1) | undefined,
  ): (
    plane: IAutoMoviePlaneFrame,
    polyline: IAutoMovieMeshPlaneContour,
  ) => number {
    return sourceOrientationImplementation(skin, orientation);
  }
}
