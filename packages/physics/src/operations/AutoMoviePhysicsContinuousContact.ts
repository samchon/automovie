import type { CollisionFreeCandidateOutcome } from "../internal/continuous-contact/CollisionFreeCandidateOutcome";
import type { ICollisionFreeStepSizeResult } from "../internal/continuous-contact/ICollisionFreeStepSizeResult";
import type { ITightInclusionTolerances } from "../internal/continuous-contact/ITightInclusionTolerances";
import { collisionFreeStepSize as internalCollisionFreeStepSize } from "../internal/continuous-contact/collisionFreeStepSize";
import { isCornerApartFromFace as internalIsCornerApartFromFace } from "../internal/continuous-contact/isCornerApartFromFace";
import { isEdgeApartFromEdge as internalIsEdgeApartFromEdge } from "../internal/continuous-contact/isEdgeApartFromEdge";
import { tightInclusionTolerances as internalTightInclusionTolerances } from "../internal/continuous-contact/tightInclusionTolerances";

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

  /** The part of a step that is free of touches, with each candidate asked only up to the earliest one so far. */
  export const collisionFreeStepSize = internalCollisionFreeStepSize;

  /** Whether a corner is proven to keep a distance from a triangle while all corners go straight. */
  export const isCornerApartFromFace = internalIsCornerApartFromFace;

  /** Whether two edges are proven to keep a distance while all ends go straight. */
  export const isEdgeApartFromEdge = internalIsEdgeApartFromEdge;

  /** Tolerances for a corner against a triangle and for an edge against an edge, by the size of the motion. */
  export const tightInclusionTolerances = internalTightInclusionTolerances;

  /** Tolerances for a corner against a triangle. */
  export const computeVertexFaceTolerances = internalTightInclusionTolerances.vertexFace;

  /** Tolerances for an edge against an edge. */
  export const computeEdgeEdgeTolerances = internalTightInclusionTolerances.edgeEdge;
}
