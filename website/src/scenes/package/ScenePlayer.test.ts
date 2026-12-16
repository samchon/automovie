import { checkSceneTakes } from "@automovie/gallery/checks";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { FigurePoster } from "../../baked/FigurePoster";
import { ScenePlayer } from "./ScenePlayer";

for (const job of checkSceneTakes.list(["entity-trouser-bend", "entity-trouser-lift"]))
  test(job.id + " plays the baked cut without a rigid proxy", () => {
    const result = checkSceneTakes.play(job, checkSceneTakes.compose(job));
    assert.ok(result.success);
    const { scene, baked } = result.value;
    const cloth = baked.cloth;
    assert.ok(cloth?.finish);
    assert.equal(baked.props.length, 0);
    const poster = FigurePoster.draw(baked, scene.camera);
    assert.doesNotMatch(poster, /NaN|Infinity/);
    assert.ok(poster.includes("ZM"), "the poster must preserve the separate panel triangles");

    const loaded = ScenePlayer.build(scene, baked);
    assert.ok(loaded.success);
    const player = loaded.value;
    try {
      const mesh = player.scene.getObjectByName("soft:" + cloth.subject);
      assert.ok(mesh instanceof THREE.Mesh && mesh.material instanceof THREE.MeshStandardMaterial);
      const { r, g, b } = cloth.finish.baseColor;
      assert.ok(mesh.material.color.equals(new THREE.Color(r, g, b)));
      assert.equal(mesh.material.roughness, cloth.finish.roughness);
      for (const time of [player.duration, 0, player.duration]) {
        player.seek(time);
        const expected: readonly number[] = cloth.frames.at(time === 0 ? 0 : -1)!.mesh.positions;
        const actual: ArrayLike<number> = mesh.geometry.getAttribute("position").array;
        assert.equal(actual.length, expected.length);
        // One round to float32 at the GPU attribute boundary, without further arithmetic.
        assert.ok(expected.every((x, i) => Math.fround(x) === actual[i]));
      }
    } finally {
      player.dispose();
    }
    assert.equal(player.scene.getObjectByName("soft:" + cloth.subject), undefined);
  });
