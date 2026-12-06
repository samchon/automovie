import type { IAutoMovieMotionHumanSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitSnowGlide } from "./admitSnowGlide";

/** The axis a refused transfer names, or undefined when it is admitted. */
function refusal(duration: number, transfer: IAutoMovieMotionHumanSurface.ISkiEdgeTransfer): string | undefined {
  try {
    admitSnowGlide(duration, transfer);
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error.axis;
    throw error;
  }
  return undefined;
}

describe("admitSnowGlide", () => {
  const pivots = { left: { x: 0, y: 0, z: 0 }, right: { x: 0, y: 0, z: 0 } };
  const transfer: IAutoMovieMotionHumanSurface.ISkiEdgeTransfer = {
    first: { degrees: 20, pivots },
    next: { degrees: -20, pivots },
    time: 1,
    counter: 10,
  };

  test("admits a transfer strictly inside the glide to the opposite cant", () => {
    assert.equal(refusal(2, transfer), undefined);
    assert.equal(refusal(2, { ...transfer, counter: 35, first: { degrees: -45, pivots }, next: { degrees: 45, pivots } }), undefined);
    assert.equal(
      refusal(2, { ...transfer, first: { degrees: 20, pivots: { left: { x: 1, y: -1, z: 1 }, right: pivots.right } } }),
      undefined,
    );
  });

  test("refuses a transfer at either end of the glide or beyond it", () => {
    assert.equal(refusal(2, { ...transfer, time: 0 }), "edgeTransfer.at");
    assert.equal(refusal(2, { ...transfer, time: 2 }), "edgeTransfer.at");
    assert.equal(refusal(2, { ...transfer, time: 3 }), "edgeTransfer.at");
  });

  test("names the counter-turn, edge and pivot beyond their bounds", () => {
    assert.equal(refusal(2, { ...transfer, counter: 40 }), "edgeTransfer.counter");
    assert.equal(refusal(2, { ...transfer, counter: -1 }), "edgeTransfer.counter");
    assert.equal(refusal(2, { ...transfer, first: { degrees: 50, pivots } }), "edgeTransfer.first.degrees");
    assert.equal(
      refusal(2, { ...transfer, next: { degrees: -20, pivots: { left: pivots.left, right: { x: 0, y: 0, z: 1.5 } } } }),
      "edgeTransfer.next.pivots.right.z",
    );
  });

  test("refuses a next edge of the same cant, and a flat one", () => {
    assert.equal(refusal(2, { ...transfer, next: { degrees: 20, pivots } }), "edgeTransfer.next.degrees");
    assert.equal(refusal(2, { ...transfer, next: { degrees: 0, pivots } }), "edgeTransfer.next.degrees");
  });
});
