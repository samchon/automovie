import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { lastPresentationFrame } from "./lastPresentationFrame";

test("includes the endpoint of both whole and partial frames", () => {
  assert.equal(lastPresentationFrame(2, 24), 48);
  assert.equal(lastPresentationFrame(0.1, 24), 3);
  assert.equal(lastPresentationFrame(0, 24), 0);
});
