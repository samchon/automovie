import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanEvaluator } from "../../primitives/human/perform/AutoMovieMotionHumanEvaluator";
import { AutoMovieMotionHumanPosture } from "../../primitives/human/posture/AutoMovieMotionHumanPosture";
import { prepareFrame } from "../hand-placement/human-hand/prepareFrame";
import { reachArm } from "./reachArm";

/** How near the palm lands, metres. */
const NEAR: number = 0.01;

/** A world target at a point, unturned. */
function world(point: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: { position: point, rotation: AutoMovieCoreQuaternion.identity() },
  };
}

/**
 * A reach whose upright lowering is deeper than the planted feet allow,
 * through the arm's recourse.
 *
 * Scenarios:
 *
 * 1. A ladder naming the lowering before the lean sinks the hips to the depth
 *    the lowering alone is refused past, and no deeper, inclining the trunk
 *    enough to bring the palm onto the goal with the soles still in place.
 * 2. A ladder naming the lean first keeps the lean, the hips unsunk.
 * 3. A goal no inclination of that crouch brings within the arm falls through
 *    to the lean, whose result the ladder returns unchanged.
 */
describe("prepareReachPitchedLower", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const phases: IAutoMovieMotionHumanPhases = requireMotionValue(AutoMovieMotionHumanPhases.of(context, {
    approach: 0.6,
    hold: 0.5,
    release: 0.6,
  }));
  const shoulder: IAutoMovieVector3 = body.poseResolution
    .prepareBones(["rightUpperArm"])
    .map(context.entry.pose)[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition;
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "hand", side: "right" },
    target: world({ x: shoulder.x, y: shoulder.y - 0.3, z: shoulder.z + 0.45 }),
    align: "contact",
  };
  const base = AutoMovieMotionHumanBase.entered(context, { phases });
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const hips = body.poseResolution.prepareBones(["hips"]);
  const standing: IAutoMovieResolvedBones = body.poseResolution.resolveMap(context.entry.pose);
  const hipHeight: number = hips.map(context.entry.pose)[AutoMovieCoreBoneIndex.hips]!.worldPosition.y;

  /** The arm reaching `point` from contact to release over a ladder. */
  function arm(
    point: IAutoMovieVector3,
    recourse: IAutoMovieMotionHumanReach.IArm<string>["recourse"],
  ): ReturnType<typeof reachArm> {
    return reachArm(context, {
      phases,
      side: "right",
      start: "start",
      back: "end",
      stages: [{ type: "goal", goal: { ...goal, target: world(point) }, start: "contact", end: "release" }],
      recourse,
    });
  }

  /** The resolved bones of a composed act of the part at contact. */
  function contact(part: IAutoMovieMotionHumanPreparedPart): IAutoMovieResolvedBones {
    const read = AutoMovieMotionHumanEvaluator.prepareRead(
      body,
      requireMotionValue(AutoMovieMotionHumanAuthoring.prepareResult(context, { phases, base, parts: [part] })),
    );
    return body.poseResolution.resolveMap(
      display(read(phases.time("contact"), [], undefined, context.entry.posture)),
    );
  }

  /** How far the hips sank at contact, metres. */
  function sunk(bones: IAutoMovieResolvedBones): number {
    return hipHeight - bones[AutoMovieCoreBoneIndex.hips]!.worldPosition.y;
  }

  // 0.45 m ahead of the shoulder, low enough that only a 25 cm upright crouch
  // would bring it within reach, past the planted ankles' dorsiflexion.
  const reach: number = requireMotionValue(AutoMovieMotionHumanReach.prepareMeasure(context, {
    limb: "rightArm",
    side: "right",
    target: goal.target,
    effector: goal.effector,
  })(0)).reach;
  const low: IAutoMovieVector3 = {
    x: shoulder.x,
    y: shoulder.y - 0.25 - Math.sqrt(reach * reach - 0.45 * 0.45),
    z: shoulder.z + 0.45,
  };

  test("sinks the hips as far as the planted feet allow and inclines the trunk to bring the goal within the arm", () => {
    const refusal: ReturnType<typeof readMotionFinding> = readMotionFinding(arm(low, ["lower"]));
    const allowed: RegExpMatchArray | null = refusal.reason.match(/past the (\d+) mm the planted (left|right) ankle allows/);
    assert.ok(allowed !== null, refusal.reason);
    const room: number = Number(allowed[1]) / 1000;
    const bones: IAutoMovieResolvedBones = contact(requireMotionValue(arm(low, ["lower", "lean"])));
    // The reported room is rounded to the millimetre.
    const depth: number = sunk(bones);
    assert.ok(
      Math.abs(depth - room) <= 0.0005 + AutoMovieCoreFilmTolerance.REFINEMENT,
      `the hips sank ${depth} m against the ${room} m the ankle allows`,
    );
    const palm: number = AutoMovieCoreVector3.distance(prepareFrame(body, "right", "palm", "relaxed")(bones).point, low);
    assert.ok(palm < NEAR, `the palm missed by ${palm} m`);
    for (const side of ["left", "right"] as const) {
      const soles: ReturnType<typeof AutoMovieMotionHumanFoot.prepareDisplayedSockets> =
        AutoMovieMotionHumanFoot.prepareDisplayedSockets(body, side);
      const before: ReturnType<typeof soles> = soles(standing);
      for (const [i, socket] of soles(bones).entries()) {
        const moved: number = AutoMovieCoreVector3.distance(socket.point, before[i]!.point);
        assert.ok(moved <= AutoMovieCoreFilmTolerance.REFINEMENT, `the ${side} ${socket.socket} moved ${moved} m`);
      }
    }
  });

  test("keeps the lean a ladder names first", () => {
    const bones: IAutoMovieResolvedBones = contact(requireMotionValue(arm(low, ["lean", "lower"])));
    const depth: number = sunk(bones);
    assert.ok(Math.abs(depth) <= AutoMovieCoreFilmTolerance.REFINEMENT, `the hips sank ${depth} m`);
    const palm: number = AutoMovieCoreVector3.distance(prepareFrame(body, "right", "palm", "relaxed")(bones).point, low);
    assert.ok(palm < NEAR, `the palm missed by ${palm} m`);
  });

  test("falls through to the lean when no inclination of the crouch brings the goal within the arm", () => {
    const floor: IAutoMovieVector3 = { x: shoulder.x, y: shoulder.y - 1.2, z: shoulder.z + 0.1 };
    assert.deepEqual(arm(floor, ["lower", "lean"]), arm(floor, ["lean"]));
  });
});
