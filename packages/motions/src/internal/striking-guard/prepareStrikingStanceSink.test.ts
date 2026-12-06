import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareStrikingStanceSink } from "./prepareStrikingStanceSink";

describe("prepareStrikingStanceSink", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const sink = prepareStrikingStanceSink(body, 20);
  const leftHip = body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!;
  const rightHip = body.rest[AutoMovieEngineBoneIndex.rightUpperLeg]!;
  const ankleY: number = body.measure.ankleHeight;

  test("returns a non-positive pelvis drop that grows deeper as the stance widens", () => {
    const narrow = sink({ x: 0, y: 0, z: 0 }, 0, {
      left: { x: leftHip.x, y: ankleY, z: 0 },
      right: { x: rightHip.x, y: ankleY, z: 0 },
    });
    const wide = sink({ x: 0, y: 0, z: 0 }, 0, {
      left: { x: leftHip.x, y: ankleY, z: 0.35 },
      right: { x: rightHip.x, y: ankleY, z: -0.35 },
    });
    assert.ok(narrow <= 0);
    assert.ok(wide < narrow, `wide=${wide}, narrow=${narrow}`);
  });

  test("is invariant under simultaneous rigid translation and yaw rotation of root and ankles", () => {
    const a = sink({ x: 0, y: 0, z: 0 }, 0, {
      left: { x: leftHip.x, y: ankleY, z: 0.2 },
      right: { x: rightHip.x, y: ankleY, z: -0.2 },
    });
    // Translate by (3, 0, -2) and rotate +90 deg about +Y: (x, z) -> (z, -x).
    const b = sink({ x: 3, y: 0, z: -2 }, 90, {
      left: { x: 3 + 0.2, y: ankleY, z: -2 - leftHip.x },
      right: { x: 3 - 0.2, y: ankleY, z: -2 - rightHip.x },
    });
    assert.ok(Math.abs(a - b) < 1e-12, `a=${a}, b=${b}`);
  });
});
