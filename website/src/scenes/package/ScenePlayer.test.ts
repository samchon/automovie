import { AutoMovieCompiler } from "@automovie/compiler";
import type { IScene, ITake } from "@automovie/gallery";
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

/** A second of one textile alone that travels along +X, without a figure or a rigid prop. */
function driftingSheet(travel: number): ITake {
  const xs: readonly number[] = [0, travel];
  return {
    duration: 1,
    reflection: new THREE.Matrix4().toArray(),
    figures: [],
    props: [],
    track: { fps: 1, frames: 2, duration: 1, orders: [], values: new Int16Array(0) },
    textiles: [{
      subject: "sheet",
      replaces: [{ subject: "sheet", part: "panel" }],
      status: "solved",
      topology: { indices: [0, 1, 2], uvs: null },
      frames: xs.map((x: number, step: number): ITake.ITextile["frames"][number] => ({
        domain: "sheet",
        step,
        bounds: { min: { x, y: 0, z: 0 }, max: { x: x + 1, y: 1, z: 0 } },
        mesh: { positions: [x, 0, 0, x + 1, 0, 0, x, 1, 0], normals: null },
      })),
    }],
    timeline: { duration: 1, tracks: [] },
  };
}

/** A record that only opens the camera. */
const OPENED: IScene = {
  id: "drifting-sheet",
  title: "Drifting sheet",
  summary: "A sheet drifts.",
  setting: "entity",
  cast: [],
  composition: null,
  takes: [],
  camera: { view: "front" },
  needs: [],
};

test("a take of one moving textile plays inside its first view", () => {
  const take: ITake = driftingSheet(6);
  const loaded = ScenePlayer.build(OPENED, take);
  assert.ok(loaded.success);
  const { camera, dispose, scene, seek } = loaded.value;
  try {
    camera.updateMatrixWorld();
    const mesh = scene.getObjectByName("soft:sheet");
    assert.ok(mesh instanceof THREE.Mesh);
    for (const [step, { mesh: expected }] of take.textiles![0]!.frames.entries()) {
      seek(step);
      const shown = mesh.geometry.getAttribute("position");
      assert.deepEqual([...shown.array], expected.positions);
      for (let i: number = 0; i < shown.count; ++i) {
        const corner: THREE.Vector3 = new THREE.Vector3().fromBufferAttribute(shown, i).project(camera);
        assert.ok(
          Math.abs(corner.x) < 1 && Math.abs(corner.y) < 1,
          `corner ${i} at ${step} s stands at ${corner.x}, ${corner.y} of the picture`,
        );
      }
    }
  } finally {
    dispose();
  }
});

test("a take of soft surfaces alone refuses a missing frame, and an empty take has no track", () => {
  const take: ITake = driftingSheet(1);
  const [sheet] = take.textiles!;
  assert.throws(
    () => ScenePlayer.build(OPENED, { ...take, textiles: [{ ...sheet!, frames: sheet!.frames.slice(1) }] }),
    /no trackable take/u,
  );
  assert.throws(() => ScenePlayer.build(OPENED, { ...take, textiles: [] }), /no trackable take/u);
});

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
