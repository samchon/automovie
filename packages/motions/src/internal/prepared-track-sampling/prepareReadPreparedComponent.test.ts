import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareReadPreparedComponent } from "./prepareReadPreparedComponent";

test("evaluates a segment's polynomial in its own local time", () => {
  // Segment 0 on [0, 1]: 1 + 2u; segment 1 on [1, 3]: 3 − u + u², u from 1.
  const read = prepareReadPreparedComponent(
    { times: [0, 1, 3], width: 1, degree: 3, coefficients: [1, 2, 0, 0, 3, -1, 1, 0] },
    0,
  );
  assert.equal(read(0, 0.5), 2);
  assert.equal(read(1, 1), 3);
  assert.equal(read(1, 3), 5);
});

test("clamps the time to the curve's span", () => {
  const read = prepareReadPreparedComponent(
    { times: [1, 2], width: 1, degree: 1, coefficients: [4, 2] },
    0,
  );
  assert.equal(read(0, 0), 4);
  assert.equal(read(0, 9), 6);
});

test("reads one value of a vector or rotation-vector segment", () => {
  // Three values per segment, each linear: x = 1 + u, y = 2 + 2u, z = 3 + 3u.
  const coefficients: readonly number[] = [1, 1, 2, 2, 3, 3];
  for (const width of [3, 4] as const) {
    const z = prepareReadPreparedComponent(
      { times: [0, 1], width, degree: 1, coefficients },
      2,
    );
    assert.equal(z(0, 1), 6);
  }
});
