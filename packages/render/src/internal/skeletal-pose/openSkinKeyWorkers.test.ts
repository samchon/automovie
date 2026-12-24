import type { IAutoMovieMesh, IAutoMovieStagedSampleBody } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderSkinWorkers } from "../../scene/mesh/AutoMovieRenderSkinWorkers";
import type { IAutoMovieRenderBodyMotion } from "../../scene/mesh/IAutoMovieRenderBodyMotion";
import type { IAutoMovieRenderBodyPlayer } from "../../scene/mesh/IAutoMovieRenderBodyPlayer";
import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import type { IAutoMovieRenderSkinKeyStore } from "../../scene/mesh/IAutoMovieRenderSkinKeyStore";
import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";
import { foldStagedTube } from "../test/render/foldStagedTube";
import { openTestSkinWorkers } from "../test/render/openTestSkinWorkers";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";

/** Every drawn position and normal over the motion. */
function record(
  instance: IAutoMovieRenderModelInstance,
  { read }: IAutoMovieRenderBodyMotion,
  write: (sample: IAutoMovieStagedSampleBody, second: number) => void,
): number[][] {
  return Array.from({ length: 9 }, (_: unknown, i: number): number[] => {
    const second: number = i / 4;
    write(read(second, "right"), second);
    return draw(instance);
  });
}

function draw(instance: IAutoMovieRenderModelInstance): number[] {
  const values: number[] = [];
  instance.model.object.traverse((piece: THREE.Object3D): void => {
    if (isAutoMovieSkinnedMesh(piece))
      for (const name of ["position", "normal"])
        values.push(...piece.geometry.getAttribute(name).array);
  });
  return values;
}

describe("a motion prepared in several threads", (): void => {
  const { model, staged, motion } = foldStagedTube();
  const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
  const alone: IAutoMovieRenderModelInstance = prepared.instantiate();
  const expected: number[][] = record(alone, motion, alone.bindBody(staged).prepare(motion).write);

  test.each([1, 2, 5])(
    "draws to the bit what one thread prepares, with %s threads",
    async (count: number): Promise<void> => {
      const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
      const { workers, solved, closed } = openTestSkinWorkers(count);
      const play: IAutoMovieRenderBodyPlayer = instance.bindBody(staged).prepare(motion, workers);
      // Until it is prepared, a sample is solved as it is played.
      const solving: number[][] = record(instance, motion, play.write);
      const { write } = alone.bindBody(staged);
      assert.deepEqual(solving, record(alone, motion, (sample): void => write(sample)));
      let whole: boolean = false;
      const done: Promise<void> = play.done.then((): void => {
        whole = true;
      });
      for (const [i, values] of expected.entries()) {
        await play.ready(i / 4);
        if (i === 0) assert.ok(!whole);
        play.write(motion.read(i / 4, "right"), i / 4);
        assert.deepEqual(draw(instance), values);
      }
      await done;
      assert.deepEqual(record(instance, motion, play.write), expected);
      assert.ok(solved.every((keys: number): boolean => keys > 0));
      workers.close();
      assert.equal(closed.length, count);
      instance.dispose();
    },
  );

  test("keeps a skin for its next motion and forgets it for another skin", async (): Promise<void> => {
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    const { workers, told } = openTestSkinWorkers(1);
    await instance.bindBody(staged).prepare(motion, workers).done;
    const again: IAutoMovieRenderBodyPlayer = instance.bindBody(staged).prepare(motion, workers);
    await again.done;
    assert.deepEqual(told, ["open 0"]);
    assert.deepEqual(record(instance, motion, again.write), expected);
    const other: IAutoMovieRenderModelInstance = prepareSceneModel(foldStagedTube().model).instantiate();
    const both: readonly IAutoMovieRenderBodyPlayer[] = [other, instance].map(
      (one): IAutoMovieRenderBodyPlayer => one.bindBody(staged).prepare(motion, workers),
    );
    // The first skin was free when the second came. The second is in use when the first comes back.
    assert.deepEqual(told, ["open 0", "close 0", "open 1", "open 2"]);
    await Promise.all(both.map(({ done }): Promise<void> => done));
    assert.deepEqual(record(other, motion, both[0]!.write), expected);
    assert.deepEqual(record(instance, motion, both[1]!.write), expected);
    workers.close();
    other.dispose();
    instance.dispose();
  });

  test("gives the key of a thread that stops to the others", async (): Promise<void> => {
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    const { workers, closed } = openTestSkinWorkers(3, (thread: number): number => (thread === 1 ? 2 : Infinity));
    const play: IAutoMovieRenderBodyPlayer = instance.bindBody(staged).prepare(motion, workers);
    await play.done;
    assert.deepEqual(closed, [1]);
    assert.deepEqual(record(instance, motion, play.write), expected);
    workers.close();
    instance.dispose();
  });

  test("fails once no thread is left or the threads are closed", async (): Promise<void> => {
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    const { prepare } = instance.bindBody(staged);
    await assert.rejects(
      prepare(motion, openTestSkinWorkers(2, (): number => 1).workers).done,
      /thread \d/u,
    );
    const { workers } = openTestSkinWorkers(2);
    const play: IAutoMovieRenderBodyPlayer = prepare(motion, workers);
    workers.close();
    await assert.rejects(play.ready(1), /closed/u);
    await assert.rejects(play.done, /closed/u);
    await assert.rejects(prepare(motion, workers).done, /closed/u);
    instance.dispose();
    assert.throws((): unknown => AutoMovieRenderSkinWorkers.open({ count: 0, create: () => assert.fail() }), /count/u);
  });

  test("solves a stored pose once, for this program, skin and pose alone", async (): Promise<void> => {
    const kept: Map<string, Uint8Array<ArrayBuffer>> = new Map();
    /** What an earlier run kept, and how often this one used it. The motion passes the same pose twice by itself. */
    let known: ReadonlySet<string> = new Set();
    let hits: number = 0;
    const storeOf = (program: string): IAutoMovieRenderSkinKeyStore => ({
      program: Promise.resolve(program),
      read: async (address): Promise<Uint8Array<ArrayBuffer> | null> => {
        const bytes: Uint8Array<ArrayBuffer> | null = kept.get(address)?.slice() ?? null;
        if (known.has(address)) ++hits;
        return bytes;
      },
      write: async (address, bytes): Promise<void> => void kept.set(address, bytes),
    });
    /** Prepare and check, and tell how many answers the threads gave. */
    async function run(
      store: IAutoMovieRenderSkinKeyStore,
      played: IAutoMovieRenderBodyMotion = motion,
      result: readonly number[][] = expected,
    ): Promise<number> {
      known = new Set(kept.keys());
      hits = 0;
      const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
      const { workers, solved } = openTestSkinWorkers(2, undefined, store);
      const play: IAutoMovieRenderBodyPlayer = instance.bindBody(staged).prepare(played, workers);
      await play.done;
      assert.deepEqual(record(instance, played, play.write), result);
      await new Promise((resolve): void => void setTimeout(resolve, 20));
      workers.close();
      instance.dispose();
      return solved.reduce((sum: number, one: number): number => sum + one, 0);
    }
    // How many poses are solved ahead varies, so a run is judged by whether it solved and found any.
    assert.ok((await run(storeOf("a"))) > 0);
    assert.equal(hits, 0);
    assert.equal(await run(storeOf("a")), 0);
    assert.ok(hits > 0);

    // A kept choice reads the keys alone, each with its normals. Without it the poses between them are judged again.
    const keysAlone: number = hits;
    const choices = [...kept].filter(([, bytes]): boolean => new TextDecoder().decode(bytes.subarray(64, 66)) === "[[");
    assert.ok(choices.length > 0);
    for (const [address] of choices) kept.delete(address);
    assert.equal(await run(storeOf("a")), 0);
    assert.ok(hits > keysAlone);

    // A chosen key that the store dropped is solved again.
    const all: readonly [string, Uint8Array<ArrayBuffer>][] = [...kept];
    kept.clear();
    for (const [address, bytes] of choices) kept.set(address, bytes);
    assert.ok((await run(storeOf("a"))) > 0);
    assert.equal(hits, choices.length);
    for (const [address, bytes] of all) kept.set(address, bytes);

    assert.ok((await run(storeOf("b"))) > 0);
    assert.equal(hits, 0);
    assert.equal(await run(storeOf("a")), 0);

    // The first half of an edited motion is known already.
    const edited: IAutoMovieRenderBodyMotion = {
      ...motion,
      read: (second, side): IAutoMovieStagedSampleBody => {
        const sample: IAutoMovieStagedSampleBody = motion.read(second, side);
        return second <= 1 || sample.type === "absent"
          ? sample
          : { ...sample, values: sample.values.map((angle): number => 0.9 * angle + 14) };
      },
    };
    const result: readonly number[][] = record(alone, edited, alone.bindBody(staged).prepare(edited).write);
    assert.ok((await run(storeOf("a"), edited, result)) > 0);
    assert.ok(hits > 0);

    // Damaged entries are solved again and replaced.
    for (const bytes of kept.values()) bytes[bytes.length - 1] = bytes.at(-1)! ^ 1;
    assert.ok((await run(storeOf("a"))) > 0);
    assert.equal(await run(storeOf("a")), 0);

    // A store that fails costs no result.
    const broken = (): Promise<never> => Promise.reject(new Error("no disk"));
    assert.ok((await run({ program: Promise.resolve("a"), read: broken, write: broken })) > 0);
  });

  test("a disposed instance waits for nothing", async (): Promise<void> => {
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    const { workers } = openTestSkinWorkers(2, (): number => 0);
    const play: IAutoMovieRenderBodyPlayer = instance.bindBody(staged).prepare(motion, workers);
    const ready: Promise<void> = play.ready(1);
    instance.dispose();
    await play.done;
    await ready;
  });

  test("an edited shape is prepared on its own thread", (): void => {
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    const { mesh } = model.parts[0]!.geometry as unknown as { readonly mesh: IAutoMovieMesh };
    const wide = { positions: new Map([["tube", mesh.positions.map((x: number): number => 1.1 * x)]]) };
    instance.applyShape(wide);
    alone.applyShape(wide);
    const { workers, solved } = openTestSkinWorkers(2);
    assert.deepEqual(
      record(instance, motion, instance.bindBody(staged).prepare(motion, workers).write),
      record(alone, motion, alone.bindBody(staged).prepare(motion).write),
    );
    assert.deepEqual(solved, []);
    workers.close();
  });
});
