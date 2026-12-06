import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanImpulse,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";

import { bindSite } from "./bindSite";
import type { IPerformer } from "./IPerformer";

/** A bone frame at a place, turned a quarter about the vertical. */
const frame: IAutoMovieResolvedBone = {
  bone: "chest",
  localRotation: { x: 0, y: 0, z: 0, w: 1 },
  worldPosition: { x: 1, y: 1.3, z: -2 },
  worldRotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
} as IAutoMovieResolvedBone;

describe("bindSite", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const performer: IPerformer = { subject: "ana", displayed: { body } } as IPerformer;

  test("places a bone-stated point in the bone's world frame", () => {
    const force = {
      at: { type: "bone", bone: "chest", point: { x: 0, y: 0.1, z: 0.2 } },
    } as unknown as IAutoMovieMotionHumanImpulse;
    const site = bindSite(force, performer, 3, 7);
    assert.equal(site.force, force);
    assert.equal(site.place, 3);
    assert.equal(site.step, 7);
    assert.equal(site.bone, "chest");
    const point = site.point(frame);
    // The quarter turn about +y carries +z to +x.
    assert.ok(Math.abs(point.x - 1.2) < 1e-12, `x ${point.x}`);
    assert.ok(Math.abs(point.y - 1.4) < 1e-12, `y ${point.y}`);
    assert.ok(Math.abs(point.z + 2) < 1e-12, `z ${point.z}`);
  });

  test("resolves a region on the region's own bone as the surface resolver does", () => {
    const force = {
      at: { type: "region", region: "abdomen" },
    } as unknown as IAutoMovieMotionHumanImpulse;
    const region = body.surfaces.regions.abdomen;
    const site = bindSite(force, performer, 0, 2);
    assert.equal(site.bone, region.bone);
    const resolved = { ...frame, bone: region.bone } as IAutoMovieResolvedBone;
    assert.deepEqual(
      site.point(resolved),
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(region)(resolved).point,
    );
  });
});
