import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";

import { humanTrunkPoseKneeInclineReach } from "./humanTrunkPoseKneeInclineReach";

test("scales the lumbar flexion limit to the whole spine by the lumbar and thoracic rhythm shares", () => {
  // Esola et al. (1996): lumbar 0.28 and thorax 0.08 of a forward bend.
  const lumbar: number = AutoMovieEngineDefaultHumanoidRom.spine!.flexion!.max;
  assert.ok(nclose(humanTrunkPoseKneeInclineReach(), (lumbar * 0.36) / 0.28, 1e-12));
});
