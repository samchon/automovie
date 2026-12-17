import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import { preparedLimbTrack } from "../test/motions/preparedLimbTrack";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { retimeHumanPart } from "./retimeHumanPart";

test("refuses collapsed keys and unrepresentable terms in tracks and drives", (): void => {
  const joint: IAutoMovieMotionHumanPreparedJoint = prepareHumanJointTrack({
    start: 0, end: 1, bone: "head", blend: "add",
    angles: [
      { type: "stop", time: 0, value: { x: 0, y: 0, z: 0 } },
      { type: "stop", time: 1, value: { x: 1, y: 0, z: 0 } },
    ],
  });
  const travel: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "scalar",
    keys: [{ type: "stop", time: 0, value: 0 }, { type: "stop", time: 1, value: 1 }],
  });
  for (const part of [
    prepareHumanPart({ tracks: [joint] }),
    prepareHumanPart({ drives: [{ prop: "door", articulation: "hinge", travel }] }),
  ]) {
    for (const [offset, scale] of [
      [2 ** 53, 1], [0, 1e100], [0, 1e-80], [0, 0], [0, -1], [NaN, 1], [0, Infinity],
    ] as const) {
      const refusal: ReturnType<typeof retimeHumanPart> = retimeHumanPart(part, { offset, scale, sourceEnd: 1, targetEnd: 1 });
      assert.ok(!refusal.success);
      assert.equal(refusal.value, null);
      assert.equal(refusal.errors[0]!.kind, "parameter");
    }
    const end: number = 2 ** 215;
    requireMotionValue(retimeHumanPart(part, { offset: 0, scale: end, sourceEnd: 1, targetEnd: end }));
  }
  // The two placed instants are finite but their difference overflows,
  // invalidating even a constant local polynomial evaluated at the end.
  const held: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "scalar",
    keys: [{ type: "stop", time: -1, value: 1 }, { type: "stop", time: 1, value: 1 }],
  });
  const shifted: ReturnType<typeof retimeHumanPart> = retimeHumanPart(
    prepareHumanPart({ drives: [{ prop: "door", articulation: "hinge", travel: held }] }),
    { offset: 0, scale: Number.MAX_VALUE, sourceEnd: 1, targetEnd: Number.MAX_VALUE },
  );
  assert.equal(shifted.success, false);
  assert.equal(shifted.value, null);
});

test("keeps the wrist on the arm's clock through a delayed and stretched contact", (): void => {
  const part = prepareHumanPart({
    tracks: [{
      ...preparedLimbTrack("rightArm", 0, 1),
      wrist: {
        times: [0, 1],
        width: 3,
        degree: 1,
        coefficients: [0, -40, 0, 20, 0, 0],
      },
    }],
  });
  const [arm] = requireMotionValue(retimeHumanPart(part, {
    offset: 3, scale: 2, sourceEnd: 1, targetEnd: 5,
  })).tracks;
  assert.ok(arm?.type === "limb" && arm.wrist !== undefined);
  assert.deepEqual(arm.wrist.times, arm.position.times);
  assert.deepEqual(prepareReadPreparedVector(arm.wrist)(4), { x: -20, y: 10, z: 0 });
});

test("moves prepared track times and refuses scaling a gravity launch", (): void => {
  const joint: IAutoMovieMotionHumanPreparedJoint = prepareHumanJointTrack({
    start: 0,
    end: 1,
    bone: "head",
    blend: "add",
    angles: [{ type: "stop", time: 0, value: { x: 10, y: 0, z: 0 } }],
  });
  const part: IAutoMovieMotionHumanPreparedPart = requireMotionValue(retimeHumanPart(
    prepareHumanPart({
      tracks: [joint],
      events: [{ name: "hit", time: 0.5 }],
      cues: [{ entity: "bob", name: "flinch", time: 0.5 }],
      weapons: [
        {
          id: "fist",
          bone: "rightHand",
          tip: { x: 0, y: 0, z: 0 },
          tail: { x: 0, y: 0.1, z: 0 },
          radius: 0.05,
          start: 0.25,
          end: 0.75,
          speed: 6,
        },
      ],
    }),
    { offset: 1, scale: 2, sourceEnd: 1, targetEnd: 4 },
  ));
  assert.deepEqual(
    [
      part.tracks[0]!.start,
      part.tracks[0]!.end,
      part.events[0]!.time,
      part.cues[0]!.time,
      part.weapons[0]!.start,
      part.weapons[0]!.end,
      part.weapons[0]!.speed,
    ],
    [1, 3, 2, 2, 1.5, 2.5, 3],
    "mapped",
  );

  const throwing: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    launches: [
      {
        prop: "ball",
        time: 0.5,
        point: { x: 0, y: 1.5, z: 0 },
        velocity: { x: 0, y: 2, z: 5 },
      },
    ],
  });
  const refused: ReturnType<typeof retimeHumanPart> = retimeHumanPart(throwing, {
    offset: 0, scale: 2, sourceEnd: 1, targetEnd: 2,
  });
  assert.ok(!refused.success, "scaled launch");
  assert.equal(refused.value, null);
  assert.equal(refused.errors[0]!.axis, "scale");
  assert.equal(
    requireMotionValue(retimeHumanPart(throwing, { offset: 1, scale: 1, sourceEnd: 1, targetEnd: 2 }))
      .launches[0]!.time,
    1.5,
    "moved launch",
  );
});
