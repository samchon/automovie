import { assert, test } from "../../../../../test/src/support/unit";
import { expandInspectionSweep } from "./expandInspectionSweep";

test("expandInspectionSweep lists the units a sweep pattern names and the objects near each", (): void => {
  function box(path: string, from: number, to: number) {
    return {
      path,
      min: { x: from, y: 0, z: 0 },
      max: { x: to, y: 1, z: 1 },
    };
  }
  const objects = [box("a", 0, 1), box("b", 1.5, 2.5), box("c", 10, 11)];
  assert.deepEqual(
    expandInspectionSweep({ objects, pattern: "a", margin: 1 }),
    [{ unit: "a", alone: ["a"], neighbours: ["b"] }],
    "margin 1",
  );
  assert.deepEqual(
    expandInspectionSweep({ objects, pattern: "a", margin: 0.2 }),
    [{ unit: "a", alone: ["a"], neighbours: [] }],
    "margin 0.2",
  );
  assert.deepEqual(
    expandInspectionSweep({
      objects: [box("a", 0, 1), box("a/arm", 0, 0.5), box("b", 1.5, 2.5)],
      pattern: "a",
      margin: 1,
    }),
    [{ unit: "a", alone: ["a"], neighbours: ["b"] }],
    "parent unit",
  );
  assert.throws(
    (): void => {
    expandInspectionSweep({ objects, pattern: "zzz", margin: 1 });
  },
    (): boolean => true,
    "no match",
  );
  assert.throws(
    (): void => {
    expandInspectionSweep({ objects, pattern: "a", margin: -1 });
  },
    (): boolean => true,
    "negative margin",
  );
});
