import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanRidePosting } from "./prepareHumanRidePosting";

describe("prepareHumanRidePosting", () => {
  test("follows post * sin^2(pi * s) on periodic and cue-windowed strides and stays seated when omitted or outside cues", () => {
    const seated = prepareHumanRidePosting(undefined, 2, 0.12);
    assert.equal(seated.stride(0.5), undefined);
    assert.equal(seated.lift(0.5), 0);

    const periodic = prepareHumanRidePosting({ kind: "period", duration: 0.8 }, 2, 0.12);
    assert.ok(nclose(periodic.lift(0), 0, 1e-12));
    assert.ok(nclose(periodic.lift(0.4), 0.12, 1e-12));
    assert.ok(nclose(periodic.lift(0.2), 0.06, 1e-12));
    assert.ok(nclose(periodic.lift(0.8), 0, 1e-12));

    // Film start = 10; cues at [10.5, 11.5, 13.5] -> local windows [0.5, 1.5) and [1.5, 3.5).
    const tracked = prepareHumanRidePosting(
      { kind: "strides", cue: "diagonal", strides: [10.5, 11.5, 13.5] },
      10,
      0.1,
    );
    assert.equal(tracked.lift(0.2), 0);
    assert.ok(nclose(tracked.lift(1.0), 0.1, 1e-12));
    assert.ok(nclose(tracked.lift(2.5), 0.1, 1e-12));
    assert.equal(tracked.lift(3.5), 0);
  });

  test("refuses non-positive stride periods and cue tracks with fewer than two touchdowns", () => {
    assert.throws(
      () => prepareHumanRidePosting({ kind: "period", duration: 0 }, 0, 0.1),
      (err: unknown) => err instanceof AutoMovieMotionHumanRefusal && err.axis === "rising",
    );
    assert.throws(
      () =>
        prepareHumanRidePosting({ kind: "strides", cue: "diagonal", strides: [1.0] }, 0, 0.1),
      (err: unknown) => err instanceof AutoMovieMotionHumanRefusal && err.axis === "rising",
    );
  });
});
