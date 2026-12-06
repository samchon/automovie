import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { CRAWL_LIFT } from "../floor-support/crawl/CRAWL_LIFT";
import { up } from "./up";

describe("up", () => {
  test("lifts a point by the crawl's lift and moves it nowhere else", () => {
    assert.deepEqual(up({ x: 0.5, y: 0, z: -1 }), { x: 0.5, y: CRAWL_LIFT, z: -1 });
    assert.deepEqual(up({ x: 0, y: 1, z: 0 }), { x: 0, y: 1 + CRAWL_LIFT, z: 0 });
  });
});
