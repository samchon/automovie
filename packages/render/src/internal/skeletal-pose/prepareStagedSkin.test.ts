import type { IAutoMovieStagedSampleBody } from "@automovie/interface";
import assert from "node:assert/strict";
import type * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderBodyBinding } from "../../scene/mesh/IAutoMovieRenderBodyBinding";
import type { IAutoMovieRenderBodyPlayer } from "../../scene/mesh/IAutoMovieRenderBodyPlayer";
import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";
import { foldStagedTube } from "../test/render/foldStagedTube";
import { openTestSkinWorkers } from "../test/render/openTestSkinWorkers";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { CONTACT_BINDING } from "./CONTACT_BINDING";
import type { IContactMesh } from "./IContactMesh";
import type { IContactPoser } from "./IContactPoser";

const { model, staged, motion } = foldStagedTube();
const { interval, read } = motion;

/** Seconds out of order, at the keys of both ends and the turn, and between them. */
const SECONDS: readonly number[] = [1, 0, 2, ...Array.from({ length: 16 }, (_, i): number => ((i * 7) % 16) / 8 + 0.013)];

function sample(second: number): IAutoMovieStagedSampleBody {
  return read(second, "right");
}

/** Bind a model, and count how often its contacts are solved for a picture. */
function bind(instance: IAutoMovieRenderModelInstance): { readonly binding: IAutoMovieRenderBodyBinding; readonly solves: () => number } {
  let count: number = 0;
  instance.model.object.traverse((node: IContactMesh): void => {
    const contactOf = node[CONTACT_BINDING];
    if (!contactOf) return;
    node[CONTACT_BINDING] = (): IContactPoser => {
      const contact: IContactPoser = contactOf();
      const { source, request, replay } = contact;
      return Object.assign((pose: Parameters<IContactPoser>[0], bones: Parameters<IContactPoser>[1]): void => {
        ++count;
        contact(pose, bones);
      }, { source, request, replay });
    };
  });
  return { binding: instance.bindBody(staged), solves: (): number => count };
}

/** Every drawn rest position, before the joints move it. */
function points(instance: IAutoMovieRenderModelInstance): readonly number[] {
  const values: number[] = [];
  instance.model.object.traverse((piece: THREE.Object3D): void => {
    if (isAutoMovieSkinnedMesh(piece)) values.push(...piece.geometry.getAttribute("position").array);
  });
  return values;
}

/** The largest distance between the points of two surfaces. */
function apart(a: readonly number[], b: readonly number[]): number {
  let most: number = 0;
  for (let i: number = 0; i < a.length; i += 3) most = Math.max(most, Math.hypot(a[i]! - b[i]!, a[i + 1]! - b[i + 1]!, a[i + 2]! - b[i + 2]!));
  return most;
}

/** Fold a model to what the staging has at a second, by the angle of its joint. */
function fold(instance: IAutoMovieRenderModelInstance, second: number): void {
  instance.applyPose({ skeleton: model.skeleton!.id, root: null,
    joints: [{ bone: "spine", flexion: 140 * (1 - Math.abs(second - 1)), abduction: null, twist: 0 }] });
}

describe("prepareStagedSkin", (): void => {
  test("draws a contact near its solved surface and solves nothing while it plays", (): void => {
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    try {
      const [played, live, posed]: readonly IAutoMovieRenderModelInstance[] = [prepared.instantiate(), prepared.instantiate(), prepared.instantiate()];
      const { binding, solves } = bind(played!);
      const direct: ReturnType<typeof bind> = bind(live!);
      const rest: readonly number[] = points(played!);
      const { write } = binding.prepare(motion);
      // The preparation draws nothing.
      assert.deepEqual(points(played!), rest);
      let reach: number = 0;
      for (const second of SECONDS) {
        write(sample(second), second);
        direct.binding.write(sample(second));
        fold(posed!, second);
        const solved: readonly number[] = points(posed!);
        reach = Math.max(reach, apart(solved, rest));
        assert.ok(apart(points(live!), solved) <= 1e-6, `${second} s live`);
        assert.ok(apart(points(played!), solved) <= (second % 1 === 0 ? 1e-6 : 0.005), `${second} s`);
      }
      assert.ok(reach > 0.01, `the contact moves ${reach} m`);
      assert.equal(solves(), 0);
      assert.equal(direct.solves(), SECONDS.length);
      assert.throws((): void => write(sample(2), 2.5), /from 0 to 2 s and is asked for 2.5 s/u);
    } finally {
      prepared.dispose(true);
    }
  });

  test("draws the same bits from several threads, and solves live until a key is there", async (): Promise<void> => {
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const { workers } = openTestSkinWorkers(2);
    try {
      const [alone, threaded]: readonly IAutoMovieRenderModelInstance[] = [prepared.instantiate(), prepared.instantiate()];
      const single: IAutoMovieRenderBodyPlayer = bind(alone!).binding.prepare(motion);
      const { binding, solves } = bind(threaded!);
      const several: IAutoMovieRenderBodyPlayer = binding.prepare(motion, workers);
      several.write(sample(1), 1);
      assert.equal(solves(), 1);
      for (const second of [interval.start, 0.5, 1.25, interval.end]) {
        await several.ready(second);
        several.write(sample(second), second);
        single.write(sample(second), second);
        assert.deepEqual(points(threaded!), points(alone!));
      }
      await several.done;
      assert.equal(solves(), 1);
    } finally {
      workers.close();
      prepared.dispose(true);
    }
  });

  test("binds a changed shape again from any pose, and draws no old motion on it", (): void => {
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    try {
      const [bound, posed]: readonly IAutoMovieRenderModelInstance[] = [prepared.instantiate(), prepared.instantiate()];
      const old: IAutoMovieRenderBodyBinding = bound!.bindBody(staged);
      const player: IAutoMovieRenderBodyPlayer = old.prepare(motion);
      player.write(sample(0.8), 0.8);
      const { geometry } = model.parts[0]!;
      const { mesh: { positions } } = geometry as unknown as { readonly mesh: { readonly positions: readonly number[] } };
      for (const instance of [bound!, posed!]) instance.applyShape({ positions: new Map([["tube", positions.map((x): number => 1.1 * x)]]) });
      for (const draw of [(): void => old.write(sample(1)), (): void => player.write(sample(1), 1), (): unknown => old.prepare(motion)])
        assert.throws(draw, /Bind the rig of the new shape/u);
      const next: IAutoMovieRenderBodyBinding = bound!.bindBody(staged);
      for (const second of [1, 0]) {
        next.write(sample(second));
        fold(posed!, second);
        assert.ok(apart(points(bound!), points(posed!)) <= 1e-6, `${second} s`);
        const [bone, other] = [bound!, posed!].map(({ model: { bones } }): number[] => bones.get("spine")!.quaternion.toArray());
        for (const [i, value] of bone!.entries()) assert.ok(Math.abs(value - other![i]!) <= 1e-12);
      }
    } finally {
      prepared.dispose(true);
    }
  });

  test("needs the skeleton of the skin", (): void => {
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    try {
      assert.throws((): unknown => prepared.instantiate().bindBody({ rig: staged.rig }), /need its skeleton/u);
    } finally {
      prepared.dispose(true);
    }
  });
});
