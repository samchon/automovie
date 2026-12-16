import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieMotionHumanPerformance } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareHumanPairAlignments } from "./prepareHumanPairAlignments";

async function pairInput(
  pair: IAutoMovieMotionHumanPerformance.IPairAlignment,
): Promise<IAutoMovieMotionHumanPerformance.IInput> {
  const body = await humanFixtureBody("m-average");
  return {
    seed: "pair",
    composition: { type: "parallel", parts: [] },
    performers: ["a", "b"].map((subject, i) => ({
      subject,
      body,
      proficiency: { type: "level", level: "trained" },
      at: { x: 3 * i, y: i, z: 4 * i },
      yaw: i === 0 ? 100 : -100,
    })),
    pairAlignments: [pair],
  };
}

test("the shortest turn sets the offset frame before the unequal floor split", async () => {
  const input = await pairInput({
    first: { subject: "a", rotation: 1, translation: 0.25 },
    second: { subject: "b", rotation: 1, translation: 0.75 },
    x: 0, z: 1, yaw: 180,
  });
  const result = requireMotionValue(prepareHumanPairAlignments(input));
  const [a, b] = result.performers;
  // Facing +X, the first root needs the second one metre east.
  assert.ok(nclose(a!.yaw, 90, 1e-12) && nclose(b!.yaw, -90, 1e-12));
  assert.ok(vclose(a!.at, { x: 0.5, y: 0, z: 1 }, 1e-12));
  assert.ok(vclose(b!.at, { x: 1.5, y: 1, z: 1 }, 1e-12));
  assert.ok(nclose(input.performers[0]!.yaw, 100, 1e-12));
});

test("invalid placement reports each independent axis and keeps the entered pair", async () => {
  const input = await pairInput({
    first: { subject: "a", rotation: 0, translation: NaN },
    second: { subject: "a", rotation: 0, translation: -1 },
    x: Infinity, z: 1, yaw: 180,
  });
  const result = prepareHumanPairAlignments(input);
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ axis }) => axis), [
    "pairAlignments[0].first.translation",
    "pairAlignments[0].second.subject",
    "pairAlignments[0].second.translation",
    "pairAlignments[0].rotation",
    "pairAlignments[0].x",
  ]);
  for (const [i, role] of result.value.performers.entries())
    assert.equal(role, input.performers[i]);
});
