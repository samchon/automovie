import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieHumanBindBone } from "@automovie/interface";
import * as THREE from "three";

import { createHumanPolygonFixture } from "../test/human/createHumanPolygonFixture";
import { buildHumanPolygonParts } from "./buildHumanPolygonParts";

const fixture: ReturnType<typeof createHumanPolygonFixture> = createHumanPolygonFixture();
const bones: Map<string, IAutoMovieHumanBindBone> = new Map(fixture.bones.map((bone: IAutoMovieHumanBindBone): [string, IAutoMovieHumanBindBone] => [bone.bone, bone]));
function boneAt(name: string): IAutoMovieHumanBindBone {
  const bone: IAutoMovieHumanBindBone | undefined = bones.get(name);
  if (bone === undefined) throw new Error(`fixture has no ${name}`);
  return bone;
}

function ringModules(): Parameters<typeof buildHumanPolygonParts>[0] {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const rings = compiler.model.rings(fixture.bones);
    assert.ok(rings.success);
    return rings.value.modules;
  } finally {
    compiler.close();
  }
}

describe("buildHumanPolygonParts", (): void => {
  test("adds each ring module once and returns the head module's group, mesh and bounds", (): void => {
    const added: string[] = [];
    const head: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.2));
    const result: ReturnType<typeof buildHumanPolygonParts> = buildHumanPolygonParts(ringModules(), boneAt, (bone: IAutoMovieHumanBindBone): THREE.Group => {
      added.push(bone.bone);
      const group: THREE.Group = new THREE.Group();
      group.add(bone.bone === "head" ? head : new THREE.Mesh());
      return group;
    });
    assert.equal(new Set(added).size, added.length);
    assert.ok(added.includes("head"));
    assert.deepEqual([result.headObject.children[0], result.headMesh], [head, head]);
    const min: number[] = result.headBox.min.toArray();
    const max: number[] = result.headBox.max.toArray();
    const expectedMin: readonly number[] = [-0.1, -0.15, -0.1];
    const expectedMax: readonly number[] = [0.1, 0.15, 0.1];
    for (let i: number = 0; i < 3; ++i) {
      assert.ok(Math.abs(min[i]! - expectedMin[i]!) < 1e-7);
      assert.ok(Math.abs(max[i]! - expectedMax[i]!) < 1e-7);
    }
  });

  test("refuses a head module without a mesh", (): void => {
    assert.throws(
      (): unknown => buildHumanPolygonParts(ringModules(), boneAt, (): THREE.Group => new THREE.Group()),
      /requires the head module's mesh/u,
    );
  });
});
