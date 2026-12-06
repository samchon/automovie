import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanAuditStaticBearing } from "./IHumanAuditStaticBearing";
import { prepareRegion } from "./prepareRegion";

describe("prepareRegion", (): void => {
  const square = (x: number, half: number): IAutoMovieVector3[] => [
    { x: x - half, y: 0, z: -half },
    { x: x + half, y: 0, z: -half },
    { x: x + half, y: 0, z: half },
    { x: x - half, y: 0, z: half },
  ];
  const bearing = (load: number, corners: IAutoMovieVector3[]): IHumanAuditStaticBearing => {
    const contact: IAutoMovieMotionHumanContactWindow = {
      part: "leftFoot",
      kind: "plant",
      start: 0,
      end: 1,
      support: { kind: "ground" },
      load,
    };
    return {
      window: { action: "stand", contact, start: 0, end: 1 },
      patch: (): IAutoMovieVector3[] => corners,
      support: undefined,
    };
  };
  const bones: IAutoMovieResolvedBones = [];
  const key = (p: IAutoMovieVector3): string => `${p.x.toFixed(9)} ${p.z.toFixed(9)}`;

  test("blends equally loaded patches into their load-weighted Minkowski sum", (): void => {
    // Two 0.2 m squares 1 m apart, half the weight each: the same square, centred between them.
    const region: IAutoMovieVector3[] = prepareRegion()(
      bones,
      [bearing(1, square(0, 0.1)), bearing(1, square(1, 0.1))],
      0,
    );
    assert.deepEqual(new Set(region.map(key)), new Set(square(0.5, 0.1).map(key)));
  });

  test("shifts the region toward the patch that bears more", (): void => {
    // Three quarters on the right square: the centre lies at x = 0.75.
    const region: IAutoMovieVector3[] = prepareRegion()(
      bones,
      [bearing(1, square(0, 0.1)), bearing(3, square(1, 0.1))],
      0,
    );
    assert.deepEqual(new Set(region.map(key)), new Set(square(0.75, 0.1).map(key)));
  });

  test("skips a patch that bears nothing", (): void => {
    const region: IAutoMovieVector3[] = prepareRegion()(
      bones,
      [bearing(0, square(5, 1)), bearing(2, square(1, 0.1))],
      0,
    );
    assert.deepEqual(new Set(region.map(key)), new Set(square(1, 0.1).map(key)));
  });
});
