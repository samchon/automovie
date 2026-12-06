import type { IAutoMovieMotionHumanPreparedTrack } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { placed } from "./placed";

test("placed", async (t) => {
  function root(end: number): IAutoMovieMotionHumanPreparedTrack {
    return {
      type: "root",
      input: "pallet",
      start: 0,
      end,
      position: { times: [0, end], width: 3, degree: 0, coefficients: [1, 0, 0] },
      rotation: { times: [0, end], width: 4, degree: 0, coefficients: [0, 0, 0], origins: [0, 0, 0, 1] },
    };
  }
  const inputs = [{ name: "pallet", target: { type: "root" as const, entity: "pallet" } }];

  await t.test("names its inputs and their readers apart by the action's entry", () => {
    const part = placed({ entry: 3, offset: 1 }, { inputs, end: 2 }, [root(2)]);
    assert.deepEqual(part.inputs.map(({ name }) => name), ["3:pallet"]);
    assert.equal((part.tracks[0] as { input?: string }).input, "3:pallet");
  });

  await t.test("moves the tracks to film seconds and holds those that reach its end", () => {
    const part = placed({ entry: 0, offset: 1 }, { inputs, end: 2 }, [root(2), root(1.5)]);
    assert.deepEqual(
      part.tracks.map(({ start, end }) => [start, end]),
      [
        [1, Infinity],
        [1, 2.5],
      ],
    );
  });

  await t.test("places the tracks it is given, not those the motion was authored with", () => {
    const part = placed({ entry: 0, offset: 0 }, { inputs: [], end: 2 }, []);
    assert.deepEqual(part.tracks, []);
    assert.deepEqual(part.inputs, []);
  });
});
