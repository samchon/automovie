import type { IAutoMovieScheduleCue } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import type { Context } from "./Context";
import { strideWindows } from "./strideWindows";

describe("strideWindows", async () => {
  const body = await humanFixtureBody("m-average");

  function rideContext(tracks: Readonly<Record<string, readonly number[]>>): Context {
    return {
      ...motionActionContext(body, { on: "horse", duration: 4 }, { offset: 10 }),
      cue: (name: string): IAutoMovieScheduleCue[] =>
        (tracks[name] ?? []).map((time) => ({ name, time })),
    };
  }

  test("sorts non-overlapping gait tracks that share a boundary instant and binds phase and saddle rock readers", () => {
    const context = rideContext({
      canterTrack: [12, 13, 14],
      trotTrack: [10, 11, 12],
    });
    const windows = strideWindows(
      context,
      {
        type: "sequence",
        tracks: [
          { cue: "canterTrack", gait: "canter", lead: "right" },
          { cue: "trotTrack", gait: "trot" },
        ],
      },
      4,
    );

    assert.equal(windows.length, 2);
    assert.deepEqual(windows[0]!.times, [0, 1, 2]);
    assert.equal(windows[0]!.gait, "trot");
    assert.deepEqual(windows[1]!.times, [2, 3, 4]);
    assert.equal(windows[1]!.gait, "canter");
    assert.ok(nclose(windows[0]!.phaseAt(0.5), 0.5, 1e-12));
    assert.equal(strideWindows(context, undefined, 4).length, 0);
  });

  test("refuses empty sequences, tracks outside the ride, and overlapping touchdown windows", () => {
    const context = rideContext({
      first: [10, 12.5],
      second: [12, 14],
      outside: [15, 16],
    });

    assert.throws(
      () => strideWindows(context, { type: "sequence", tracks: [] }, 4),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "equestrian.stride",
    );
    assert.throws(
      () => strideWindows(context, { type: "track", cue: "outside", gait: "walk" }, 4),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "equestrian.stride.cue",
    );
    assert.throws(
      () =>
        strideWindows(
          context,
          {
            type: "sequence",
            tracks: [
              { cue: "first", gait: "trot" },
              { cue: "second", gait: "canter" },
            ],
          },
          4,
        ),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "equestrian.stride",
    );
  });
});
