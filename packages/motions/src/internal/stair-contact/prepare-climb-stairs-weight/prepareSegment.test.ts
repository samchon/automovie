import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareSegment } from "./prepareSegment";

test("eases the right foot's share from one knot to the next", () => {
  const share: (t: number) => number = prepareSegment(
    { time: 1, right: 0.2 },
    { time: 3, right: 1 },
    (u: number): number => u * u,
  );
  assert.equal(share(1), 0.2);
  assert.equal(share(2), 0.4);
  assert.equal(share(3), 1);
});

test("holds the share between knots that bear alike", () => {
  const share: (t: number) => number = prepareSegment(
    { time: 1, right: 0.5 },
    { time: 1, right: 0.5 },
    () => {
      throw new Error("not eased");
    },
  );
  assert.equal(share(0), 0.5);
  assert.equal(share(7), 0.5);
});
