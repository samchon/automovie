import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalProfile,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { humanFixture } from "../../../../../../tooling/test-runner/src/support/human/fixtures/humanFixture";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { linked } from "./linked";
import { rest } from "./rest";

describe("linked", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const { profile }: { profile: IAutoMoviePhysicalProfile } = await humanFixture("m-average");
  // The body indexes its bones by name, so a bone the rig lacks leaves a hole.
  const bones: readonly IAutoMovieBone[] = body.bones.filter(
    (bone: IAutoMovieBone | undefined): bone is IAutoMovieBone => bone !== undefined,
  );
  const root: IAutoMovieBone = bones.find(({ parent }) => parent === null)!;
  const links = linked(body, profile, root, undefined);

  test("visits every bone once, each after the bone above it", () => {
    assert.equal(links.length, bones.length);
    assert.equal(new Set(links.map(({ index }) => index)).size, bones.length);
    const seen: Set<number> = new Set();
    for (const { bone, index, above } of links) {
      assert.equal(index, AutoMovieEngineBoneIndex[bone.bone]);
      if (bone.parent === null) assert.equal(above, undefined);
      else {
        assert.equal(above, AutoMovieEngineBoneIndex[bone.parent!]);
        assert.ok(seen.has(above!), `${bone.bone} after its parent`);
      }
      seen.add(index);
    }
  });

  test("names the profile segment and joint that drive each bone", () => {
    for (const { bone, segment, joint } of links) {
      const place: number = profile.segments.findIndex((each) => each.bone === bone.bone);
      assert.equal(segment, place === -1 ? undefined : place, `segment of ${bone.bone}`);
      const declared = profile.joints.find(({ child }) => child === bone.bone);
      if (declared === undefined) {
        assert.equal(joint, undefined, `no joint drives ${bone.bone}`);
        continue;
      }
      assert.equal(joint!.joint, declared);
      assert.equal(joint!.parent, AutoMovieEngineBoneIndex[declared.parent as AutoMovieHumanoidBone]);
      assert.deepEqual(joint!.anchor, AutoMovieEngineQuaternion.inverse(declared.childFrame.rotation));
      assert.equal(
        joint!.mobile !== undefined,
        declared.axes.length < 3 && declared.order === undefined,
        `free-coordinate reader of ${bone.bone}`,
      );
    }
  });

  test("keeps each bone's inverse rest rotation and clinical rest", () => {
    for (const { bone, inverse, neutral } of links) {
      assert.deepEqual(inverse, AutoMovieEngineQuaternion.inverse(bone.rest.rotation));
      assert.deepEqual(neutral, [
        rest(bone.bone, "flexion"),
        rest(bone.bone, "abduction"),
        rest(bone.bone, "twist"),
      ]);
    }
  });

  test("starts below a bone with the given bone above it", () => {
    const arm: IAutoMovieBone = body.bones[AutoMovieEngineBoneIndex.leftUpperArm]!;
    const below = linked(body, profile, arm, 99);
    assert.equal(below[0]!.bone, arm);
    assert.equal(below[0]!.above, 99);
    assert.deepEqual(
      below.map(({ index }) => index),
      links
        .slice(links.findIndex(({ index }) => index === AutoMovieEngineBoneIndex.leftUpperArm))
        .slice(0, below.length)
        .map(({ index }) => index),
    );
  });
});
