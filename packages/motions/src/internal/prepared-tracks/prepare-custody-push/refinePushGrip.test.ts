import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type { IAutoMovieMotionHumanWork } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import type { IHumanLimbKey } from "../IHumanLimbKey";
import type { IContactKey } from "./IContactKey";
import { refinePushGrip } from "./refinePushGrip";

test("keep passing stops and fit only a missed interior site on the moving handle", async () => {
  const body = await humanFixtureBody("m-average");
  const { entry } = motionActionContext(body, {});
  const wrist = preparePoseBones(body, ["rightHand"])(entry.pose)[AutoMovieCoreBoneIndex.rightHand]!;
  const goal: IHumanLimbKey["goal"] = {
    reach: "exact",
    point: wrist.worldPosition,
    rotation: wrist.worldRotation,
    bend: { x: -0.3, y: 0, z: -0.3 },
    contact: { x: 0, y: 0, z: 0 },
  };
  function key(time: number, y: number): IContactKey {
    return {
      time, posture: entry.posture, pose: entry.pose,
      frame: { position: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
  }
  function reach(at: IContactKey): IHumanLimbKey {
    return { ...at, goal, type: "stop" };
  }
  const start: IContactKey = key(0, 0);
  const end: IContactKey = key(1, 0);
  let fits: number = 0;
  const inserted: number[] = [];
  function materialize(at: IContactKey): IHumanLimbKey {
    inserted.push(at.time);
    return reach(at);
  }
  function push(height: number): ReturnType<typeof refinePushGrip> {
    fits = 0;
    return refinePushGrip({
      start: 0, end: 1, body, limb: "rightArm", input: "carrier",
      keys: [reach(start), reach(end)],
      command: "unit",
      work: (work: IAutoMovieMotionHumanWork): void => {
        if (work.kind === "fit" && work.operation === "fitHumanLimb") ++fits;
      },
    }, {
      hand: "rightHand",
      keys: [start, key(0.5, height), end],
      point: wrist.worldPosition,
      rotation: wrist.worldRotation,
      contact: { x: 0, y: 0, z: 0 },
    }, 3, materialize);
  }
  assert.ok(push(0).success);
  assert.deepEqual(inserted, []);
  const stops: number = fits;
  // This handle leaves the entire reach envelope and returns before the stop.
  const missed: ReturnType<typeof push> = push(3);
  assert.ok(!missed.success);
  assert.equal(missed.errors[0]!.location?.filmTime, 3.5);
  assert.equal(fits, stops + 1);
  assert.deepEqual(inserted, [0.5]);

  // A cubic can leave and regain its site without changing either stop
  // or the midpoint. In the first half the wrist lifts 18.75 mm at 1/4.
  // The carrier itself never moves. Check the actual arm at the witness
  // and keep the new observation when the prescribed curve resists refit.
  const sampled: number[] = [];
  const excursionResult = refinePushGrip({
    start: 0, end: 1, body, limb: "rightArm", input: "carrier",
    keys: [reach(start), reach(end)], command: "unit",
    position: () => ({
      times: [0, 1], degree: 3, width: 3,
      coefficients: [
        wrist.worldPosition.x, 0, 0, 0,
        wrist.worldPosition.y, 0.2, -0.6, 0.4,
        wrist.worldPosition.z, 0, 0, 0,
      ],
    }),
  }, {
    hand: "rightHand", keys: [start, end],
    point: wrist.worldPosition, rotation: wrist.worldRotation,
    contact: { x: 0, y: 0, z: 0 },
    materialize: ({ time }) => key(time, 0),
  }, 3, reach, (time) => {
    sampled.push(time);
    return { success: true, value: key(time, 0) };
  });
  assert.ok(sampled.some((time) => time > 0 && time < 0.5));
  assert.ok(!excursionResult.success);
  assert.ok(excursionResult.errors.some((error) => error.kind === "reach" &&
    error.location?.filmTime === 3.25));

  // All three probes miss, but an excursion that rises and returns can be
  // held with a single fitted turning point. Recheck both halves of every
  // original miss, including those that did not become IK keys.
  // A plateau needs all tied peaks before the midpoint checks begin.
  for (const plateau of [false, true]) {
    fits = 0;
    const observed: number[] = [];
    function excursion(time: number): IContactKey {
      const u: number = plateau ? Math.min(2 * time, 0.5, 2 * (1 - time)) : time;
      return key(time, 0.025 * Math.sin(Math.PI * u) ** 2);
    }
    function retain(at: IContactKey): IHumanLimbKey {
      return { ...reach(at), retainFittedWrist: true };
    }
    const raised: ReturnType<typeof refinePushGrip> = refinePushGrip({
      start: 0, end: 1, body, limb: "rightArm", input: "carrier",
      keys: [retain(start), retain(end)], command: "unit",
      work: (work: IAutoMovieMotionHumanWork): void => {
        if (work.kind === "fit" && work.operation === "fitHumanLimb") ++fits;
      },
    }, {
      hand: "rightHand",
      keys: [start, excursion(0.25), excursion(0.5), excursion(0.75), end],
      point: wrist.worldPosition, rotation: wrist.worldRotation,
      contact: { x: 0, y: 0, z: 0 },
    }, 3, retain, (time: number) => {
      assert.equal(fits, plateau ? 5 : 3);
      observed.push(time);
      const { frame, posture }: IContactKey = excursion(time);
      return { success: true, value: { time, frame, posture } };
    });
    assert.ok(raised.success);
    assert.deepEqual(observed, [0.125, 0.375, 0.625, 0.875]);
    assert.equal(fits, plateau ? 5 : 3);
  }
});
