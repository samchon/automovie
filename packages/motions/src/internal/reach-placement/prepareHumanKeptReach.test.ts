import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { handover } from "../action-placement/prepare-pace-human-motion/handover";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareHumanKeptReach } from "./prepareHumanKeptReach";

test("only a pacing pass hands off an arm refused for speed", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // Compress an authored one-second reach into 40 ms. Shortening the span
  // alone also raises its allowed pace, leaving no forced speed refusal.
  const context: IAutoMovieMotionHumanActionContext = {
    ...motionActionContext(body, {}),
    tempo: 0.04,
  };
  const shoulder: IAutoMovieVector3 = body.poseResolution.resolveMap(
    context.entry.pose,
  )[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition;
  // The wrist cannot rise from rest to shoulder height in 40 ms.
  const target: IAutoMovieHumanLimbGoal = {
    point: { ...shoulder, y: shoulder.y - 0.15, z: shoulder.z + 0.4 },
    bend: { ...shoulder, y: shoulder.y - 0.3 },
    elbow: "strain",
    reach: "exact",
  };
  const aborted: unknown[] = [];
  const pacing: ReturnType<typeof handover> = handover(
    undefined, (_group: string, error: unknown, stretches?: boolean): void => {
      assert.equal(stretches, true);
      aborted.push(error);
    },
  );
  const settled: ReturnType<typeof handover> = handover(undefined);
  for (const pass of [undefined, settled, pacing]) {
    const result: ReturnType<typeof prepareHumanKeptReach> = prepareHumanKeptReach(
      pass === undefined ? context : { ...context, handover: pass },
      {
        side: "right",
        span: { start: 0, ready: 0.04, relax: 0.04, end: 0.04 },
        end: 0.04,
        keep: { subjects: [] },
        goal: (): IAutoMovieHumanLimbGoal => target,
      },
    );
    assert.equal(result.success, false);
    assert.equal(result.errors[0]?.axis, "duration");
    if (pass === pacing) assert.equal(aborted[0], result.errors[0]);
  }
  assert.equal(aborted.length, 1);
  assert.equal(settled.last.length, 0);
  assert.equal(pacing.last.length, 1);
});

test("a kept arm occupies one placement group across shuffled reads", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const shoulder: IAutoMovieVector3 = body.poseResolution.resolveMap(
    context.entry.pose,
  )[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition;
  let groups: number = 0;
  const handover: IAutoMovieMotionHumanActionContext.IHandover = {
    warm: [],
    last: [],
    next: (): number => groups++,
  };
  const display: ReturnType<typeof motionActionContext.prepareDisplay> =
    motionActionContext.prepareDisplay(body);
  // The second placement moves the goal by 5 cm. Reusing the first
  // trajectory would miss the new wrist point by ten site tolerances.
  for (const [ordinal, distance] of [0.4, 0.35, 0.4].entries()) {
    const point: IAutoMovieVector3 = {
      x: shoulder.x,
      y: shoulder.y - 0.15,
      z: shoulder.z + distance,
    };
    const goal: IAutoMovieHumanLimbGoal = {
      point,
      bend: { x: shoulder.x, y: shoulder.y - 0.3, z: shoulder.z },
      elbow: "strain",
      reach: "exact",
    };
    let observations: number = 0;
    const prepared: ReturnType<typeof prepareHumanKeptReach> = prepareHumanKeptReach(
      { ...context, handover, tempo: 2 },
      {
        side: "right",
        span: { start: 0, ready: 1, relax: 1.5, end: 2.5 },
        end: 2.5,
        keep: { subjects: [] },
        ...(ordinal === 2 ? { fixedGoal: true } : {}),
        goal: (): IAutoMovieHumanLimbGoal => {
          ++observations;
          return goal;
        },
      },
    );
    const track: NonNullable<typeof prepared.value> = requireMotionValue(prepared);
    const reads: number = observations;
    assert.ok(reads > 0);
    if (ordinal === 2) assert.equal(reads, 1);
    else assert.ok(reads > 1, "an unclassified goal still observes its different times");
    assert.equal(groups, ordinal + 1, "each arm needs its own placement group");
    for (const time of [1, 2.5, 0, 1.5, 1]) {
      const posture: ReturnType<typeof track.read> = track.read(time);
      if (time === 1 || time === 1.5) {
        const wrist: IAutoMovieVector3 =
          display(posture).bones[AutoMovieCoreBoneIndex.rightHand]!.worldPosition;
        assert.ok(
          AutoMovieCoreVector3.distance(wrist, point) <= AutoMovieCoreFilmTolerance.SITE,
          `the wrist keeps the ${distance} m target at ${time} s`,
        );
      }
    }
    assert.equal(groups, ordinal + 1, "reading the track never replans the arm");
    assert.equal(observations, reads, "sampling never observes the goal again");
  }
});
