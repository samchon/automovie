import type { CollisionFreeCandidateOutcome } from "../internal/continuous-contact/CollisionFreeCandidateOutcome";
import type { ICastShapesNonlinearProps } from "../internal/continuous-contact/ICastShapesNonlinearProps";
import type { ICastShapesNonlinearResult } from "../internal/continuous-contact/ICastShapesNonlinearResult";
import type { ICollisionFreeStepSizeResult } from "../internal/continuous-contact/ICollisionFreeStepSizeResult";
import type { IConservativeNonlinearCcdProps } from "../internal/continuous-contact/IConservativeNonlinearCcdProps";
import type { IConservativeNonlinearCcdResult } from "../internal/continuous-contact/IConservativeNonlinearCcdResult";
import type { INonlinearRigidMotion } from "../internal/continuous-contact/INonlinearRigidMotion";
import type { ITightInclusionTolerances } from "../internal/continuous-contact/ITightInclusionTolerances";
import type { NonlinearShapeCastMode } from "../internal/continuous-contact/NonlinearShapeCastMode";
import { castShapesNonlinear as internalCastShapesNonlinear } from "../internal/continuous-contact/castShapesNonlinear";
import { collisionFreeStepSize as internalCollisionFreeStepSize } from "../internal/continuous-contact/collisionFreeStepSize";
import { conservativeNonlinearCcd as internalConservativeNonlinearCcd } from "../internal/continuous-contact/conservativeNonlinearCcd";
import { tightInclusionTolerances as internalTightInclusionTolerances } from "../internal/continuous-contact/tightInclusionTolerances";

/**
 * Certified continuous collision detection (CCD), rotational nonlinear shape
 * casting, and collision-free step-size filtering operations.
 *
 * Implements conservative piecewise-linear nonlinear CCD and monotonic
 * `earliestToi` step-size filtering (`ipc-sim/ipc-toolkit@e1b30134a6`, MIT),
 * scale-normalized Tight-Inclusion tolerances
 * (`Continuous-Collision-Detection/Tight-Inclusion@6f84001a79`, MIT), and
 * rotational nonlinear shape casting (`dimforge/parry@b3c3584ce9`, Apache-2.0).
 */
export namespace AutoMoviePhysicsContinuousContact {
  export type ITolerances = ITightInclusionTolerances;
  export type INonlinearCcdProps = IConservativeNonlinearCcdProps;
  export type INonlinearCcdResult = IConservativeNonlinearCcdResult;
  export type ICandidateOutcome = CollisionFreeCandidateOutcome;
  export type IStepSizeResult = ICollisionFreeStepSizeResult;
  export type IRigidMotion = INonlinearRigidMotion;
  export type ShapeCastMode = NonlinearShapeCastMode;
  export type ICastShapesProps = ICastShapesNonlinearProps;
  export type ICastShapesResult = ICastShapesNonlinearResult;

  /** Conservative piecewise-linear nonlinear CCD over `[0, tmax]` with certified `undecided` witness. */
  export const conservativeNonlinearCcd = internalConservativeNonlinearCcd;

  /** Monotonically shrinking `earliestToi` collision-free step-size filter across candidate pairs. */
  export const collisionFreeStepSize = internalCollisionFreeStepSize;

  /** Scale-normalized vertex-face and edge-edge tolerances (`Tight-Inclusion@6f84001a79`). */
  export const tightInclusionTolerances = internalTightInclusionTolerances;

  /** Scale-normalized vertex-face interval tolerances (`Tight-Inclusion@6f84001a79`). */
  export const computeVertexFaceTolerances = internalTightInclusionTolerances.vertexFace;

  /** Scale-normalized edge-edge interval tolerances (`Tight-Inclusion@6f84001a79`). */
  export const computeEdgeEdgeTolerances = internalTightInclusionTolerances.edgeEdge;

  /** Rotational nonlinear shape casting with `directional` grazing-separation handling (`dimforge/parry@b3c3584ce9`). */
  export const castShapesNonlinear = internalCastShapesNonlinear;
}
