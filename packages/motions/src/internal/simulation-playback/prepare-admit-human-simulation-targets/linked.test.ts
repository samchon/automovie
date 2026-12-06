import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMoviePhysicalProfile } from "@automovie/interface";

import { humanFixture } from "../../../../../../tooling/test-runner/src/support/human/fixtures/humanFixture";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { linked } from "./linked";

describe("linked", async () => {
  const { profile }: { profile: IAutoMoviePhysicalProfile } = await humanFixture("m-average");

  /** The bones below a bone through the profile's joints, the bone excepted. */
  function below(bone: string): Set<string> {
    const out: Set<string> = new Set();
    for (const joint of profile.joints)
      if (joint.parent === bone) {
        out.add(joint.child);
        for (const deeper of below(joint.child)) out.add(deeper);
      }
    return out;
  }

  test("lists every joint below a segment once, each after the joint above it", () => {
    const root: string = profile.segments[0]!.bone;
    for (const bone of [root, "leftUpperArm", "rightUpperLeg"]) {
      const links = linked(profile, bone);
      const children: string[] = links.map(({ joint }) => joint.child);
      assert.deepEqual(new Set(children), below(bone), `children below ${bone}`);
      assert.equal(children.length, new Set(children).size, `once each below ${bone}`);
      const seen: Set<string> = new Set([bone]);
      for (const { joint } of links) {
        assert.ok(seen.has(joint.parent), `${joint.child} after ${joint.parent}`);
        seen.add(joint.child);
      }
    }
  });

  test("follows each branch to its end before the next", () => {
    const links = linked(profile, profile.segments[0]!.bone);
    links.forEach(({ joint }, i: number): void => {
      // The joints below a joint's child fill the places right after it.
      const subtree: Set<string> = below(joint.child);
      assert.deepEqual(
        new Set(links.slice(i + 1, i + 1 + subtree.size).map(({ joint }) => joint.child)),
        subtree,
        `branch below ${joint.child}`,
      );
    });
    // A segment with nothing below it links nothing.
    const leaf: string = links.find(({ joint }) => below(joint.child).size === 0)!.joint.child;
    assert.deepEqual(linked(profile, leaf), []);
  });

  test("indexes both bones and inverts the child frame of each joint", () => {
    for (const { joint, parent, child, anchor } of linked(profile, profile.segments[0]!.bone)) {
      assert.equal(parent, AutoMovieEngineBoneIndex[joint.parent as AutoMovieHumanoidBone]);
      assert.equal(child, AutoMovieEngineBoneIndex[joint.child as AutoMovieHumanoidBone]);
      assert.deepEqual(anchor, AutoMovieEngineQuaternion.inverse(joint.childFrame.rotation));
    }
  });
});
