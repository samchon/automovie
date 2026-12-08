import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import type { IPlannedWalk } from "../walk-footprints/IPlannedWalk";
import { planHumanWalk } from "../walk-footprints/planHumanWalk";
import { LEAST } from "./prepare-human-walk/LEAST";
import { prepareHumanWalkFootTracks } from "./prepareHumanWalkFootTracks";

describe("prepareHumanWalkFootTracks", async () => {
  // The taller canonical body at a fast pace takes the longest steps, so its
  // trailing foot, just off the floor, lies furthest behind the travelling hip.
  const body = await humanFixtureBody("m-average");

  test("keeps every swinging ankle within the leg's reach of the hip", () => {
    const { plan } = planHumanWalk(motionActionContext(body, {}, {}), {
      mode: "walk",
      speed: "fast",
      path: [{ x: 0, y: 0, z: 4 }],
    }) as IPlannedWalk;
    // The left hip over the plan's pelvis places, which the root reaches at
    // each landing, 3 cm below standing as a walking pelvis rides.
    const keys: readonly { time: number; z: number }[] = [
      { time: 0, z: 0 },
      ...plan.steps.map((step) => ({ time: step.lands, z: step.middle.z })),
    ];
    const hip = (t: number): IAutoMovieVector3 => {
      const i: number = Math.max(
        0,
        keys.findIndex((key) => key.time > t) - 1,
      );
      const a = keys[i]!;
      const b = keys[i + 1] ?? a;
      const u: number = b.time > a.time ? (t - a.time) / (b.time - a.time) : 0;
      return {
        x: body.measure.hipHalfWidth,
        y: body.measure.hipHeight - 0.03,
        z: a.z + (b.z - a.z) * Math.max(0, Math.min(1, u)),
      };
    };
    const tracks = prepareHumanWalkFootTracks(body, "left")(
      plan,
      hip,
      () => {
        throw new Error("a forward walk reads no swing pelvis");
      },
      0,
      plan.end,
    );
    const ankle: (t: number) => IAutoMovieVector3 = prepareReadPreparedVector(
      tracks.position,
    );
    const { thigh, shank } = body.measure;
    const reach: number = Math.sqrt(
      thigh ** 2 + shank ** 2 + 2 * thigh * shank * Math.cos((LEAST * Math.PI) / 180),
    );
    // Every knot the track is baked through inside a swing; the pelvis is
    // lowered against the curve between them.
    let checked: number = 0;
    for (const step of plan.steps.filter((s) => s.side === "left"))
      for (const t of tracks.position.times.filter(
        (t: number): boolean => t > step.lifts && t < step.lands,
      )) {
        const a: IAutoMovieVector3 = ankle(t);
        const h: IAutoMovieVector3 = hip(t);
        const apart: number = Math.hypot(a.x - h.x, a.y - h.y, a.z - h.z);
        assert.ok(apart <= reach + 1e-6, `t=${t.toFixed(3)}: ${apart} > ${reach}`);
        ++checked;
      }
    assert.ok(checked > 0);
  });
});
