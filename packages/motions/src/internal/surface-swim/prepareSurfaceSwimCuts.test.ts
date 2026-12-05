import { assert, test } from "../../../../../test/src/support/unit";
import { prepareSurfaceSwimCuts } from "./prepareSurfaceSwimCuts";

test("declares the same relax cut for independently prepared swim families", () => {
  const inPlace = prepareSurfaceSwimCuts();
  const moving = prepareSurfaceSwimCuts();
  const expected = [
    {
      window: { start: "relax", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: 0.15,
    },
  ];

  assert.deepEqual(Object.keys(inPlace), ["swim"]);
  assert.deepEqual(Object.keys(moving), ["swim"]);
  assert.deepEqual(inPlace.swim, expected);
  assert.deepEqual(moving.swim, expected);
  assert.notStrictEqual(inPlace, moving);
  assert.notStrictEqual(inPlace.swim, moving.swim);
});
