import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMoviePhysicalMaterial,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * One kinematic single-segment body following its frames.
 */
export function solid(
  id: string,
  frames: readonly IAutoMovieRigidTransform[],
  shapes: readonly IAutoMoviePhysicalShape[],
  material: IAutoMoviePhysicalMaterial,
): IAutoMoviePhysicalSimulationInput.IBody {
  const origin: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const profile: IAutoMoviePhysicalProfile = {
    id,
    mass: 1,
    centerOfMass: { x: 0, y: 0, z: 0 },
    segments: [
      {
        bone: "root",
        mass: 1,
        neutral: origin,
        centerOfMass: { x: 0, y: 0, z: 0 },
        inertia: { x: 1, y: 1, z: 1 },
        inertiaRotation: AutoMovieEngineQuaternion.identity(),
        shapes: shapes.map(
          (shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape => ({
            ...shape,
            material: material.id,
          }),
        ),
      },
    ],
    joints: [],
    materials: [{ ...material }],
    provenance:
      "A scene solid moved kinematically through a simulated window; its unit mass never enters the solve.",
  };
  return {
    id,
    profile,
    mode: { kind: "kinematic" },
    targets: frames.map(
      (
        pose: IAutoMovieRigidTransform,
      ): IAutoMoviePhysicalSimulationInput.ITarget => ({
        strength: 1,
        segments: { root: pose },
      }),
    ),
    rootStiffness: 0,
    rootDamping: 0,
    maximumRootForce: 0,
    complianceDuration: 0,
    complianceStrength: 1,
  };
}
