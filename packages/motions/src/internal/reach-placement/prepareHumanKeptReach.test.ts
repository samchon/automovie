import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareHumanKeptReach } from "./prepareHumanKeptReach";

test("a kept arm occupies one placement group across shuffled reads", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const shoulder: IAutoMovieVector3 = body.poseResolution.resolveMap(
    context.entry.pose,
  )[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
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
          display(posture).bones[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
        assert.ok(
          AutoMovieEngineVector3.distance(wrist, point) <= AutoMovieEngineFilmTolerance.SITE,
          `the wrist keeps the ${distance} m target at ${time} s`,
        );
      }
    }
    assert.equal(groups, ordinal + 1, "reading the track never replans the arm");
    assert.equal(observations, reads, "sampling never observes the goal again");
  }
});
