import { vclose } from "@automovie/config";
import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { peaked } from "./peaked";
import { prepareStrikePosition } from "./prepareStrikePosition";

test("adjacent spans sample each boundary once and retain the moving endpoint", (): void => {
  const keys: IHumanLimbKey[] = [0, 0.25, 0.5, 0.75, 1].map((time: number): IHumanLimbKey => ({
    type: "pass",
    time,
    pose: { skeleton: "leg", root: null, joints: [] },
    goal: {
      point: { x: time, y: 1, z: 0 },
      bend: { x: time, y: 1.5, z: 0.25 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  }));
  const chamber: number[] = [];
  const drive: number[] = [];
  const read: ReturnType<typeof prepareReadPreparedVector> = prepareReadPreparedVector(prepareStrikePosition(keys, {
    windup: 0, time: 0.5, through: 1,
    direction: { x: 1, y: 0, z: 0 },
    profile: {
      before: 0.5, after: 0.5, degree: 5, acceleration: 0,
      along(t: number): number {
        drive.push(t);
        return t;
      },
    },
    chamber(t: number): IAutoMovieVector3 {
      chamber.push(t);
      return { x: t - 0.5, y: 0, z: 0 };
    },
  }));
  for (const t of [0.75, 0.125, 0.5, 0.625, 0.25])
    assert.ok(vclose(read(t), { x: t, y: 1, z: 0 }, 1e-12));
  for (const calls of [chamber, drive]) {
    assert.equal(calls.length, 11);
    assert.equal(calls.filter((t: number): boolean => t === 0.25).length, 1);
  }
});

test("the midpoint of a moving shin crosses the mark at the drive velocity on both spans", () => {
  const knee = (t: number): IAutoMovieVector3 => ({ x: t, y: 1, z: 2 * t });
  const keys: IHumanLimbKey[] = [0, 0.2, 0.5].map((time): IHumanLimbKey => ({
    type: time === 0.2 ? "pass" : "stop",
    time,
    pose: { skeleton: "leg", root: null, joints: [] },
    goal: {
      point: { x: 0.4 - time, y: 0.6, z: 6 * time - 0.8 },
      bend: knee(time),
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  }));
  const read = prepareReadPreparedVector(prepareStrikePosition(keys, {
    windup: 0, time: 0.2, through: 0.5,
    direction: { x: 0, y: 0, z: 1 },
    profile: peaked(4, 0.2, 0.6),
    shin: { share: 0.5, speed: 4 },
  }));
  const mark: IAutoMovieVector3 = { x: 0.2, y: 0.8, z: 0.4 };
  for (const h of [1e-6, -1e-6]) {
    const at: number = 0.2 + h;
    const point: IAutoMovieVector3 = AutoMovieCoreVector3.prepareLerp(knee(at), read(at))(0.5);
    const velocity: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      AutoMovieCoreVector3.subtract(point, mark), 1 / h,
    );
    assert.ok(vclose(velocity, { x: 0, y: 0, z: 4 }, 1e-6));
  }
});
