import { AutoMovieEngineGroundImprint } from "@automovie/engine";
import type {
  IAutoMovieMotionGround,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * A concave sole leaves an imprint within its outline at pressure-derived depth.
 *
 * Scenarios:
 * 1. Press an L-shaped sole and read an inside vertex across the slab join.
 * 2. Preserve the notch, then press a separate footprint into that notch.
 * 3. Refuse a second footprint whose interior intersects the first.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the L-shape, the slab join, a second imprint in the notch, and refusal of an overlap.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares the two contacts through the public ground imprint operation and reads their depth, heights and normals. Changes the later outline to expose an overlap refusal.
 * @evidence contracts/development/testing.md#independent-expectations The 16 square metre sole lowers its interior by 0.2 m at 320 N. The first corner cell has one lowered vertex, giving 0.05 m of penetration at its centre. The square in the notch covers 4 square metres and sinks 0.1 m at 40 N.
 */
export function test_engine_space_ground_imprint_outline(): void {
  const ground: IAutoMovieMotionGround = {
    height: (): number => 1,
    normal: (): IAutoMovieVector3 => ({ x: 0, y: 1, z: 0 }),
  };
  const material: AutoMovieEngineGroundImprint.IMaterial = {
    compliance: 0.01,
    compression: 1,
    depth: 0.5,
    repose: 45,
    spacing: 1,
  };
  const first: AutoMovieEngineGroundImprint.IContact = {
    start: 1,
    end: 2,
    load: 320,
    outline: (): readonly IAutoMovieVector3[] => [
      { x: 0, y: 1, z: 0 },
      { x: 5, y: 1, z: 0 },
      { x: 5, y: 1, z: 2 },
      { x: 2, y: 1, z: 2 },
      { x: 2, y: 1, z: 5 },
      { x: 0, y: 1, z: 5 },
    ],
  };
  const second: AutoMovieEngineGroundImprint.IContact = {
    start: 2,
    end: 3,
    load: 40,
    outline: (): readonly IAutoMovieVector3[] => square(3),
  };
  const result = AutoMovieEngineGroundImprint.prepare({
    ground,
    material,
    contacts: [first, second],
  });
  if (!result.success) throw new Error(result.fix);
  const pressed: IAutoMovieMotionGround = result.value.at(1);
  TestValidator.predicate("interior depths remain equal across the slab join", () =>
    nclose(result.value.prints[0]!.depth, 0.2, 1e-12) &&
    nclose(pressed.height(2, 1), 0.8, 1e-12) &&
    nclose(pressed.height(1, 4), 0.8, 1e-12) &&
    nclose(pressed.height(4, 1), 0.8, 1e-12),
  );
  TestValidator.predicate("corner interpolation and concave boundary", () =>
    nclose(pressed.height(0.5, 0.5), 0.95, 1e-12) &&
    nclose(pressed.height(2, 2), 1, 1e-12) &&
    pressed.normal?.(2, 2) === null,
  );
  TestValidator.predicate("the first imprint leaves the notch open", () =>
    nclose(pressed.height(4, 4), 1, 1e-12) &&
    nclose(pressed.normal?.(4, 4)?.y ?? 0, 1, 1e-12) &&
    nclose(result.value.at(3).height(4, 4), 0.9, 1e-12) &&
    nclose(pressed.height(4, 4), 1, 1e-12),
  );
  const rejected = AutoMovieEngineGroundImprint.prepare({
    ground,
    material,
    contacts: [
      first,
      { ...second, outline: (): readonly IAutoMovieVector3[] => square(1) },
    ],
  });
  TestValidator.predicate(
    "intersecting interiors are refused",
    () => !rejected.success && rejected.axis === "contacts[1].outline",
  );
}

function square(x: number): readonly IAutoMovieVector3[] {
  return [
    { x, y: 1, z: 3 },
    { x, y: 1, z: 5 },
    { x: x + 2, y: 1, z: 5 },
    { x: x + 2, y: 1, z: 3 },
  ];
}
