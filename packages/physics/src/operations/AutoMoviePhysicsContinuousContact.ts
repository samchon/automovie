import type { IAutoMovieVector3 } from "@automovie/interface";

import type { CollisionFreeCandidateOutcome } from "../internal/continuous-contact/CollisionFreeCandidateOutcome";
import type { ICollisionFreeStepSizeResult } from "../internal/continuous-contact/ICollisionFreeStepSizeResult";
import type { ITightInclusionTolerances } from "../internal/continuous-contact/ITightInclusionTolerances";
import * as collisionFreeStepSizeModule from "../internal/continuous-contact/collisionFreeStepSize";
import * as isCornerApartFromFaceModule from "../internal/continuous-contact/isCornerApartFromFace";
import * as isEdgeApartFromEdgeModule from "../internal/continuous-contact/isEdgeApartFromEdge";
import * as tightInclusionTolerancesModule from "../internal/continuous-contact/tightInclusionTolerances";

/**
 * The step that a solver may take before any candidate pair meets, the proof that
 * corners, faces and edges on straight ways stay apart, and the tolerances of such
 * a query.
 *
 * When two moving solids first meet is told by
 * {@link AutoMoviePhysicsClearanceProof.prove}.
 */
export namespace AutoMoviePhysicsContinuousContact {
  export type ITolerances = ITightInclusionTolerances;
  export type ICandidateOutcome = CollisionFreeCandidateOutcome;
  export type IStepSizeResult = ICollisionFreeStepSizeResult;

  /** The certified step limit. An undecided candidate precludes positive advance. */
  export function collisionFreeStepSize(
    count: number,
    evaluate: (index: number, tmax: number) => ICandidateOutcome,
    initialMax: number = 1,
  ): IStepSizeResult {
    return collisionFreeStepSizeModule.collisionFreeStepSize(count, evaluate, initialMax);
  }

  /** Whether a point stays strictly beyond the separation from a moving triangle. */
  export function isCornerApartFromFace(
    begin: Parameters<typeof isCornerApartFromFaceModule.isCornerApartFromFace>[0],
    end: Parameters<typeof isCornerApartFromFaceModule.isCornerApartFromFace>[1],
    separation: number,
    tolerance?: number,
    boxes?: number,
  ): boolean {
    return isCornerApartFromFaceModule.isCornerApartFromFace(begin, end, separation, tolerance, boxes);
  }

  /** Whether two moving segments stay strictly beyond the separation. */
  export function isEdgeApartFromEdge(
    begin: Parameters<typeof isEdgeApartFromEdgeModule.isEdgeApartFromEdge>[0],
    end: Parameters<typeof isEdgeApartFromEdgeModule.isEdgeApartFromEdge>[1],
    separation: number,
    tolerance?: number,
    boxes?: number,
  ): boolean {
    return isEdgeApartFromEdgeModule.isEdgeApartFromEdge(begin, end, separation, tolerance, boxes);
  }

  /** Parameter widths for a point and the same three face vertices at each endpoint. */
  export function computeVertexFaceTolerances(
    v0: IAutoMovieVector3,
    f00: IAutoMovieVector3,
    f10: IAutoMovieVector3,
    f20: IAutoMovieVector3,
    v1: IAutoMovieVector3,
    f01: IAutoMovieVector3,
    f11: IAutoMovieVector3,
    f21: IAutoMovieVector3,
    distanceTolerance: number,
    maxTimeTolerance?: number,
    maxCoordTolerance?: number,
  ): ITolerances {
    return tightInclusionTolerancesModule.tightInclusionTolerances.vertexFace(
      v0, f00, f10, f20, v1, f01, f11, f21,
      distanceTolerance, maxTimeTolerance, maxCoordTolerance,
    );
  }

  /** Parameter widths for both endpoints of two edges at each time. */
  export function computeEdgeEdgeTolerances(
    ea00: IAutoMovieVector3,
    ea10: IAutoMovieVector3,
    eb00: IAutoMovieVector3,
    eb10: IAutoMovieVector3,
    ea01: IAutoMovieVector3,
    ea11: IAutoMovieVector3,
    eb01: IAutoMovieVector3,
    eb11: IAutoMovieVector3,
    distanceTolerance: number,
    maxTimeTolerance?: number,
    maxCoordTolerance?: number,
  ): ITolerances {
    return tightInclusionTolerancesModule.tightInclusionTolerances.edgeEdge(
      ea00, ea10, eb00, eb10, ea01, ea11, eb01, eb11,
      distanceTolerance, maxTimeTolerance, maxCoordTolerance,
    );
  }

  /** The same parameter calculations grouped by feature pair. */
  export const tightInclusionTolerances = {
    vertexFace: computeVertexFaceTolerances,
    edgeEdge: computeEdgeEdgeTolerances,
  } as const;
}
