import type { IAutoMoviePhysicalShape, IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSeatedAnkleCrossDistances } from "./prepareSeatedAnkleCrossDistances";

describe("prepareSeatedAnkleCrossDistances", () => {
  const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const sphere = (id: string, radius: number): IAutoMoviePhysicalShape => ({
    kind: "sphere",
    id,
    material: "skin",
    radius,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
  });

  test("indexes one signed distance per carrying and moving shape pair", () => {
    const distances = prepareSeatedAnkleCrossDistances(
      [sphere("thigh", 0.08), sphere("shin", 0.05)],
      [sphere("foot", 0.04)],
    );
    assert.equal(distances.length, 2);
    assert.equal(distances[0]!.length, 1);
    assert.equal(distances[1]!.length, 1);
    const at = (x: number) => ({ position: { x, y: 0, z: 0 }, rotation: IDENTITY });
    // Centres 0.5 m apart: 0.5 - 0.08 - 0.04 and 0.5 - 0.05 - 0.04.
    assert.ok(Math.abs(distances[0]![0]!(at(0), at(0.5)) - 0.38) < 1e-6);
    assert.ok(Math.abs(distances[1]![0]!(at(0), at(0.5)) - 0.41) < 1e-6);
  });

  test("reads overlap as a negative distance", () => {
    const distances = prepareSeatedAnkleCrossDistances(
      [sphere("thigh", 0.08)],
      [sphere("foot", 0.04)],
    );
    const at = (x: number) => ({ position: { x, y: 0, z: 0 }, rotation: IDENTITY });
    assert.ok(Math.abs(distances[0]![0]!(at(0), at(0.1)) + 0.02) < 1e-6);
  });
});
