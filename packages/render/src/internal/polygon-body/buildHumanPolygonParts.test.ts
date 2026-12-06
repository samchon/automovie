import type { IAutoMovieHumanBindBone } from "@automovie/interface";
import * as THREE from "three";

import { createHumanPolygonFixture } from "../../../../../tooling/test-runner/src/support/human/createHumanPolygonFixture";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildHumanPolygonParts } from "./buildHumanPolygonParts";

const fixture: ReturnType<typeof createHumanPolygonFixture> = createHumanPolygonFixture();
const bones: Map<string, IAutoMovieHumanBindBone> = new Map(fixture.bones.map((bone: IAutoMovieHumanBindBone): [string, IAutoMovieHumanBindBone] => [bone.bone, bone]));
function boneAt(name: string): IAutoMovieHumanBindBone {
  const bone: IAutoMovieHumanBindBone | undefined = bones.get(name);
  if (bone === undefined) throw new Error(`fixture has no ${name}`);
  return bone;
}

describe("buildHumanPolygonParts", (): void => {
  test("adds each ring module once and returns the head module's group, mesh and bounds", (): void => {
    const added: string[] = [];
    const head: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.2));
    const result: ReturnType<typeof buildHumanPolygonParts> = buildHumanPolygonParts(fixture, boneAt, (bone: IAutoMovieHumanBindBone): THREE.Group => {
      added.push(bone.bone);
      const group: THREE.Group = new THREE.Group();
      group.add(bone.bone === "head" ? head : new THREE.Mesh());
      return group;
    });
    assert.equal(new Set(added).size, added.length);
    assert.ok(added.includes("head"));
    assert.deepEqual([result.headObject.children[0], result.headMesh], [head, head]);
    assert.deepEqual([result.headBox.min.toArray(), result.headBox.max.toArray()], [[-0.1, -0.15, -0.1], [0.1, 0.15, 0.1]]);
  });

  test("refuses a head module without a mesh", (): void => {
    assert.throws(
      (): unknown => buildHumanPolygonParts(fixture, boneAt, (): THREE.Group => new THREE.Group()),
      /requires the head module's mesh/u,
    );
  });
});
