import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBend,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
} from "../../index";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";

import { REVERSED } from "./REVERSED";
import { rest } from "./rest";
import { restGoal } from "./restGoal";
import { TOWARD_MINUS_X } from "./TOWARD_MINUS_X";
import { TOWARD_X } from "./TOWARD_X";

describe("restGoal", () => {
  const crossed: Record<AutoMovieHumanSide, IAutoMovieMotionHumanBend.ICrossedArm> = {
    left: {
      palm: { type: "site", site: "upperArmRight" },
      elbow: {
        type: "world",
        transform: { position: { x: -0.18, y: 1.12, z: 0.16 }, rotation: REVERSED },
      },
    },
    right: {
      palm: { type: "site", site: "upperArmLeft" },
      elbow: {
        type: "world",
        transform: { position: { x: 0.18, y: 1.14, z: 0.18 }, rotation: REVERSED },
      },
    },
  };

  async function measuredContext(): Promise<IAutoMovieMotionHumanActionContext> {
    const body = await humanFixtureBody("m-average");
    const base = motionActionContext(body, {});
    return {
      ...base,
      body: {
        ...base.body,
        measure: {
          ...base.body.measure,
          hipHeight: 0.92,
          waistHeight: 1.06,
        },
      },
    };
  }

  test("leaves a side hand unclaimed and routes pocket, clasp, and behind-head places", async () => {
    const context = await measuredContext();
    assert.equal(restGoal(context, "left", "side", "side", undefined), undefined);
    assert.deepEqual(restGoal(context, "right", "pocket", "side", undefined), {
      effector: { type: "hand", side: "right", surface: "palm" },
      target: { type: "site", site: "pocketFrontRight" },
    });
    assert.deepEqual(restGoal(context, "left", "claspedFront", "claspedFront", undefined), {
      effector: { type: "hand", side: "left", surface: "palm" },
      target: { type: "place", name: "clasp", side: "left" },
      align: "contact",
    });
    assert.deepEqual(restGoal(context, "right", "behindHead", "side", undefined), {
      effector: { type: "hand", side: "right", surface: "palm" },
      target: { type: "place", name: "behindHead", side: "right" },
      align: "contact",
    });
  });

  test("raises akimbo hands midway from hip to waist with mirrored crest rotations", async () => {
    const context = await measuredContext();
    const leftHip = restGoal(context, "left", "hip", "hip", undefined)!;
    const rightHip = restGoal(context, "right", "hip", "hip", undefined)!;
    assert.equal(leftHip.target.type, "offset");
    if (leftHip.target.type === "offset") {
      assert.deepEqual(leftHip.target.of, { type: "site", site: "hipLeft" });
      assert.ok(nclose(leftHip.target.transform.position.y, 0.07, 1e-12));
    }
    assert.deepEqual(leftHip.offset?.rotation, TOWARD_MINUS_X);
    assert.deepEqual(rightHip.offset?.rotation, TOWARD_X);
  });

  // The bake refused a wave entered from this rest: the next arm trajectory
  // read the akimbo hand inside the hips at its first instant. A hand laid on
  // the hip must lie on it, so the following action can start from it.
  for (const name of ["m-average", "f-small"] as const)
    // Skipped until #4994 fixes the motion it measures.
    test.skip(`lays an akimbo hand on the hip so a wave can start from it, ${name}`, async () => {
      const body = await humanFixtureBody(name);
      const chain = AutoMovieMotionHumanChain.subject("a")
        .play({ name: "rest", template: rest, params: { left: "hip", right: "hip", hold: 1.2 } })
        .play({ name: "gesture", template: AutoMovieMotionHumanEveryday.gesture, params: { kind: "wave" } });
      const performance: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
        seed: "akimbo-then-wave",
        performers: [{ subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0, proficiency: { type: "level", level: "trained" } }],
        props: [],
        composition: chain.node,
      });
      assert.deepEqual(
        performance.segments("a").map(({ name: action }) => action),
        ["rest", "gesture"],
      );
    });

  test("distinguishes parade rest, crossed arms, solo vs stacked chin rest, and opposite elbow support", async () => {
    const context = await measuredContext();
    const leftParade = restGoal(context, "left", "claspedBehind", "claspedBehind", undefined)!;
    const rightParade = restGoal(context, "right", "claspedBehind", "claspedBehind", undefined)!;
    assert.deepEqual(leftParade.effector, { type: "hand", side: "left", surface: "handBack" });
    assert.deepEqual(leftParade.target, { type: "site", site: "lowerBack" });
    assert.deepEqual(leftParade.offset?.rotation, TOWARD_MINUS_X);
    assert.deepEqual(rightParade.target, { type: "site", site: "palmLeft" });
    assert.deepEqual(rightParade.offset?.rotation, REVERSED);

    const crossedLeft = restGoal(context, "left", "crossed", "crossed", crossed)!;
    assert.deepEqual(crossedLeft.target, crossed.left.palm);

    const soloChin = restGoal(context, "right", "chinRest", "elbowSupport", undefined)!;
    const stackedChin = restGoal(context, "right", "chinRest", "chinRest", undefined)!;
    assert.deepEqual(soloChin.effector, { type: "hand", side: "right", surface: "fist" });
    assert.deepEqual(soloChin.target, { type: "site", site: "chin" });
    assert.deepEqual(stackedChin.target, { type: "place", name: "chinOnFists", side: "right" });

    const supportLeft = restGoal(context, "left", "elbowSupport", "chinRest", undefined)!;
    assert.deepEqual(supportLeft.target, { type: "site", site: "elbowRight" });
  });
});
