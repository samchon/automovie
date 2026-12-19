import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBrace,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanEveryday,
} from "../../../index";

let body: IAutoMovieMotionHumanBody;

beforeAll(async (): Promise<void> => {
  body = await humanFixtureBody("m-average");
});

describe("AutoMovieMotionHumanEvaluator.prepareSample", (): void => {
  test("returns the posture and closed goals of a prepared motion at an action second", (): void => {
    const context = motionActionContext<IAutoMovieMotionHumanBrace.IParams>(body, {
      kind: "push",
      hold: 1,
      target: {
        kind: "point",
        at: { x: 0, y: 1.2, z: 2 },
        frame: "world",
      },
    });
    const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanEveryday.brace(context),
    );
    const sample = AutoMovieMotionHumanEvaluator.prepareSample(body, motion, true);
    const first = sample(0.2, []);
    const posture: IAutoMovieMotionHumanPosture = first.posture;
    assert.ok(Number.isFinite(posture.root.x));
    assert.ok(Object.keys(posture.joints).length > 0);
    assert.ok(first.closed.length >= 1);
    const closed = first.closed[0]!;
    assert.equal(closed.slot, 0);
    assert.ok(Object.keys(closed.goals).length > 0);
    assert.ok(closed.plants !== undefined);
    assert.ok(closed.seeds !== undefined);
    assert.equal(closed.weight, 1);
    assert.deepEqual(sample(0.2, []), first);

    const moving = AutoMovieMotionHumanEvaluator.prepareSample(body, motion, false);
    assert.deepEqual(moving(0.2, []).posture, posture);
    assert.deepEqual(
      moving(0.2, []).closed.map(({ slot, weight }) => ({ slot, weight })),
      first.closed.map(({ slot, weight }) => ({ slot, weight })),
    );
  });
});
