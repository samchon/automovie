import type {
  IAutoMovieProjectileFirstContact,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { culled } from "./culled";

describe("culled", () => {
  test("returns the cheap lower bound without querying the underlying collider when bound > radius, and delegates within radius", () => {
    let distanceCalls: number = 0;
    let nearestCalls: number = 0;
    const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const hitNormal: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

    const raw: IAutoMovieProjectileFirstContact.ICollider = {
      id: "shield",
      distance: (): number => {
        distanceCalls += 1;
        return 0.04;
      },
      nearest: (): IAutoMovieProjectileFirstContact.INearest => {
        nearestCalls += 1;
        return {
          distance: 0.04,
          point: { x: 0.5, y: 1.0, z: -0.2 },
          normal: hitNormal,
        };
      },
    };

    const wrapped: IAutoMovieProjectileFirstContact.ICollider = culled(
      raw,
      (_a: IAutoMovieVector3, _b: IAutoMovieVector3, t: number): number =>
        t < 1 ? 0.5 : 0.08,
      0.1,
    );

    assert.equal(wrapped.distance!(origin, origin, 0.2), 0.5);
    assert.equal(wrapped.nearest(origin, origin, 0.2).distance, 0.5);
    assert.equal(distanceCalls, 0);
    assert.equal(nearestCalls, 0);

    assert.equal(wrapped.distance!(origin, origin, 1.2), 0.04);
    const nearHit: IAutoMovieProjectileFirstContact.INearest = wrapped.nearest(
      origin,
      origin,
      1.2,
    );
    assert.equal(nearHit.distance, 0.04);
    assert.deepEqual(nearHit.normal, hitNormal);
    assert.equal(distanceCalls, 1);
    assert.equal(nearestCalls, 1);
  });
});
