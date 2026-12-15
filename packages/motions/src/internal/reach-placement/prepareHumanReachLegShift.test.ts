import { vclose } from "@automovie/config";
import { AutoMovieCoreBoneIndex, AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanFoot, AutoMovieMotionHumanPhases, AutoMovieMotionHumanPosture } from "../../index";
import { reachLeg } from "../reach/reachLeg";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareAutomaticLegBase } from "./prepareAutomaticLegBase";

test("automatic placement preserves the turned support rather than its entry ankle", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const phases: NonNullable<ReturnType<typeof AutoMovieMotionHumanPhases.of<never>>["value"]> =
    requireMotionValue(AutoMovieMotionHumanPhases.of(context, { approach: 1, hold: 0.5, release: 1 }));
  const pivot: IAutoMovieMotionHumanPreparedPart = requireMotionValue(AutoMovieMotionHumanFoot.pivot(context, {
    phases, side: "left", point: "ball", yaw: 15, heel: 10, start: "start", end: "contact", back: "end",
  }));
  const fixed: IAutoMovieMotionHumanActionContext = { ...context, beneath: [pivot] };
  const time: number = phases.time("contact");
  const base: IAutoMovieMotionHumanPosture = requireMotionValue(prepareHumanBeneathObservation(fixed)(time));
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const before: IAutoMovieResolvedBones = body.poseResolution.resolveMap(display(base));
  const hip: IAutoMovieVector3 = before[AutoMovieCoreBoneIndex.rightUpperLeg]!.worldPosition;
  const ankle: IAutoMovieVector3 = before[AutoMovieCoreBoneIndex.leftFoot]!.worldPosition;
  assert.ok(!vclose(ankle, context.entry.feet.left.ankle, AutoMovieCoreFilmTolerance.SITE));
  const mark: IAutoMovieVector3 = { ...hip, z: hip.z + body.measure.thigh + body.measure.shank / 2 + 0.01 };
  function place(input: IAutoMovieMotionHumanActionContext): ReturnType<typeof prepareAutomaticLegBase> {
    return prepareAutomaticLegBase(input, "right", base, mark, 0.5, 0.005, 0, time, phases.end);
  }
  assert.equal(place(fixed), undefined);
  const enabled: IAutoMovieMotionHumanActionContext & { automaticLegBase: "right" } =
    { ...fixed, automaticLegBase: "right" };
  const placed: ReturnType<typeof place> = place(enabled);
  assert.ok(placed);
  assert.equal(placed.part.tracks.length, 1);
  assert.equal(placed.part.tracks[0]!.type, "root");
  assert.ok(vclose(placed.posture.root, { ...base.root, z: base.root.z + 0.015 }, 1e-10));
  const after: IAutoMovieResolvedBones = body.poseResolution.resolveMap(display(placed.posture));
  assert.ok(vclose(after[AutoMovieCoreBoneIndex.leftFoot]!.worldPosition, ankle, AutoMovieCoreFilmTolerance.REFINEMENT));
});

test("only an enabled level shift can bring the shin midpoint into reach", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const phases: NonNullable<ReturnType<typeof AutoMovieMotionHumanPhases.of<never>>["value"]> =
    requireMotionValue(AutoMovieMotionHumanPhases.of(context, { approach: 1, hold: 0.5, release: 1 }));
  const hip: IAutoMovieVector3 =
    body.poseResolution.resolveMap(context.entry.pose)[AutoMovieCoreBoneIndex.rightUpperLeg]!.worldPosition;
  const radius: number = body.measure.thigh + body.measure.shank / 2;
  const excess: number = 0.02;
  const mark: IAutoMovieVector3 = { ...hip, z: hip.z + radius + excess };
  function plan(position: IAutoMovieVector3, shift?: boolean): ReturnType<typeof reachLeg> {
    return reachLeg(context, {
      side: "right",
      phases,
      ...(shift === undefined ? {} : { shift }),
      stages: [{
        type: "goal",
        start: "contact",
        end: "release",
        touch: true,
        goal: {
          effector: { type: "shin", side: "right", at: 0.5 },
          target: { type: "world", transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        },
      }],
      back: "end",
    });
  }
  for (const fixed of [plan(mark), plan(mark, false)]) {
    assert.ok(!fixed.success);
    assert.equal(fixed.errors[0]!.axis, "goal.effector.shin");
  }
  const impossible: ReturnType<typeof reachLeg> = plan({ ...mark, y: hip.y + radius + 0.01 }, true);
  assert.ok(!impossible.success);
  assert.equal(impossible.errors[0]!.axis, "shift");
  const part: IAutoMovieMotionHumanPreparedPart = requireMotionValue(plan(mark, true));
  const observe: ReturnType<typeof prepareHumanBeneathObservation> =
    prepareHumanBeneathObservation({ ...context, beneath: [part] });
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const root: IAutoMovieVector3 = context.entry.posture.root;
  for (const time of [phases.time("contact"), phases.time("release")]) {
    const posture: IAutoMovieMotionHumanPosture = requireMotionValue(observe(time));
    // The mark is level with the hip. The minimum translation is the
    // excess plus the same refinement reserve as an ankle reach.
    assert.ok(vclose(posture.root, {
      ...root, z: root.z + excess + AutoMovieCoreFilmTolerance.REFINEMENT,
    }, 1e-10));
    const shown: IAutoMovieResolvedBones = body.poseResolution.resolveMap(display(posture));
    const knee: IAutoMovieVector3 = shown[AutoMovieCoreBoneIndex.rightLowerLeg]!.worldPosition;
    const ankle: IAutoMovieVector3 = shown[AutoMovieCoreBoneIndex.rightFoot]!.worldPosition;
    assert.ok(vclose({
      x: (knee.x + ankle.x) / 2,
      y: (knee.y + ankle.y) / 2,
      z: (knee.z + ankle.z) / 2,
    }, mark, AutoMovieCoreFilmTolerance.SITE));
    assert.ok(vclose(
      shown[AutoMovieCoreBoneIndex.leftFoot]!.worldPosition,
      context.entry.feet.left.ankle,
      AutoMovieCoreFilmTolerance.REFINEMENT,
    ));
  }
});
