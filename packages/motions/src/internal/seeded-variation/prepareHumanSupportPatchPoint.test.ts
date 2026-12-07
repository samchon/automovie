import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieResolvedBone } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanSupportPatchPoint } from "./prepareHumanSupportPatchPoint";

describe("prepareHumanSupportPatchPoint", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("transforms the contact's surface region point through its bone's world frame", () => {
    const surface = body.surfaces.regions.soleLeft;
    const read = prepareHumanSupportPatchPoint(body, {
      part: "leftFoot",
      kind: "plant",
      start: 0,
      end: 1,
      support: { kind: "ground" },
    });
    const h: number = Math.SQRT1_2;
    // Quarter turn about +Y maps (x, y, z) -> (z, y, -x).
    const bones: IAutoMovieResolvedBone[] = [];
    bones[AutoMovieEngineBoneIndex[surface.bone]] = {
      bone: surface.bone,
      localRotation: { x: 0, y: h, z: 0, w: h },
      worldRotation: { x: 0, y: h, z: 0, w: h },
      worldPosition: { x: 1, y: 0.2, z: -2 },
    };
    const p = read(bones);
    assert.ok(Math.abs(p.x - (1 + surface.point.z)) < 1e-12);
    assert.ok(Math.abs(p.y - (0.2 + surface.point.y)) < 1e-12);
    assert.ok(Math.abs(p.z - (-2 - surface.point.x)) < 1e-12);
  });
});
