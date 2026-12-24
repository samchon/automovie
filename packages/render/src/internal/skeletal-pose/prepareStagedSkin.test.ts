import type { IAutoMovieStagedSampleBody } from "@automovie/interface";
import assert from "node:assert/strict";
import type * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderBodyBinding } from "../../scene/mesh/IAutoMovieRenderBodyBinding";
import type { IAutoMovieRenderBodyMotion } from "../../scene/mesh/IAutoMovieRenderBodyMotion";
import type { IAutoMovieRenderBodyPlayer } from "../../scene/mesh/IAutoMovieRenderBodyPlayer";
import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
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
  test.each([false, true])("draws a contact near its solved surface and solves nothing while it plays, strained: %s", (strained: boolean): void => {
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(foldStagedTube(strained).model);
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
      // Nothing was prepared for a second beyond the end, so it is solved for the picture.
      write(sample(1), 2.5);
      fold(posed!, 1);
      assert.equal(solves(), 1);
      assert.ok(apart(points(played!), points(posed!)) <= 1e-6);
    } finally {
      prepared.dispose(true);
    }
  });

  test("finds what the skin does between two steps where its folds are deepest", (): void => {
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    try {
      const [plain, played, posed]: readonly IAutoMovieRenderModelInstance[] = [prepared.instantiate(), prepared.instantiate(), prepared.instantiate()];
      const asked: number[] = [];
      bind(plain!).binding.prepare({ ...motion, read: (second, side): IAutoMovieStagedSampleBody => {
        asked.push(second);
        return read(second, side);
      } });
      // The last second asked of the closing half is the one that its keys are compared at.
      const between: number = asked.filter((second): boolean => second < 1).at(-1)!;
      assert.ok(between > 0.9, `${between} s`);
      // The tube springs open there for a moment that no step meets.
      const event: IAutoMovieRenderBodyMotion["read"] = (second, side) => read(Math.abs(second - between) < 1e-9 ? 0 : second, side);
      const { binding, solves } = bind(played!);
      binding.prepare({ ...motion, read: event }).write(sample(0), between);
      fold(posed!, 0);
      assert.equal(solves(), 0);
      assert.ok(apart(points(played!), points(posed!)) <= 0.005);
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

  test("draws a changed shape by its older rig and says so, until it is bound again", (): void => {
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    try {
      const [bound, posed]: readonly IAutoMovieRenderModelInstance[] = [prepared.instantiate(), prepared.instantiate()];
      const old: IAutoMovieRenderBodyBinding = bound!.bindBody(staged);
      const player: IAutoMovieRenderBodyPlayer = old.prepare(motion);
      player.write(sample(0.8), 0.8);
      const { geometry } = model.parts[0]!;
      const { mesh: { positions } } = geometry as unknown as { readonly mesh: { readonly positions: readonly number[] } };
      for (const instance of [bound!, posed!]) instance.applyShape({ positions: new Map([["tube", positions.map((x): number => 1.1 * x)]]) });
      const { object } = bound!.model;
      const codes = (): readonly string[] => readDrawFaults(object).map(({ code }): string => code);
      assert.deepEqual(codes(), []);
      // The bones have not moved, so the older rig draws the new skin rightly. No old key is laid on it.
      for (const [second, draw] of [
        [1, (): void => old.write(sample(1))], [0.8, (): void => player.write(sample(0.8), 0.8)],
        [1, (): void => old.prepare(motion).write(sample(1), 1)],
      ] as const) {
        draw();
        fold(posed!, second);
        assert.ok(apart(points(bound!), points(posed!)) <= 1e-6, `${second} s by the older rig`);
        assert.deepEqual(codes(), ["rig-stale"]);
      }
      const next: IAutoMovieRenderBodyBinding = bound!.bindBody(staged);
      assert.deepEqual(codes(), []);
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

  test("draws a skin without its contacts when its skeleton is missing, and names it", (): void => {
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    try {
      const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
      const rest: readonly number[] = points(instance);
      instance.bindBody({ rig: staged.rig }).write(sample(1));
      assert.deepEqual(points(instance), rest);
      assert.deepEqual(readDrawFaults(instance.model.object).map(({ code }): string => code), ["skeleton-missing"]);
      instance.bindBody(staged);
      assert.deepEqual(readDrawFaults(instance.model.object), []);
    } finally {
      prepared.dispose(true);
    }
  });
});
