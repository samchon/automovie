import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { scaleCaptureLabels } from "./scaleCaptureLabels";

test("scales from the shortest edges, rounds up and keeps at least one pixel", () => {
  const sizes: readonly [number, number, number, number, number][] = [
    [1920, 1080, 320, 180, 6],
    [1000, 700, 300, 400, 3],
    [100, 50, 320, 180, 1],
  ];
  for (const [width, height, cellWidth, cellHeight, expected] of sizes)
    assert.equal(
      scaleCaptureLabels({ width, height }, { cell: { width: cellWidth, height: cellHeight } }),
      expected,
    );
});
