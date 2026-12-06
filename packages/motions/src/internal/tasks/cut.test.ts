import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { cut } from "./cut";

describe("cut", () => {
  test("lets a task be cut from its relax to its end, inertialized deliberately", () => {
    assert.deepEqual(cut(), {
      window: { start: "relax", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    });
  });
});
