import type { IAutoMovieCompiledFormationLod, IAutoMovieModel, IAutoMovieStagedSampleBody } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import {
  AutoMovieRenderPopulation,
  type IAutoMovieRenderBuildPopulationProps,
  type IAutoMovieRenderFormationClip,
  type IAutoMovieRenderFormationMotion,
} from "../../index";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { createFormationShadowInputs } from "../test/render/createFormationShadowInputs";
import { createSkinnedTubeModel } from "../test/render/createSkinnedTubeModel";
import { foldStagedTube } from "../test/render/foldStagedTube";
import { readBoundFormationClip } from "./readBoundFormationClip";

test("reads only contributing clip samples when a translucent member needs a new sort centre", (): void => {
  const { motion, staged } = foldStagedTube();
  for (const samples of [4, 8]) {
    const input: IAutoMovieRenderBuildPopulationProps = createFormationShadowInputs(1, false);
    const tier: IAutoMovieCompiledFormationLod = input.population.lod[0]!;
    input.population.prototypes[0]!.lod = [
      { ...tier, tier: "near", minimumPixels: 100 },
      { ...tier, tier: "far" },
    ];
    const model: IAutoMovieModel = createSkinnedTubeModel();
    model.materials[0]!.opacity = 0.5;
    input.models = new Map([[tier.runtimeModel, model]]);
    let reads: number = 0;
    const travel: IAutoMovieRenderFormationMotion = {
      ...motion, shown: staged, name: "travel", once: true, samples,
      read(second, side): IAutoMovieStagedSampleBody {
        ++reads;
        const sample: IAutoMovieStagedSampleBody = motion.read(0, side);
        assert.equal(sample.type, "present");
        const frames: Float64Array = sample.frames.slice();
        for (let z: number = 2; z < frames.length; z += 7)
          frames[z] = second < 1 ? 0 : 4;
        return { ...sample, frames };
      },
    };
    input.cycles = new Map([[tier.runtimeModel, [travel]]]);
    const built: ReturnType<typeof AutoMovieRenderPopulation.preparePopulation> =
      AutoMovieRenderPopulation.preparePopulation(input);
    try {
      assert.ok(built.success);
      // One starting pose and at most one read per sample for both tiers.
      assert.ok(reads > 0 && reads <= samples + 1);
      const prepared: number = reads;
      const [near, far] = built.value.object.children;
      assert.ok(near instanceof THREE.InstancedMesh && far instanceof THREE.InstancedMesh);
      const clip: IAutoMovieRenderFormationClip | null = readBoundFormationClip(near);
      assert.ok(clip);
      assert.equal(readBoundFormationClip(far), clip);
      const { active } = clip;
      const table: Float32Array = active.matrices;
      assert.equal(active.texture.image.data, table);
      assert.equal(table.length, 3 * samples * 12);
      const visited: number[] = [];
      active.matrices = new Proxy(table, {
        get(array, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) visited.push(Number(key));
          return Reflect.get(array, key, array);
        },
      });
      const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 100);
      camera.position.z = 15;
      const frame = (second: number, z: number | null, first: number | null): void => {
        visited.length = 0;
        built.value.update(camera, 720, second);
        assert.equal(reads, prepared);
        assert.deepEqual(readDrawFaults(built.value.object), []);
        if (first === null) assert.deepEqual(visited, []);
        else {
          // The skin uses both joints, never the rigid mesh row. Each joint
          // contributes at most two 3 by 4 matrices regardless of vertex count.
          const joints: Set<number> = new Set();
          const columns: Set<number> = new Set();
          for (const index of visited) {
            joints.add(Math.floor(index / (12 * samples)));
            columns.add(Math.floor(index / 4) % samples);
          }
          assert.deepEqual(joints, new Set([1, 2]));
          assert.deepEqual(columns, new Set([first, first + 1]));
          assert.ok(visited.length <= 2 * 2 * 12);
          assert.equal(new Set(visited).size, visited.length);
        }
        if (z === null) {
          assert.equal(built.value.stats.culled, 1);
          assert.equal(near.visible || far.visible, false);
        } else {
          const shown: THREE.InstancedMesh = camera.zoom === 1 ? near : far;
          assert.equal(shown.visible, true);
          assert.equal(shown.boundingSphere?.center.z, z);
        }
      };
      try {
        // Both sample counts straddle the jump at 1 s symmetrically.
        frame(1.5, 4, samples === 4 ? 2 : 5);
        camera.position.x = 100;
        frame(1, null, null);
        camera.position.x = 0;
        frame(1, 2, samples / 2 - 1);
        camera.position.z = 20;
        frame(1, 2, null);
        camera.zoom = 0.01;
        frame(1, 2, samples / 2 - 1);
        frame(0.5, 0, samples === 4 ? 0 : 1);
        frame(0.5, 0, null);
      } finally {
        active.matrices = table;
      }
    } finally {
      built.value.dispose();
    }
  }
});
