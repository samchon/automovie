import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { surfaceSwimCycleInstants } from "./surfaceSwimCycleInstants";

test("keeps each crawl entry and breath on its own cycle", () => {
  assert.deepEqual(surfaceSwimCycleInstants(true, 2, 2.5, 0.25), [
    { name: "entryRight1", time: 0 },
    { name: "entryLeft1", time: 0.625 },
    { name: "breath1", time: 2 },
    { name: "entryRight2", time: 2.5 },
    { name: "entryLeft2", time: 3.125 },
    { name: "breath2", time: 4.5 },
    { name: "relax", time: 5 },
  ]);
});

test("gives upright strokes one event per cycle, irrespective of crawl lag", () => {
  assert.deepEqual(surfaceSwimCycleInstants(false, 2, 2.5, 0.25), [
    { name: "cycle1", time: 0 },
    { name: "cycle2", time: 2.5 },
    { name: "relax", time: 5 },
  ]);
  assert.deepEqual(surfaceSwimCycleInstants(true, 0, 2.5, 0.25), [
    { name: "relax", time: 0 },
  ]);
});
