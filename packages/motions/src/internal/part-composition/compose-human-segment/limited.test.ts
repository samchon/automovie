import type { IAutoMovieMotionHumanLimits } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanBody } from "../../../body/AutoMovieMotionHumanBody";
import { limited } from "./limited";

const KNEE: IAutoMovieMotionHumanLimits.IJoint = {
  flexion: { minimum: 0, maximum: 60 },
  abduction: { minimum: -5, maximum: 5 },
  twist: { minimum: -10, maximum: 10 },
};

const TIGHT: IAutoMovieMotionHumanLimits.IJoint = {
  flexion: { minimum: 10, maximum: 90 },
  abduction: { minimum: -2, maximum: 8 },
  twist: { minimum: -20, maximum: 4 },
};

test("limited", async (t) => {
  const body = await humanFixtureBody("m-average");

  await t.test("fits an unlimited action on its own body from its start", () => {
    const pieces = limited(body, { limits: [], end: 2 });
    assert.equal(pieces.length, 1);
    assert.equal(pieces[0]!.time, 0);
    assert.equal(pieces[0]!.body, body);
  });

  await t.test("narrows the body while a limit covers a second and frees it after", () => {
    const pieces = limited(body, {
      limits: [{ start: 0.5, end: 1, joints: { leftLowerLeg: KNEE } }],
      end: 2,
    });
    assert.deepEqual(
      pieces.map(({ time }) => time),
      [0, 0.5, 1],
    );
    assert.equal(pieces[0]!.body, body);
    assert.deepEqual(
      pieces[1]!.body.skeleton.bones,
      AutoMovieMotionHumanBody.narrow(body, { leftLowerLeg: KNEE }).skeleton.bones,
    );
    assert.equal(pieces[2]!.body, body);
  });

  await t.test("holds a limit that runs to the action's end past it", () => {
    const pieces = limited(body, {
      limits: [{ start: 0.5, end: 2, joints: { leftLowerLeg: KNEE } }],
      end: 2,
    });
    assert.deepEqual(
      pieces.map(({ time }) => time),
      [0, 0.5],
    );
    assert.notEqual(pieces[1]!.body, body);
  });

  await t.test("intersects overlapping limits of one joint", () => {
    const pieces = limited(body, {
      limits: [
        { start: 0, end: 1.5, joints: { leftLowerLeg: KNEE } },
        { start: 0.5, end: 1, joints: { leftLowerLeg: TIGHT } },
      ],
      end: 2,
    });
    assert.deepEqual(
      pieces.map(({ time }) => time),
      [0, 0.5, 1, 1.5],
    );
    assert.deepEqual(
      pieces[1]!.body.skeleton.bones,
      AutoMovieMotionHumanBody.narrow(body, {
        leftLowerLeg: {
          flexion: { minimum: 10, maximum: 60 },
          abduction: { minimum: -2, maximum: 5 },
          twist: { minimum: -10, maximum: 4 },
        },
      }).skeleton.bones,
    );
    assert.deepEqual(
      pieces[2]!.body.skeleton.bones,
      AutoMovieMotionHumanBody.narrow(body, { leftLowerLeg: KNEE }).skeleton.bones,
    );
    assert.equal(pieces[3]!.body, body);
  });
});
