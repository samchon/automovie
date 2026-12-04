import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import { prepareFormationSpacingOffset } from "../../../../../packages/render/src/internal/formation-instancing/prepareFormationSpacingOffset";
import { prepareSlotMatrix } from "../../../../../packages/render/src/internal/formation-instancing/prepareSlotMatrix";

/**
 * The prepared slot heading and spacing offset place a slot relative to its anchor.
 *
 * Scenarios:
 *
 * 1. A slot at (3, 1, 5) facing 90 degrees about +Y, over an anchor at
 *    (1, 1, 1), translates by (2, 0, 4) and turns a quarter about +Y.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The case states the slot and formation anchor positions and a quarter turn about +Y.
 * @evidence contracts/development/testing.md#behavioral-verification Checks that the slot matrix carries the relative translation and the requested rotation.
 * @evidence contracts/development/testing.md#independent-expectations Subtracts the anchor `(1, 1, 1)` from the slot `(3, 1, 5)` to expect `(2, 0, 4)` and supplies a 90 degree rotation about +Y.
 */
export function test_render_scene_slot_matrix(): void {
  const offset = prepareFormationSpacingOffset({ x: 1, y: 1, z: 1 }, 0)({
    lateral: 1,
    depth: 1,
  });
  const matrix: THREE.Matrix4 = prepareSlotMatrix(90).setPosition(
    offset({ x: 3, y: 1, z: 5 }),
  );
  const position: THREE.Vector3 = new THREE.Vector3();
  const rotation: THREE.Quaternion = new THREE.Quaternion();
  matrix.decompose(position, rotation, new THREE.Vector3());
  TestValidator.predicate(
    "translation",
    position.distanceTo(new THREE.Vector3(2, 0, 4)) < MATRIX_TOLERANCE,
  );
  const quarter: THREE.Quaternion = new THREE.Quaternion(
    0,
    Math.SQRT1_2,
    0,
    Math.SQRT1_2,
  );
  TestValidator.predicate(
    "quarter turn",
    Math.abs(rotation.dot(quarter)) > 1 - MATRIX_TOLERANCE,
  );
}

/** Tolerance of the composed transform. */
const MATRIX_TOLERANCE: number = 1e-9;
