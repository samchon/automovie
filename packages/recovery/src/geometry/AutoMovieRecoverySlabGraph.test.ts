import { assert, test } from "../../../../tooling/test-runner/src/support/unit";

import { AutoMovieRecoverySlabGraph } from "../index";

test("connects supported boundaries and rejects malformed slab data", (): void => {
  const source: Parameters<typeof AutoMovieRecoverySlabGraph.observe>[0] = {
    triangles: [[0, 1, 2]],
    heights: [0, 1, 2],
    canon: Int32Array.from([0, 1, 2]),
    beforeMm: 0.25,
    afterMm: 1.75,
    before: [new Set([0])],
    after: [new Set([0])],
    defects: [],
  };
  assert.deepStrictEqual(AutoMovieRecoverySlabGraph.observe(source), [
    { before: [0], after: [0], supported: true, reason: null },
  ]);
  assert.deepStrictEqual(
    AutoMovieRecoverySlabGraph.observe({ ...source, defects: [new Set([0])] }),
    [
      {
        before: [0],
        after: [0],
        supported: false,
        reason:
          "Open, isolated or unrepresented source contour in this slab component",
      },
    ],
  );

  const refusals: [Parameters<typeof AutoMovieRecoverySlabGraph.observe>[0], string][] =
    [
      [
        { ...source, canon: Int32Array.from([0, 1]) },
        "An aligned scalar chart is required",
      ],
      [
        { ...source, triangles: [[0, 3, 2]] },
        "Slab triangle addresses do not align with the scalar chart",
      ],
      [
        { ...source, beforeMm: 1.75, afterMm: 0.25 },
        "Increasing slab bounds are required",
      ],
      [
        { ...source, candidates: [1] },
        "Slab candidates must be increasing original face addresses",
      ],
      [
        { ...source, before: [new Set([1])] },
        "Slab boundary support contains an invalid source face",
      ],
    ];
  for (const [input, message] of refusals)
    assert.throws(() => AutoMovieRecoverySlabGraph.observe(input), { message });
});
