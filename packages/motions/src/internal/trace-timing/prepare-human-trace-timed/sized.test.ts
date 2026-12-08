import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { sized } from "./sized";

describe("prepare-human-trace-timed/sized", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});

  test("keeps scale 1 without variation for a site-sized circle", () => {
    const out = sized(
      context,
      {
        type: "circle",
        radius: { site: { type: "site", entity: "pot", site: "rim" }, measure: "radius" },
        turns: 1,
      },
      1.2,
    );
    assert.equal(out.scale, 1);
    assert.deepEqual(out.extremes, [1]);
    assert.equal(out.use, undefined);
  });

  test("caps the scale envelope by room so the upper extreme never exceeds room", () => {
    const room: number = 1.05;
    const out = sized(
      context,
      { type: "circle", radius: 0.1, turns: 1 },
      room,
    );
    assert.equal(out.extremes.length, 2);
    const [low, high] = out.extremes as [number, number];
    assert.ok(high <= room + 1e-12, `high=${high} > room=${room}`);
    assert.ok(Math.abs((low + high) / 2 - 1) < 1e-12);
    assert.ok(out.scale >= low - 1e-12 && out.scale <= high + 1e-12);
    assert.equal(out.use?.value, out.scale);
  });
});
