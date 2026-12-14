import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHipJoints } from "../../rider-placement/equestrian/prepareHipJoints";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { preparePelvis } from "./preparePelvis";

test("the hip above the striking heel leads the opposite hip", async (): Promise<void> => {
  const hips: ReturnType<typeof prepareHipJoints> =
    prepareHipJoints(await humanFixtureBody("m-average"));
  const pelvis: ReturnType<typeof preparePelvis> =
    preparePelvis({ phase: (t: number): number => t, amount: (): number => 1 });
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const heading: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  // In a forward stride, left heel strike is a quarter cycle in,
  // right heel strike half a cycle later. The rig faces world +Z.
  const left: ReturnType<typeof hips> = hips(origin, heading, pelvis(0.25));
  const right: ReturnType<typeof hips> = hips(origin, heading, pelvis(0.75));
  assert.ok(left.left.z > left.right.z, JSON.stringify(left));
  assert.ok(right.right.z > right.left.z, JSON.stringify(right));
});
