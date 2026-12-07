import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieMeshCriticalVertex,
  IAutoMovieMeshPlaneContour,
  IAutoMovieMeshPlaneCut,
  IAutoMoviePlaneFrame,
  IAutoMovieRecoveryIndexedMesh,
} from "@automovie/interface";

import {
  createRecoveryPlaneFrame,
} from "../internal/mesh-measurement/createRecoveryPlaneFrame";
import {
  findRecoveryCriticalVertices,
} from "../internal/mesh-measurement/findRecoveryCriticalVertices";
import {
  findRecoverySourceOrientation,
} from "../internal/mesh-measurement/findRecoverySourceOrientation";
import {
  projectRecoveryPlanePoint,
} from "../internal/mesh-measurement/projectRecoveryPlanePoint";
import {
  cutExact as cutExactImplementation,
} from "../internal/mesh-observations/cutExact";
import {
  prepareCutExact as prepareCutExactImplementation,
} from "../internal/mesh-observations/prepareCutExact";

/** Cutting planes, plane coordinates and mesh measurements for Recovery geometry. */
export namespace AutoMovieRecoveryGeometry {
  /**
   * Project a point onto a cutting plane's `u` and `v` directions from its
   * origin. Return physical coordinates in the point's units.
   */
  export function to2(
    plane: IAutoMoviePlaneFrame,
    point: AutoMovieVector3Tuple,
  ): AutoMovieVector2Tuple {
    return projectRecoveryPlanePoint(plane, point);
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
   * Prepares repeated triangle cuts over unchanged source arrays.
   *
   * Omitted candidates scan all faces. A supplied list must be strictly
   * increasing and include all covering faces, including exact endpoints.
   * Emitting faces and ordered edge ancestry are opt-in.
   */
  export function prepareCutExact(
    skin: IAutoMovieRecoveryIndexedMesh,
    heights: readonly number[],
    retainSourceFaces: boolean | undefined = undefined,
    retainOrderedSource: boolean | undefined = undefined,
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
    axis: AutoMovieVector3Tuple | undefined = undefined,
    scalarHeights?: readonly number[] | undefined,
    policy:
      | ("legacy-link-cycle-v1" | "boundary-regular-path-v1")
      | undefined = undefined,
  ): IAutoMovieMeshCriticalVertex[] {
    return findRecoveryCriticalVertices(skin, axis, scalarHeights, policy);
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
    return createRecoveryPlaneFrame(origin, normal, reference);
  }

  /**
   * Prepare a supporting-face orientation witness for classifying section
   * contours. Supply the registered material-side sign when known. Omit it to
   * infer orientation from the source's signed volume. Zero inferred volume
   * throws.
   */
  export function sourceOrientation(
    skin: IAutoMovieRecoveryIndexedMesh,
    orientation: ("signed-volume" | 1 | -1) | undefined = undefined,
  ): (
    plane: IAutoMoviePlaneFrame,
    polyline: IAutoMovieMeshPlaneContour,
  ) => number {
    return findRecoverySourceOrientation(skin, orientation);
  }
}
