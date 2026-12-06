import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { placeHumanTrackEnd } from "./placeHumanTrackEnd";

test("holds a track that lasts to the action's end on past it", () => {
  assert.equal(placeHumanTrackEnd(3, 3), Infinity);
  assert.equal(placeHumanTrackEnd(3 - 1e-10, 3), Infinity);
});

test("keeps a track that ends before the action", () => {
  assert.equal(placeHumanTrackEnd(2.5, 3), 2.5);
  assert.equal(placeHumanTrackEnd(3 - 1e-8, 3), 3 - 1e-8);
});
