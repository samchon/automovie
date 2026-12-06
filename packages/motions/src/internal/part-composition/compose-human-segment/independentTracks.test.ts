import type {
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { independentTracks } from "./independentTracks";

test("independentTracks", async (t) => {
  function joint(
    bone: "leftLowerArm" | "rightLowerArm" | "spine",
    patch: Partial<Extract<IAutoMovieMotionHumanPreparedTrack, { type: "joint" }>> = {},
  ): IAutoMovieMotionHumanPreparedTrack {
    return {
      type: "joint",
      bone,
      start: 0,
      end: 1,
      angles: { times: [0], width: 3, degree: 0, coefficients: [0, 0, 0] },
      blend: "replace",
      ...patch,
    };
  }
  function overlay(
    channels: readonly AutoMovieMotionHumanChannelClaim[],
    tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
    contacts: IAutoMovieMotionHumanPreparedContact[] = [],
  ) {
    return {
      part: prepareHumanPart({ tracks: [...tracks] }),
      overlay: { channels, motion: { contacts } },
    };
  }
  const base = prepareHumanPart({ tracks: [joint("spine")] });
  const left = overlay(["leftArm"], [joint("leftLowerArm")]);
  const right = overlay(["rightArm"], [joint("rightLowerArm")]);

  await t.test("appends disjoint joint writers after the carrier, one list per overlay", () => {
    const tracks = independentTracks({ holding: false, base, layers: [], overlays: [left, right] });
    assert.deepEqual(tracks, [left.part.tracks, right.part.tracks]);
  });

  await t.test("refuses when nothing overlays, or a hold, layer or carrier input joins", () => {
    assert.equal(independentTracks({ holding: false, base, layers: [], overlays: [] }), undefined);
    assert.equal(independentTracks({ holding: true, base, layers: [], overlays: [left] }), undefined);
    assert.equal(
      independentTracks({ holding: false, base, layers: [prepareHumanPart({})], overlays: [left] }),
      undefined,
    );
  });

  await t.test("refuses overlays that share a channel, write outside their claim or hold contacts", () => {
    assert.equal(
      independentTracks({ holding: false, base, layers: [], overlays: [left, left] }),
      undefined,
    );
    assert.equal(
      independentTracks({
        holding: false,
        base,
        layers: [],
        overlays: [overlay(["leftArm"], [joint("rightLowerArm")])],
      }),
      undefined,
    );
    assert.equal(
      independentTracks({
        holding: false,
        base,
        layers: [],
        overlays: [
          overlay(
            ["leftArm"],
            [joint("leftLowerArm")],
            [{ part: "leftHand", kind: "grip", start: 0, end: 1, support: { kind: "ground" } }],
          ),
        ],
      }),
      undefined,
    );
  });

  await t.test("refuses a writer ranked before an earlier track", () => {
    // An entered joint ranks with the carrier's base, before the limbs.
    assert.equal(
      independentTracks({
        holding: false,
        base: prepareHumanPart({ tracks: [joint("rightLowerArm")] }),
        layers: [],
        overlays: [overlay(["leftArm"], [joint("leftLowerArm", { entered: true })])],
      }),
      undefined,
    );
  });
});
