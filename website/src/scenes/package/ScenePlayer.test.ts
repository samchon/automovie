import type { ITake } from "@automovie/gallery";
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
    const cloth = baked.garment;
    assert.ok(cloth && !baked.cloth);
    assert.equal(cloth.start.length, 3 * cloth.topology.masses.length);
    assert.ok(cloth.start.length < 3 * cloth.topology.particles.length);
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
      assert.ok(poster.includes("#" + mesh.material.color.getHexString()));
      assert.equal(mesh.material.roughness, cloth.finish.roughness);
      const seam = 0.5 / baked.track.fps;
      const before = seam * 0.99;
      const after = seam * 1.01;
      for (const time of [0.617, player.duration, before, after, 0, 0.617, after, before, player.duration]) {
        player.seek(time);
        const actual: ArrayLike<number> = mesh.geometry.getAttribute("position").array;
        const { motion, start, topology }: ITake.IGarment = cloth;
        const u = time / player.duration;
        // Integral of the unit-area stop-to-stop velocity 30 u² (1-u)².
        const share = 10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5;
        assert.equal(actual.length, topology.particles.length * 3);
        const axis = new THREE.Vector3(1, 0, 0);
        const turn = new THREE.Quaternion().setFromAxisAngle(axis, motion.type === "bend" ? share * motion.radians : 0);
        const normal = new THREE.Vector3(0, 1, 0).applyQuaternion(turn);
        normal.y += 1; // Sum of the incoming and outgoing section normals.
        for (const [draw, particle] of topology.particles.entries()) {
          const expected: THREE.Vector3 = new THREE.Vector3().fromArray(start, 3 * particle);
          if (motion.type === "lift") expected.y += share * motion.metres;
          else if (expected.x > 0) {
            if (expected.y < motion.knee) {
              expected.y -= motion.knee;
              expected.applyQuaternion(turn);
              expected.y += motion.knee;
            } else if (expected.y === motion.knee)
              expected.y -= expected.z * normal.z / normal.y;
          }
          for (let k = 0; k < 3; ++k)
            assert.equal(actual[3 * draw + k], Math.fround(expected.getComponent(k)));
        }
      }
    } finally {
      player.dispose();
    }
    assert.equal(player.scene.getObjectByName("soft:" + cloth.subject), undefined);
  });
