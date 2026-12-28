import assert from "node:assert/strict";
import { test } from "vitest";

import { surfaceStarts } from "./surfaceStarts";

test("each part of a surface that hangs together gives one corner, however its triangles are ordered", () => {
  assert.deepEqual([...surfaceStarts(new Float64Array(0))], []);
  // Three strips of triangles beside each other. No two of them have a common corner.
  const strips: readonly (readonly number[])[] = [0, 1, 2].flatMap((strip) =>
    Array.from({ length: 40 }, (_, k) =>
      [k, k + 1, k + 2].flatMap((at) => [at, 3 * strip + (at % 2), 0]),
    ),
  );
  for (const stride of [1, 7, 11, 37, 91, 119]) {
    const vertices: Float64Array = Float64Array.from(
      strips.flatMap((_, at) => strips[(at * stride) % strips.length]!),
    );
    const starts: readonly number[] = [...surfaceStarts(vertices)];
    assert.deepEqual(
      starts.map((at) => Math.floor(vertices[at + 1]! / 3)).sort(),
      [0, 1, 2],
    );
    assert.deepEqual(starts, [...starts].sort((one, other) => one - other));
  }
});
