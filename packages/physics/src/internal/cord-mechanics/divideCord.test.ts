import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";

test("a free span bends even when there are no overhangs", () => {
  assert.deepEqual(AutoMoviePhysicsCordMechanics.divide({
    type: "line", lengths: [0, 1, 0], bending: 2, limit: Infinity,
  }), { success: true, value: { counts: [0, 2, 0], points: 3 } });
  assert.deepEqual(AutoMoviePhysicsCordMechanics.divide({
    type: "line", lengths: [0.25, 1, 0.5], bending: 2, limit: 0.25,
  }), { success: true, value: { counts: [1, 4, 2], points: 8 } });
});

test("a ring counts its seam once and an open cord counts both ends", () => {
  const spans = { lengths: [0.5, 0.25], bending: 1, limit: Infinity };
  assert.deepEqual(AutoMoviePhysicsCordMechanics.divide({ ...spans, type: "closed" }),
    { success: true, value: { counts: [2, 2], points: 4 } });
  assert.deepEqual(AutoMoviePhysicsCordMechanics.divide({ ...spans, type: "open" }),
    { success: true, value: { counts: [1, 1], points: 3 } });
  const fine = AutoMoviePhysicsCordMechanics.divide({ ...spans, type: "open", bending: 1e-12 });
  assert.equal(fine.success, true);
  assert.equal(fine.value.points, 750000000001);
});

test("reports each invalid segment bound and span length in input order", () => {
  const cord = { type: "open", lengths: [1], bending: 1, limit: 1 } as const;
  const cases: readonly (readonly [AutoMoviePhysicsCordMechanics.IDivideProps, readonly (readonly [kind: string, value: number])[]])[] = [
    [{ ...cord, bending: 0 }, [["range", 0]]],
    [{ ...cord, limit: [0] }, [["range", 0]]],
    [{ ...cord, lengths: [-1] }, [["range", -1]]],
    [{ ...cord, lengths: [Infinity] }, [["range", Infinity]]],
    [{ ...cord, type: "line", lengths: [1, 1] }, [["range", 2]]],
    [
      { ...cord, lengths: [-1, Infinity], bending: -3, limit: [1, -2, 1] },
      [["range", -1], ["range", Infinity], ["range", -3], ["conflict", 3], ["range", -2]],
    ],
  ];
  for (const [bad, expected] of cases) {
    const refused = AutoMoviePhysicsCordMechanics.divide(bad);
    assert.equal(refused.success, false);
    assert.equal(refused.value, null);
    assert.deepEqual(refused.errors.map(({ kind, value }) => [kind, value]), expected);
  }
});
