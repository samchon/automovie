import { AutoMovieGeometryMath as Math3, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsBodyParting } from "./AutoMoviePhysicsBodyParting";

describe("A body that comes apart", (): void => {
  function near(found: IAutoMovieVector3, wanted: IAutoMovieVector3): void {
    assert.ok(V.distance(found, wanted) <= 1e-9, `${JSON.stringify(found)} instead of ${JSON.stringify(wanted)}`);
  }
  /** An even bar along x. */
  function bar(mass: number, length: number, x: number): AutoMoviePhysicsBodyParting.IPiece {
    const across: number = (mass * length * length) / 12;
    return { mass, centre: V.create(x), inertia: Float64Array.of(0, across, across, 0, 0, 0), origin: V.create(x) };
  }
  const linear = V.create(1, 2, 3);
  const angular = V.create(0, 0, Math3.degrees(2));
  const { origin: _, ...even } = bar(3, 3, 0);
  const whole: AutoMoviePhysicsBodyParting.IWhole = { ...even, linear, angular };

  test("its pieces go on as their places went, and keep both momenta", (): void => {
    const pieces = [bar(1, 1, -1), { ...bar(2, 2, 0.5), origin: V.create(1.5) }];
    const read = AutoMoviePhysicsBodyParting.part({ whole, pieces });
    assert.ok(read.success && !read.warnings);
    const [first, second] = read.value.pieces;
    near(first.linear, V.create(1, 0, 3));
    near(second.linear, V.create(1, 5, 3));
    near(first.angular, angular);
    near(V.add(first.momentum, second.momentum), V.scale(linear, 3));
    // What each has about its own centre, and what its way has about that of the whole.
    const moments = [first, second].map(({ moment, momentum }, k) => V.add(moment, V.cross(pieces[k].centre, momentum)));
    near(V.add(moments[0], moments[1]), V.create(0, 0, (2 * 3 * 9) / 12));
    near(read.value.moment, V.create());
    near(read.value.momentum, V.create());
  });

  test("a difference to the whole is told and is given to no piece", (): void => {
    const [light, aside, slack] = [[bar(1, 1, -1)], [bar(3, 3, 0.5)], [bar(3, 1, 0)]].map((pieces) => AutoMoviePhysicsBodyParting.part({ whole, pieces }));
    for (const read of [light, aside, slack]) {
      assert.ok(!read.success);
      assert.deepEqual([...new Set(read.errors.map(({ kind }) => kind))], ["missed"]);
    }
    assert.equal(light.value.mass, 2);
    near(light.value.pieces[0].linear, V.create(1, 0, 3));
    near(aside.value.pieces[0].linear, V.create(1, 3, 3));
    near(slack.value.moment, V.create(0, 0, 2 * (27 - 3) / 12));
  });
});
