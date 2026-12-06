import type { IAutoMovieInspectionTrail, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitsRoute } from "./admitsRoute";

function route(extra: Partial<IAutoMovieInspectionTrail.IAuthoredRoute> = {}): IAutoMovieInspectionTrail.IAuthoredRoute {
  return {
    id: "walk",
    points: [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
    ],
    requestedSpeed: 1.4,
    effectiveSpeed: 1.2,
    ...extra,
  };
}

function points(count: number): IAutoMovieVector3[] {
  return Array.from({ length: count }, (_: unknown, x: number): IAutoMovieVector3 => ({ x, y: 0, z: 0 }));
}

describe("admitsRoute", (): void => {
  test("admits a named route of 2 to 1,201 points with positive paces", (): void => {
    assert.equal(admitsRoute(route()), true);
    assert.equal(admitsRoute(route({ points: points(1_201) })), true);
  });

  test("refuses a blank id", (): void => {
    for (const id of ["", "  \t"]) assert.equal(admitsRoute(route({ id })), false, JSON.stringify(id));
  });

  test("refuses fewer than 2 or more than 1,201 points", (): void => {
    for (const count of [0, 1, 1_202]) assert.equal(admitsRoute(route({ points: points(count) })), false, String(count));
  });

  test("refuses a pace that is not positive", (): void => {
    for (const pace of [0, -1]) {
      assert.equal(admitsRoute(route({ requestedSpeed: pace })), false);
      assert.equal(admitsRoute(route({ effectiveSpeed: pace })), false);
    }
  });
});
