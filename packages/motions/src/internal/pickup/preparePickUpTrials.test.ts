import { nclose } from "@automovie/config";
import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { preparedMotion } from "../test/motions/preparedMotion";
import { preparePickUpTrials } from "./preparePickUpTrials";

test("one pickup repair binds each unchanged joint once across arm trials", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const hand: IAutoMovieVector3 =
    preparePoseBones(body)(context.entry.pose)[AutoMovieCoreBoneIndex.leftHand]!.worldPosition;
  const base: IAutoMovieMotionHumanPreparedPart = preparedMotion.part();
  const zero: IAutoMovieMotionHumanPreparedCurve = { times: [0], degree: 0, width: 1, coefficients: [0] };
  const arm: IAutoMovieMotionHumanPreparedLimb = {
    type: "limb", limb: "leftArm", start: 0.25, end: 1, swivel: zero, twist: zero,
    position: { ...zero, width: 3, coefficients: [hand.x, hand.y, hand.z] },
    rotation: { ...zero, width: 4, coefficients: [0, 0, 0], origins: [0, 0, 0, 1] },
    wrist: { ...zero, width: 3, coefficients: [0, 0, 0] },
  };
  const moved: IAutoMovieMotionHumanPreparedLimb = {
    ...arm, wrist: { ...zero, width: 3, coefficients: [10, 0, 0] },
  };
  let bindings: number = 0;
  let headReads: number = 0;
  let fingerReads: number = 0;
  function joint(bone: AutoMovieHumanoidBone, count: boolean): IAutoMovieMotionHumanPreparedJoint {
    const curve: IAutoMovieMotionHumanPreparedCurve = { ...zero, width: 3, coefficients: [5, 0, 0] };
    if (count)
      Object.defineProperty(curve.coefficients, 0, {
        get(): number {
          if (bone === "head") ++headReads;
          else ++fingerReads;
          return 5;
        },
      });
    return {
      type: "joint", start: 0, end: 1, bone, blend: "replace",
      get angles(): IAutoMovieMotionHumanPreparedCurve {
        if (count) ++bindings;
        return curve;
      },
    };
  }
  function grip(trial: IAutoMovieMotionHumanPreparedLimb, count: boolean): IAutoMovieMotionHumanPreparedPart {
    return preparedMotion.part({ tracks: [joint("head", count), trial, joint("leftIndexProximal", count)] });
  }
  const trials: ReturnType<typeof preparePickUpTrials> = preparePickUpTrials(context, base, grip(arm, true), arm, 1);
  assert.ok(trials);
  const { bind, probe } = trials;
  assert.equal(bindings, 2);
  const first: ReturnType<typeof bind> = bind(arm);
  const second: ReturnType<typeof bind> = bind(moved);
  for (const read of [second, first, second])
    for (const time of [0.25, 1, 0.5, 0.25])
      assert.ok(nclose(read(time, true).value.joints.leftHand?.[0] ?? 0, read === first ? 0 : 10, 0));
  assert.equal(headReads, 3);
  assert.equal(fingerReads, 0);
  const covered: ReturnType<typeof preparePickUpTrials> = preparePickUpTrials(
    context, base, preparedMotion.part({ tracks: [arm, joint("leftHand", false)] }), arm, 1,
  );
  assert.ok(covered);
  assert.ok(nclose(covered.bind(moved)(0.5, true).value.joints.leftHand![0], 5, 0));
  for (const read of [second, first, second, second, first]) {
    const reference: ReturnType<typeof prepareHumanBeneathObservation> = prepareHumanBeneathObservation(
      { ...context, beneath: [base, grip(read === first ? arm : moved, false)] }, 1,
    );
    for (const time of [1, 0.5, 0, 0.25, 0.5]) {
      const expected: ReturnType<typeof reference> = reference(time);
      assert.ok(expected.success);
      const actual: IAutoMovieMotionHumanPosture = read(time).value;
      const reduced: IAutoMovieMotionHumanPosture = read(time, true).value;
      for (const bone of ["head", "leftUpperArm", "leftLowerArm", "leftHand", "leftIndexProximal"] as const)
        for (let axis: number = 0; axis < 3; ++axis) {
          const a: number = actual.joints[bone]?.[axis] ?? 0;
          const b: number = expected.value.joints[bone]?.[axis] ?? 0;
          assert.ok(nclose(a, b, 0) && Object.is(a, b));
          if (bone === "leftUpperArm" || bone === "leftLowerArm" || bone === "leftHand") {
            const c: number = reduced.joints[bone]?.[axis] ?? 0;
            assert.ok(nclose(c, b, 0) && Object.is(c, b));
          }
        }
    }
  }
  assert.ok(nclose(first(0.5).value.joints.leftHand?.[0] ?? 0, 0, 0));
  assert.ok(nclose(second(0.5).value.joints.leftHand![0], 10, 0));
  let setups: number = 0;
  let reads: number = 0;
  const position: IAutoMovieMotionHumanPreparedCurve = {
    ...arm.position,
    coefficients: [hand.x, hand.y, hand.z],
  };
  Object.defineProperty(position.coefficients, 0, {
    get(): number {
      ++reads;
      return hand.x;
    },
  });
  const candidate: IAutoMovieMotionHumanPreparedLimb = {
    ...moved,
    get position(): IAutoMovieMotionHumanPreparedCurve {
      ++setups;
      return position;
    },
  };
  for (const time of [0.5, 1, 0.5, 0.25, 1])
    assert.ok(nclose(probe(candidate)(time).value.joints.leftHand![0], 10, 0));
  assert.equal(setups, 1);
  assert.equal(reads, 3);
  assert.ok(nclose(probe(arm)(0.5).value.joints.leftHand?.[0] ?? 0, 0, 0));
  assert.ok(nclose(probe(candidate)(0.5).value.joints.leftHand![0], 10, 0));
  assert.equal(setups, 2);
  assert.equal(reads, 4);
  const rates: ReturnType<typeof probe> = probe(moved);
  assert.ok(nclose(rates(0.5, true).value.joints.leftHand![0], 10, 0));
  assert.ok(nclose(rates(0.5).value.joints.leftIndexProximal![0], 5, 0));
  assert.equal(bindings, 2);
});
