import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { PhysicalTolerance } from "../../internal/PhysicalTolerance";

/**
 * Analytic tensor expectations independent of the diagonalizer.
 *
 * Scenarios:
 *
 * 1. Two equal displaced spheres conserve mass and centre.
 * 2. Their transverse principal moments include the parallel-axis term.
 * 3. Single-axis and compound-axis anisotropic tensors retain all independently
 *    known entries at scales 1e-20, 1 and 1e20.
 * 4. A finite huge weighted centre does not overflow its mass-times-position
 *    numerator.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers displaced spheres, rotated anisotropic parts at three magnitudes, and a weighted center whose unnormalized products would overflow.
 * @evidence contracts/development/testing.md#behavioral-verification Combines typed mass records and reconstructs each observed tensor entry from the returned diagonal moments and axes.
 * @evidence contracts/development/testing.md#independent-expectations The parallel-axis result has moments (0.4, 4.4, 4.4). Independently specified rotation tensors and scaled center ratios catch lost small terms and overflow.
 */
export function test_engine_physics_combine_physical_mass_properties(): void {
  const pair: IAutoMovieCombinePhysicalMassProperties.IPart = AutoMovieEnginePhysics.combineMassProperties(
    [-1, 1].map(
      (x: number): IAutoMovieCombinePhysicalMassProperties.IPart => ({
        mass: 2,
        centerOfMass: { x, y: 0, z: 0 },
        inertia: { x: 0.2, y: 0.2, z: 0.2 },
        inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
      }),
    ),
  );
  TestValidator.predicate(
    "mass centre and parallel axis",
    pair.mass === 4 &&
      Math.hypot(
        pair.centerOfMass.x,
        pair.centerOfMass.y,
        pair.centerOfMass.z,
      ) < PhysicalTolerance.ROUNDING &&
      Math.abs(pair.inertia.x - 0.4) < PhysicalTolerance.ROUNDING &&
      Math.abs(pair.inertia.y - 4.4) < PhysicalTolerance.ROUNDING &&
      Math.abs(pair.inertia.z - 4.4) < PhysicalTolerance.ROUNDING,
  );
  const base: IAutoMovieCombinePhysicalMassProperties.IPart = {
    mass: 1,
    centerOfMass: { x: 0, y: 0, z: 0 },
    inertia: { x: 1, y: 2, z: 3 },
    inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const h: number = Math.SQRT1_2;
  const rotations: {
    name: string;
    quaternion: IAutoMovieCombinePhysicalMassProperties.IPart["inertiaRotation"];
    tensor: number[][];
  }[] = [
    {
      name: "z45",
      quaternion: {
        x: 0,
        y: 0,
        z: Math.sin(Math.PI / 8),
        w: Math.cos(Math.PI / 8),
      },
      tensor: [
        [1.5, -0.5, 0],
        [-0.5, 1.5, 0],
        [0, 0, 3],
      ],
    },

    // Rz(45deg)Rx(45deg) has columns (h,h,0),(-.5,.5,h),(.5,-.5,h).
    {
      name: "z45-x45",
      quaternion: { x: h / 2, y: (1 - h) / 2, z: h / 2, w: (1 + h) / 2 },
      tensor: [
        [1.75, -0.75, h / 2],
        [-0.75, 1.75, -h / 2],
        [h / 2, -h / 2, 2.5],
      ],
    },
  ];
  const coordinates: ("x" | "y" | "z")[] = ["x", "y", "z"];
  for (const rotation of rotations)
    for (const scale of [1e-20, 1, 1e20]) {
      const rotated: IAutoMovieCombinePhysicalMassProperties.IPart = AutoMovieEnginePhysics.combineMassProperties(
        [
          {
            ...base,
            inertia: { x: scale, y: 2 * scale, z: 3 * scale },
            inertiaRotation: rotation.quaternion,
          },
        ],
      );
      const axes: IAutoMovieVector3[] = [
        { x: 1, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 0, z: 1 },
      ].map(
        (axis: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieEngineQuaternion.rotateVector(rotated.inertiaRotation, axis),
      );
      const moments: number[] = [
        rotated.inertia.x,
        rotated.inertia.y,
        rotated.inertia.z,
      ];
      for (let row: number = 0; row < 3; row++)
        for (let column: number = 0; column < 3; column++) {
          const actual: number = axes.reduce(
            (sum: number, axis: IAutoMovieVector3, index: number): number =>
              sum +
              moments[index]! *
                axis[coordinates[row]!] *
                axis[coordinates[column]!],
            0,
          );
          TestValidator.predicate(
            `${rotation.name}/${scale} tensor[${row},${column}]`,
            Math.abs(actual / scale - rotation.tensor[row]![column]!) <
              PhysicalTolerance.ROUNDING,
          );
        }
    }

  const huge: IAutoMovieCombinePhysicalMassProperties.IPart = AutoMovieEnginePhysics.combineMassProperties(
    [base, base].map(
      (
        part: IAutoMovieCombinePhysicalMassProperties.IPart,
      ): IAutoMovieCombinePhysicalMassProperties.IPart => ({
        ...part,
        mass: 1e200,
        centerOfMass: { x: 1e200, y: -1e200, z: 0.5e200 },
      }),
    ),
  );
  TestValidator.predicate(
    "finite weighted centre survives overflowing unnormalized products",
    huge.mass === 2e200 &&
      Math.abs(huge.centerOfMass.x / 1e200 - 1) < PhysicalTolerance.ROUNDING &&
      Math.abs(huge.centerOfMass.y / 1e200 + 1) < PhysicalTolerance.ROUNDING &&
      Math.abs(huge.centerOfMass.z / 1e200 - 0.5) <
        PhysicalTolerance.ROUNDING &&
      Math.abs(huge.inertia.x - 2) < PhysicalTolerance.ROUNDING &&
      Math.abs(huge.inertia.y - 4) < PhysicalTolerance.ROUNDING &&
      Math.abs(huge.inertia.z - 6) < PhysicalTolerance.ROUNDING,
  );
}
