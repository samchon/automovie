import { SESSION_OVERLAY } from "./SESSION_OVERLAY.ts";

/** The same session inputs, with the providers now used by the compiler's model rig reader. */
export const SESSION_RIG_OVERLAY: readonly string[] = [
  ...SESSION_OVERLAY,
  "packages/geometry/src/operations/AutoMovieGeometryRigReadingOperations.ts",
  "packages/geometry/src/internal/rig-reading/IOpenRig.ts",
  "packages/geometry/src/internal/rig-reading/IModelTree.ts",
  "packages/geometry/src/internal/rig-reading/modelTree.ts",
  "packages/geometry/src/internal/rig-reading/chartSymmetries.ts",
  "packages/geometry/src/internal/rig-reading/resolveJointMotion.ts",
  "packages/geometry/src/internal/rig-reading/middleProjection.ts",
  "packages/physics/src/services/index.ts",
  "packages/physics/src/services/AutoMoviePhysicsSheetMechanics.ts",
  "packages/physics/src/services/AutoMoviePhysicsCordMechanics.ts",
  "packages/physics/src/services/AutoMoviePhysicsLinkInertia.ts",
  "packages/physics/src/internal/cord-mechanics/fitCordLength.ts",
  "packages/physics/src/internal/cord-mechanics/divideCord.ts",
  "packages/physics/src/internal/link-inertia/contentsAtRest.ts",
  "packages/interface/src/staging/resolved/IAutoMovieResolvedStatement.ts",
  "packages/interface/src/compiler/IAutoMovieCompilerMotionPhysics.ts",
];
