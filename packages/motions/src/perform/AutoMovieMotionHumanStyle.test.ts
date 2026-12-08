import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCrouch,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanStyle,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanStyle,
} from "../index";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";

const BRISK: IAutoMovieMotionHumanStyle = {
  seed: "brisk",
  effort: { weight: 0.5 },
  intensity: 0.6,
  pace: 1.5,
  variation: 0.4,
};

describe("AutoMovieMotionHumanStyle.reaches", () => {
  test("fills each manner member an action admits and leaves unset", () => {
    assert.deepEqual(AutoMovieMotionHumanStyle.reaches("sit", {}, BRISK), [
      { type: "applied", preference: "effort" },
      { type: "applied", preference: "intensity" },
      { type: "applied", preference: "pace" },
      { type: "applied", preference: "variation" },
    ]);
  });

  test("an explicit manner member wins over the style", () => {
    assert.deepEqual(
      AutoMovieMotionHumanStyle.reaches(
        "sit",
        { manner: { effort: { weight: -1 }, pace: 0.8 } },
        BRISK,
      ),
      [
        { type: "inactive", preference: "effort", reason: "explicit" },
        { type: "applied", preference: "intensity" },
        { type: "inactive", preference: "pace", reason: "explicit" },
        { type: "applied", preference: "variation" },
      ],
    );
  });

  test("an action whose manner admits a member alone takes only that member", () => {
    // A gesture's own Effort takes the style's; its manner admits variation.
    assert.deepEqual(
      AutoMovieMotionHumanStyle.reaches("gesture", { kind: "wave" }, BRISK),
      [
        { type: "applied", preference: "effort" },
        { type: "inactive", preference: "intensity", reason: "unsupported" },
        { type: "inactive", preference: "pace", reason: "unsupported" },
        { type: "applied", preference: "variation" },
      ],
    );
  });

  test("an action with no manner and a name outside the vocabulary take none", () => {
    for (const family of ["look", "a-production-law"])
      assert.deepEqual(AutoMovieMotionHumanStyle.reaches(family, {}, BRISK), [
        { type: "inactive", preference: "effort", reason: "unsupported" },
        { type: "inactive", preference: "intensity", reason: "unsupported" },
        { type: "inactive", preference: "pace", reason: "unsupported" },
        { type: "inactive", preference: "variation", reason: "unsupported" },
      ]);
  });
});

describe("a performer's style in a performance", () => {
  let body: Promise<IAutoMovieMotionHumanBody> | undefined;
  async function take(
    style: IAutoMovieMotionHumanStyle | undefined,
    params: IAutoMovieMotionHumanCrouch.IParams,
    seed: string = "style",
  ): Promise<AutoMovieMotionHumanPerformance> {
    body ??= humanFixtureBody("m-average");
    const performer: IAutoMovieMotionHumanPerformer = {
      subject: "actor",
      body: await body,
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
      ...(style === undefined ? {} : { style }),
    };
    return new AutoMovieMotionHumanPerformance({
      seed,
      performers: [performer],
      composition: AutoMovieMotionHumanChain.subject("actor").play({
        name: "crouch",
        template: AutoMovieMotionHumanEveryday.crouch,
        params,
      }).node,
    });
  }
  function poses(take: AutoMovieMotionHumanPerformance): unknown[] {
    const pose = take.pose("actor");
    return Array.from({ length: 25 }, (_, k: number) =>
      pose((take.end * k) / 24),
    );
  }

  test("plays a style's manner as the same manner given on the action", async () => {
    const styled = await take({ pace: 1.5, intensity: 0.6 }, {});
    const given = await take(undefined, { manner: { pace: 1.5, intensity: 0.6 } });
    const plain = await take(undefined, {});
    assert.equal(styled.end, given.end);
    assert.deepEqual(poses(styled), poses(given));
    // A pace of 1.5 shortens every moving phase; the 1 s hold is kept.
    assert.ok(styled.end < plain.end);
  });

  test("an explicit manner member keeps precedence over the style", async () => {
    const styled = await take({ pace: 1.5 }, { manner: { pace: 0.8 } });
    const given = await take(undefined, { manner: { pace: 0.8 } });
    assert.equal(styled.end, given.end);
    assert.deepEqual(poses(styled), poses(given));
  });

  test("the same style and seed replay bit-identically", async () => {
    const first = await take(BRISK, {}, "replay");
    const second = await take(BRISK, {}, "replay");
    assert.equal(first.end, second.end);
    assert.deepEqual(poses(first), poses(second));
  });
});
