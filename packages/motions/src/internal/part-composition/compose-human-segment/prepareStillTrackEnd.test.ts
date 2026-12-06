import type {
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareStillTrackEnd } from "./prepareStillTrackEnd";

test("prepareStillTrackEnd", async (t) => {
  function posture(
    patch: Partial<IAutoMovieMotionHumanPreparedPosture> = {},
  ): IAutoMovieMotionHumanPreparedPosture {
    return {
      type: "posture",
      name: "stand",
      slot: 0,
      over: false,
      channels: [],
      driven: [],
      start: 0,
      end: 3,
      read: (): never => {
        throw new Error("the still end reads no posture");
      },
      ...patch,
    };
  }
  function goals(slot: number, end: number): IAutoMovieMotionHumanPreparedTrack {
    return { type: "goals", of: "stand", slot, start: 0, end };
  }

  await t.test("holds to the earliest end of the posture and its own goals", () => {
    assert.equal(
      prepareStillTrackEnd({ tracks: [posture(), goals(0, 2.5)], inputs: [] }, 1, 4),
      2.5,
    );
    assert.equal(prepareStillTrackEnd({ tracks: [posture()], inputs: [] }, 1, 2), 2);
  });

  await t.test("ignores prop tracks, which write no pose", () => {
    const prop: IAutoMovieMotionHumanPreparedTrack = {
      type: "prop",
      prop: "cup",
      start: 2,
      end: 2.2,
      position: { times: [0, 1], width: 3, degree: 0, coefficients: [0, 0, 0] },
      rotation: { times: [0, 1], width: 4, degree: 0, coefficients: [0, 0, 0], origins: [0, 0, 0, 1] },
    };
    assert.equal(prepareStillTrackEnd({ tracks: [posture(), prop], inputs: [] }, 1, 4), 3);
  });

  await t.test("represents nothing past the start where another writer may move the pose", () => {
    for (const tracks of [
      [posture(), goals(1, 4)],
      [posture(), posture({ name: "other", slot: 1 })],
      [posture({ start: 1.5 })],
      [posture({ weight: { times: [0, 1], width: 1, degree: 0, coefficients: [1] } })],
    ])
      assert.equal(prepareStillTrackEnd({ tracks, inputs: [] }, 1, 4), 1);
  });

  await t.test("represents nothing past the start for a posture that reads or places more", () => {
    assert.equal(prepareStillTrackEnd({ tracks: [], inputs: [] }, 1, 4), 1);
    assert.equal(
      prepareStillTrackEnd(
        { tracks: [posture()], inputs: [{ name: "cup", target: { type: "root", entity: "cup" } }] },
        1,
        4,
      ),
      1,
    );
    assert.equal(
      prepareStillTrackEnd({ tracks: [posture({ placed: () => undefined })], inputs: [] }, 1, 4),
      1,
    );
    assert.equal(
      prepareStillTrackEnd({ tracks: [posture({ preparePlaced: () => undefined })], inputs: [] }, 1, 4),
      1,
    );
  });
});
