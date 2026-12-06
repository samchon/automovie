import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareAlong } from "./prepareAlong";

test("unwraps the path's heading near the starting heading", () => {
  const along: (s: number) => number = prepareAlong((s: number): number => (s < 1 ? 175 : -175), 180);
  assert.equal(along(0), 175);
  assert.equal(along(2), 185);
});
