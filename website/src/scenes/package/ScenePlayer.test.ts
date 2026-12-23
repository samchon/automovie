import { AutoMovieCompiler } from "@automovie/compiler";
import { checkSceneTakes } from "@automovie/gallery/checks";
import { AutoMovieRenderFrameGrid } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { afterAll, test } from "vitest";

import { FigurePoster } from "../../baked/FigurePoster";
import { ScenePlayer } from "./ScenePlayer";

/** The session every take and reading of this file shares. */
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

for (const job of checkSceneTakes.list(["entity-trouser-bend"]))
  test(job.id + " plays the baked worn textile without a rigid proxy", () => {
    const result = checkSceneTakes.play(compiler, job, checkSceneTakes.compose(job));
    assert.ok(result.success, result.success ? undefined : JSON.stringify(result.errors));
    const { scene, baked } = result.value;
    const cloth = baked.textiles?.find((item) => item.subject === "trousers");
    assert.ok(cloth && !baked.cloth);
    assert.equal(cloth.frames.length, baked.track.frames);
    assert.ok(cloth.topology.indices !== null && cloth.topology.indices.length > 0);
    assert.equal(baked.props.length, 0);
    const poster = FigurePoster.draw(baked, scene.camera);
    assert.doesNotMatch(poster, /NaN|Infinity/);

    const loaded = ScenePlayer.build(scene, baked);
    assert.ok(loaded.success);
    const player = loaded.value;
    try {
      const mesh = player.scene.getObjectByName("soft:" + cloth.subject);
      assert.ok(mesh instanceof THREE.Mesh && mesh.material instanceof THREE.MeshStandardMaterial);
      assert.ok(cloth.material);
      const { r, g, b } = cloth.material.baseColor;
      assert.ok(mesh.material.color.equals(new THREE.Color(r, g, b)));
      assert.equal(mesh.material.roughness, cloth.material.roughness);
      const seam = 0.5 / baked.track.fps;
      const before = seam * 0.99;
      const after = seam * 1.01;
      for (const time of [0.617, player.duration, before, after, 0, 0.617, after, before, player.duration]) {
        player.seek(time);
        const actual: ArrayLike<number> = mesh.geometry.getAttribute("position").array;
        const frame: number = AutoMovieRenderFrameGrid.nearest(
          time,
          baked.duration,
          baked.track.fps,
          baked.track.frames - 1,
        );
        const expected: readonly number[] = cloth.frames[frame]!.mesh.positions;
        assert.equal(actual.length, expected.length);
        for (let i = 0; i < expected.length; ++i)
          assert.equal(actual[i], Math.fround(expected[i]!));
      }
    } finally {
      player.dispose();
    }
    assert.equal(player.scene.getObjectByName("soft:" + cloth.subject), undefined);
  });
