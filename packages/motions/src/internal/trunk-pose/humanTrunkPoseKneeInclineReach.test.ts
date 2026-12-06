import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanTrunkPoseKneeInclineReach } from "./humanTrunkPoseKneeInclineReach";

test("scales the lumbar flexion limit to the whole spine by the lumbar and thoracic rhythm shares", () => {
  // Esola et al. (1996): lumbar 0.28 and thorax 0.08 of a forward bend.
  const lumbar: number = AutoMovieEngineDefaultHumanoidRom.spine!.flexion!.max;
  assert.ok(nclose(humanTrunkPoseKneeInclineReach(), (lumbar * 0.36) / 0.28, 1e-12));
});
