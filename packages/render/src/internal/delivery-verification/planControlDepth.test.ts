import type { IAutoMovieDrawDepthResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IControlDepth } from "./IControlDepth";
import { planControlDepth } from "./planControlDepth";
import { readControlDepth } from "./readControlDepth";

/** One measured frame. */
function at(
  shot: string | null,
  near?: number,
  far?: number,
): IAutoMovieDrawDepthResult {
  return {
    shot,
    extent: near === undefined || far === undefined ? null : { near, far },
  };
}

describe("planControlDepth", (): void => {
  test("gives every frame of a shot the range of the whole shot", (): void => {
    const depth: IControlDepth = planControlDepth("linear", [
      at("0:a", 2, 5),
      at("0:a", 1, 4),
      at("0:a"),
      at("1:b", 100, 5000),
      at("2:a", 3, 3),
    ]);
    assert.deepEqual(depth.ranges, [
      { frame: 0, nearMetres: 1, farMetres: 5 },
      { frame: 3, nearMetres: 100, farMetres: 5000 },
      { frame: 4, nearMetres: 3, farMetres: 3 },
    ]);
    for (const frame of [0, 1, 2])
      assert.equal(readControlDepth(depth, frame), "linear:1,5");
    assert.equal(readControlDepth(depth, 3), "linear:100,5000");
    assert.equal(readControlDepth("relative", 0), "relative");
  });

  test("starts at frame 0 when the film opens on nothing, and has no range when it shows nothing", (): void => {
    assert.deepEqual(
      planControlDepth("inverse", [at("0:black"), at("1:a"), at("1:a", 2, 6)]).ranges,
      [{ frame: 0, nearMetres: 2, farMetres: 6 }],
    );
    const empty: IControlDepth = planControlDepth("inverse", [at(null)]);
    assert.deepEqual(empty.ranges, []);
    assert.equal(readControlDepth(empty, 0), null);
  });

  test("scans control depth ranges backward without filtering all entries", (): void => {
    const raw = Array.from({ length: 100 }, (_, i) => ({
      frame: i * 10,
      nearMetres: i + 1,
      farMetres: i + 20,
    }));
    let reads: number = 0;
    const tracked = new Proxy(raw, {
      get(target, prop): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++reads;
        return Reflect.get(target, prop, target);
      },
    });
    const depth: IControlDepth = { law: "linear", ranges: tracked };
    assert.equal(readControlDepth(depth, 995), "linear:100,119");
    // Old code ran `depth.ranges.filter(...).at(-1)` reading all 100 entries.
    assert.equal(reads, 1);
  });
});
