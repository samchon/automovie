import { AutoMovieGeometryImplicitSkinning, AutoMovieGeometrySkinKeys } from "@automovie/geometry";
import type {
  IAutoMovieImplicitRegion,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieMotionSample,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderSkinWorkers } from "../../scene/mesh/AutoMovieRenderSkinWorkers";
import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderModelMotion } from "../../scene/mesh/IAutoMovieRenderModelMotion";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import type { IAutoMovieRenderSkinKeyStore } from "../../scene/mesh/IAutoMovieRenderSkinKeyStore";
import type { IAutoMovieRenderSkinWorkerPort } from "../../scene/mesh/IAutoMovieRenderSkinWorkerPort";
import type { IAutoMovieRenderSkinWorkers } from "../../scene/mesh/IAutoMovieRenderSkinWorkers";
import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";
import { createSkinnedTubeModel } from "../test/render/createSkinnedTubeModel";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";

/** A tube whose halves touch when it folds. */
function createModel(): IAutoMovieModel {
  const model: IAutoMovieModel = createSkinnedTubeModel("dual-quaternion");
  const { geometry } = model.parts[0]!;
  const { mesh } = geometry as unknown as { readonly mesh: IAutoMovieMesh };
  const vertexRegions: number[] = Array.from(
    { length: mesh.positions.length / 3 },
    (_: unknown, i: number): number => (i < 16 * 8 ? 0 : i >= 16 * 9 ? 1 : -1),
  );
  mesh.contact = {
    regions: [0, 1].map((r: number): IAutoMovieImplicitRegion => {
      const field: IAutoMovieImplicitRegion | null =
        AutoMovieGeometryImplicitSkinning.fitRegion(
          mesh.positions,
          mesh.normals!,
          vertexRegions.flatMap((v: number, i: number): number[] => (v === r ? [i] : [])),
          [0, r, 0, 0, r + 1, 0],
          [r === 1, r === 0],
          40,
        );
      assert.ok(field);
      return field;
    }),
    vertexRegions,
    carriers: ["hips", "spine"],
    pairs: [[0, 1]],
    clearance: 0.00025,
  };
  return model;
}

/** Fold to 140 degrees by the first second and open again by the second. */
function createMotion(model: IAutoMovieModel): IAutoMovieRenderModelMotion {
  return {
    interval: { start: 0, end: 2 },
    read: (second: number): IAutoMovieMotionSample => ({
      pose: {
        skeleton: model.skeleton!.id,
        root: null,
        joints: [
          { bone: "spine", flexion: 140 * (1 - Math.abs(second - 1)), abduction: null, twist: 0 },
        ],
      },
      expression: null,
    }),
  };
}

/** Every drawn position and normal over the motion. */
function record(
  instance: IAutoMovieRenderModelInstance,
  { read }: IAutoMovieRenderModelMotion,
  play: (sample: IAutoMovieMotionSample, second: number) => void,
): number[][] {
  return Array.from({ length: 9 }, (_: unknown, i: number): number[] => {
    const second: number = i / 4;
    play(read(second), second);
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

/** Threads in name only: their messages are cloned, and moved buffers leave the sender. */
function open(
  count: number,
  answers: (thread: number) => number = (): number => Infinity,
  store?: IAutoMovieRenderSkinKeyStore,
): {
  readonly workers: IAutoMovieRenderSkinWorkers;
  readonly solved: number[];
  readonly closed: number[];
  readonly told: string[];
} {
  const solved: number[] = [];
  /** The skins that the threads were told to hold and to forget. */
  const told: string[] = [];
  const closed: number[] = [];
  const workers: IAutoMovieRenderSkinWorkers = AutoMovieRenderSkinWorkers.open({
    count,
    ...(store === undefined ? {} : { store }),
    create: (): IAutoMovieRenderSkinWorkerPort => {
      const thread: number = solved.push(0) - 1;
      let receive: (message: unknown) => void = (): void => undefined;
      let fail: (error: Error) => void = (): void => undefined;
      let hear: (message: AutoMovieGeometrySkinKeys.IWorkerInput) => void = (): void => undefined;
      AutoMovieGeometrySkinKeys.serve({
        post: (message, moved): void => {
          const copy: unknown = structuredClone(message, { transfer: moved });
          if (solved[thread]! >= answers(thread)) setImmediate(fail, new Error(`thread ${thread}`));
          else {
            solved[thread]! += 1;
            setImmediate(receive, copy);
          }
        },
        listen: (one): void => {
          hear = one;
        },
      });
      return {
        post: (message: unknown, moved: ArrayBuffer[]): void => {
          const copy = structuredClone(message, { transfer: moved }) as AutoMovieGeometrySkinKeys.IWorkerInput;
          if (copy.type === "open" || copy.type === "close") told.push(`${copy.type} ${copy.skin}`);
          setImmediate((): void => hear(copy));
        },
        listen: (one, other): void => {
          receive = one;
          fail = other;
        },
        close: (): void => void closed.push(thread),
      };
    },
  });
  return { workers, solved, closed, told };
}

describe("a motion prepared in several threads", (): void => {
  const model: IAutoMovieModel = createModel();
  const motion: IAutoMovieRenderModelMotion = createMotion(model);
  const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
  const alone: IAutoMovieRenderModelInstance = prepared.instantiate();
  const expected: number[][] = record(alone, motion, alone.prepareMotion(motion));

  test.each([1, 2, 5])(
    "draws to the bit what one thread prepares, with %s threads",
    async (count: number): Promise<void> => {
      const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
      const { workers, solved, closed } = open(count);
      const play = instance.prepareMotion(motion, workers);
      // Until it is prepared, a sample is solved as it is played.
      const solving: number[][] = record(instance, motion, play);
      const live: number[][] = record(alone, motion, (sample): void => alone.applySample(sample));
      assert.deepEqual(solving, live);
      let whole: boolean = false;
      const done: Promise<void> = play.done.then((): void => {
        whole = true;
      });
      for (const [i, values] of expected.entries()) {
        await play.ready(i / 4);
        // The part that is ready is final.
        if (i === 0) assert.ok(!whole);
        play(motion.read(i / 4), i / 4);
        assert.deepEqual(draw(instance), values);
      }
      await done;
      assert.deepEqual(record(instance, motion, play), expected);
      assert.ok(solved.every((keys: number): boolean => keys > 0));
      workers.close();
      assert.equal(closed.length, count);
      instance.dispose();
    },
  );

  test("keeps a skin for its next motion and forgets it for another skin", async (): Promise<void> => {
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    const { workers, told } = open(1);
    await instance.prepareMotion(motion, workers).done;
    const again = instance.prepareMotion(motion, workers);
    await again.done;
    assert.deepEqual(told, ["open 0"]);
    assert.deepEqual(record(instance, motion, again), expected);
    const other: IAutoMovieRenderModelInstance = prepareSceneModel(createModel()).instantiate();
    const both = [other.prepareMotion(motion, workers), instance.prepareMotion(motion, workers)];
    // The first skin was free when the second came. The second is in use when the first comes back.
    assert.deepEqual(told, ["open 0", "close 0", "open 1", "open 2"]);
    await Promise.all(both.map(({ done }): Promise<void> => done));
    assert.deepEqual(record(other, motion, both[0]!), expected);
    assert.deepEqual(record(instance, motion, both[1]!), expected);
    workers.close();
    other.dispose();
    instance.dispose();
  });

  test("gives the key of a thread that stops to the others", async (): Promise<void> => {
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    const { workers, closed } = open(3, (thread: number): number => (thread === 1 ? 2 : Infinity));
    const play = instance.prepareMotion(motion, workers);
    await play.done;
    assert.deepEqual(closed, [1]);
    assert.deepEqual(record(instance, motion, play), expected);
    workers.close();
    instance.dispose();
  });

  test("fails once no thread is left or the threads are closed", async (): Promise<void> => {
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    await assert.rejects(
      instance.prepareMotion(motion, open(2, (): number => 1).workers).done,
      /thread \d/u,
    );
    const { workers } = open(2);
    const play = instance.prepareMotion(motion, workers);
    workers.close();
    await assert.rejects(play.ready(1), /closed/u);
    await assert.rejects(play.done, /closed/u);
    await assert.rejects(instance.prepareMotion(motion, workers).done, /closed/u);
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
      played: IAutoMovieRenderModelMotion = motion,
      result: readonly number[][] = expected,
    ): Promise<number> {
      known = new Set(kept.keys());
      hits = 0;
      const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
      const { workers, solved } = open(2, undefined, store);
      const play = instance.prepareMotion(played, workers);
      await play.done;
      assert.deepEqual(record(instance, played, play), result);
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
    assert.equal(choices.length, 1);
    kept.delete(choices[0]![0]);
    assert.equal(await run(storeOf("a")), 0);
    assert.ok(hits > keysAlone);

    // A chosen key that the store dropped is solved again.
    const all: readonly [string, Uint8Array<ArrayBuffer>][] = [...kept];
    kept.clear();
    kept.set(...choices[0]!);
    assert.ok((await run(storeOf("a"))) > 0);
    assert.equal(hits, 1);
    for (const [address, bytes] of all) kept.set(address, bytes);

    assert.ok((await run(storeOf("b"))) > 0);
    assert.equal(hits, 0);
    assert.equal(await run(storeOf("a")), 0);

    // The first half of an edited motion is known already.
    const edited: IAutoMovieRenderModelMotion = {
      interval: motion.interval,
      read: (second: number): IAutoMovieMotionSample => {
        const sample: IAutoMovieMotionSample = motion.read(second);
        const [joint] = sample.pose.joints;
        return second <= 1
          ? sample
          : { ...sample, pose: { ...sample.pose, joints: [{ ...joint!, flexion: 0.9 * joint!.flexion! + 14 }] } };
      },
    };
    const result: readonly number[][] = record(alone, edited, alone.prepareMotion(edited));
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
    const { workers } = open(2, (): number => 0);
    const play = instance.prepareMotion(motion, workers);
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
    const { workers, solved } = open(2);
    const play = instance.prepareMotion(motion, workers);
    assert.deepEqual(record(instance, motion, play), record(alone, motion, alone.prepareMotion(motion)));
    assert.deepEqual(solved, []);
    workers.close();
  });
});
