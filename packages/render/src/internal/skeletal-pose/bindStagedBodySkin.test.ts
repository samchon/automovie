import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieModel, IAutoMovieMotionInterval, IAutoMovieSkinTrack, IAutoMovieStagedSampleBody } from "@automovie/interface";
import { AutoMovieKinematicsSkinKeys } from "@automovie/kinematics";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderBodyBinding } from "../../scene/mesh/IAutoMovieRenderBodyBinding";
import type { IAutoMovieRenderBodyPlayer } from "../../scene/mesh/IAutoMovieRenderBodyPlayer";
import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";
import { bendTube } from "../test/render/bendTube";
import { createSkinnedTubeModel } from "../test/render/createSkinnedTubeModel";
import { foldStagedTube } from "../test/render/foldStagedTube";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import type { IModelSkinDrawing } from "./IModelSkinDrawing";
import { MODEL_SKINS } from "./MODEL_SKINS";

const { model, staged, motion } = foldStagedTube();
const { read } = motion;

function sample(second: number): IAutoMovieStagedSampleBody {
  return read(second, "right");
}

function solve(drawn: IAutoMovieModel, interval: IAutoMovieMotionInterval): readonly IAutoMovieSkinTrack[] {
  return AutoMovieKinematicsSkinKeys.choose({ motion: motion.motion, body: 0, model: drawn, interval }).value;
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
  for (let i: number = 0; i < a.length; i += 3) most = Math.max(most, AutoMovieGeometryMath.hypot(a[i]! - b[i]!, a[i + 1]! - b[i + 1]!, a[i + 2]! - b[i + 2]!));
  return most;
}

/** Fold a model to what the staging has at a second, by the angle of its joint. */
function fold(instance: IAutoMovieRenderModelInstance, second: number): void {
  instance.applyPose(bendTube(140 * (1 - Math.abs(second - 1))));
}

describe("the skin of a staged body", (): void => {
  test("prepares a moving off-key exposure once and keeps the original blend around it", (): void => {
    const prepared = prepareSceneModel(model);
    try {
      const played = prepared.instantiate();
      const posed = prepared.instantiate();
      const rest = points(played);
      const second = 0.9973;
      // Identical endpoint surfaces are a particularly poor preview of the folded middle.
      const [first] = solve(model, { start: 0, end: 0 });
      const [last] = solve(model, { start: 2, end: 2 });
      const requests: number[] = [];
      const reports: number[] = [];
      const player = played.bindBody(staged).prepare(motion, {
        request: { staging: "test", model: model.id },
        tracks: [{ ...first!, keys: [first!.keys[0]!, last!.keys[0]!] }],
        samples: [{ second: 2 }, { second }, { second: 0 }, { second }],
        staging: {
          skins: (request) => {
            requests.push(request.interval.start);
            assert.equal(request.body, motion.motion.bodies[0]!.id);
            assert.equal(request.model, model.id);
            assert.deepEqual(request.interval, { start: second, end: second });
            assert.deepEqual(request.demand?.point, { second, side: "right" });
            return { success: true, value: solve(model, request.interval) };
          },
        },
        report: (request, answer): void => {
          assert.ok(answer.success);
          reports.push(request.interval.start);
        },
      });
      assert.deepEqual(requests, [second]);
      assert.deepEqual(reports, requests);
      assert.deepEqual(points(played), rest);
      fold(posed, second);
      const folded = points(posed);
      assert.ok(apart(folded, rest) > 0.01);
      for (const time of [second, second + 0.001, second - 0.001, second]) {
        player.write(sample(time), time);
        assert.ok(apart(points(played), time === second ? folded : rest) <= 1e-6);
      }
      assert.deepEqual(requests, [second]);
    } finally {
      prepared.dispose(true);
    }
  });

  test("keeps both point limits between intervals and reads only the incoming terminal limit", (): void => {
    const prepared = prepareSceneModel(model);
    try {
      const played = prepared.instantiate();
      const posed = prepared.instantiate();
      const rest = points(played);
      fold(posed, 1);
      const pressed = points(posed);
      const tracks = solve(model, { start: 1, end: 1 });
      const player = played.bindBody(staged).prepare(motion);
      player.take([], { start: 0, end: 1 });
      player.take(tracks, { start: 1, end: 2 });
      player.take(tracks, { start: 1, end: 1 }, "left");
      player.take([], { start: 1, end: 1 }, "right");
      player.take([], { start: 2, end: 2 }, "left");
      for (const [time, side, expected] of [
        [1, "left", pressed], [1, "right", rest], [2, "right", rest], [2, "left", rest],
        [1.01, "right", pressed], [0.99, "left", rest], [1, "left", pressed],
      ] as const) {
        player.write(sample(time), time, side);
        assert.ok(apart(points(played), expected) <= 1e-6, time + " s " + side);
      }
    } finally {
      prepared.dispose(true);
    }
  });

  test.each([false, true])("keeps a refused point replaceable, with a moving preview: %s", (given): void => {
    const prepared = prepareSceneModel(model);
    try {
      const played = prepared.instantiate();
      const posed = prepared.instantiate();
      const rest = points(played);
      fold(posed, 1);
      const pressed = points(posed);
      assert.ok(apart(pressed, rest) > 0.01);
      const [first] = solve(model, { start: 0, end: 0 });
      const [last] = solve(model, { start: 2, end: 2 });
      const preview = { ...first!, keys: [first!.keys[0]!, last!.keys[0]!] };
      let reads = 0;
      let refusals = 0;
      const player = played.bindBody(staged).prepare(motion, {
        request: { staging: "test", model: model.id },
        ...(given && { tracks: [preview] }),
        samples: [{ second: 1 }, { second: 1 }],
        staging: { skins: (request) => {
          ++reads;
          assert.deepEqual(request.interval, { start: 1, end: 1 });
          return { success: false, value: null, errors: [{
            domain: "compiler", kind: "unsupported", severity: "error", producer: "skins",
            segments: ["body"], sources: [], iterations: [], path: "body", value: request.body,
            expected: "A solved motion", reason: "A trajectory is unread.", fix: "Request the whole trajectory.",
          }] };
        } },
        report: (_, answer): void => {
          assert.ok(!answer.success);
          assert.equal(answer.errors[0]!.kind, "unsupported");
          ++refusals;
        },
      });
      for (const time of given ? [1, 1.001, 0.999, 1] : [1, 1]) {
        player.write(sample(time), time);
        assert.ok(apart(points(played), rest) <= 1e-6);
      }
      // A replacement ending at the cut supplies the other limit only.
      const incoming = { start: 0.99, end: 1 };
      player.take(solve(model, incoming), incoming);
      player.write(sample(1), 1, "left");
      assert.ok(apart(points(played), pressed) <= 1e-6);
      player.write(sample(1), 1, "right");
      assert.ok(apart(points(played), rest) <= 1e-6);
      const replacement = { start: 0.99, end: 1.01 };
      player.take(solve(model, replacement), replacement);
      player.write(sample(1), 1);
      assert.ok(apart(points(played), pressed) <= 1e-6);
      assert.deepEqual([reads, refusals], [1, 1]);
    } finally {
      prepared.dispose(true);
    }
  });

  test("a shape edit during reporting invalidates the prepared points and a disposed instance rejects reuse", (): void => {
    const prepared = prepareSceneModel(model);
    try {
      const played = prepared.instantiate();
      const posed = prepared.instantiate();
      const binding = played.bindBody(staged);
      const { geometry } = model.parts[0]!;
      assert.ok(geometry.type === "mesh");
      const positions = Array.from(geometry.mesh.positions, (x): number => 1.1 * x);
      let reads = 0;
      let closed = false;
      const plan: IAutoMovieRenderBodyBinding.ISkins = {
        request: { staging: "test", model: model.id },
        samples: [{ second: 1 }, { second: 0.8 }, { second: 1 }],
        staging: { skins: ({ interval }) => {
          assert.equal(closed, false);
          ++reads;
          return { success: true, value: solve(model, interval) };
        } },
        report: (): void => {
          if (closed) return;
          closed = true;
          for (const instance of [played, posed])
            instance.applyShape({ positions: new Map([["tube", positions]]) });
        },
      };
      const player = binding.prepare(motion, plan);
      assert.equal(reads, 2);
      for (const time of [1, 0.8, 1]) {
        player.write(sample(time), time);
        fold(posed, time);
        assert.ok(apart(points(played), points(posed)) <= 1e-6);
      }
      assert.ok(readDrawFaults(played.model.object).some(({ code }) => code === "rig-stale"));
      binding.prepare(motion, plan);
      assert.equal(reads, 2);
      played.dispose();
      assert.throws(() => player.write(sample(1), 1), /disposed/);
      assert.throws(() => binding.prepare(motion, plan), /disposed/);
      assert.equal(reads, 2);
    } finally {
      prepared.dispose(true);
    }
  });

  // The strain can be evened out up to about 70 degrees, the fold of half a second.
  test.each([
    { strained: false, intervals: [{ start: 1, end: 2 }, { start: 0, end: 1 }], keys: [1, 0, 2], between: [1.013, 0.263, 1.6, 0.888] },
    { strained: true, intervals: [{ start: 0.4, end: 0.5 }], keys: [0.5, 0.4], between: [0.46] },
  ])("is drawn near its solved surface from its tracks, strained: $strained", ({ strained, intervals, keys, between }): void => {
    const { model: tube } = foldStagedTube(strained);
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(tube);
    try {
      const [played, live, posed]: readonly IAutoMovieRenderModelInstance[] = [prepared.instantiate(), prepared.instantiate(), prepared.instantiate()];
      const rest: readonly number[] = points(played!);
      const { write, take } = played!.bindBody(staged).prepare(motion);
      const direct: IAutoMovieRenderBodyBinding = live!.bindBody(staged);
      for (const interval of intervals) take(solve(tube, interval), interval);
      // Neither draws anything.
      assert.deepEqual(points(played!), rest);
      let reach: number = 0;
      for (const second of [...keys, ...between]) {
        write(sample(second), second);
        direct.write(sample(second));
        fold(posed!, second);
        const solved: readonly number[] = points(posed!);
        reach = Math.max(reach, apart(solved, rest));
        assert.ok(apart(points(live!), solved) <= 1e-6, `${second} s live`);
        assert.ok(apart(points(played!), solved) <= (keys.includes(second) ? 1e-6 : 0.005), `${second} s`);
      }
      assert.ok(reach > 0.01, `the contact moves ${reach} m`);
      // No interval holds a second beyond the end, so it is solved for the picture.
      write(sample(keys[0]!), 2.5);
      fold(posed!, keys[0]!);
      assert.ok(apart(points(played!), points(posed!)) <= 1e-6);
    } finally {
      prepared.dispose(true);
    }
  });

  test("comes from the interval that holds the second, by the side where two meet", (): void => {
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    try {
      const [played, posed]: readonly IAutoMovieRenderModelInstance[] = [prepared.instantiate(), prepared.instantiate()];
      const rest: readonly number[] = points(posed!);
      fold(posed!, 1);
      const pressed: readonly number[] = points(posed!);
      assert.ok(apart(pressed, rest) > 0.01);
      const { write, take } = played!.bindBody(staged).prepare(motion);
      const drawn = (second: number, side?: "left" | "right"): readonly number[] => {
        write(sample(second), second, side);
        return points(played!);
      };
      // The deepest fold stands for the first half second and none for the next one.
      take(solve(model, { start: 1, end: 1 }), { start: 0, end: 0.5 });
      take([], { start: 0.5, end: 1.5 });
      for (const [second, side, expected] of [
        [0.25, undefined, pressed], [0.5, "left", pressed], [0.5, "right", rest], [0.5, undefined, rest], [1, undefined, rest], [0, "left", pressed],
      ] as const) assert.ok(apart(drawn(second, side), expected) <= 1e-6, `${second} s ${side}`);
      // A later answer replaces what it overlaps, and beside it the skin is solved again.
      take([], { start: 0, end: 0.25 });
      assert.deepEqual(drawn(0.25), rest);
      fold(posed!, 0.4);
      assert.ok(apart(drawn(0.4), points(posed!)) <= 1e-6);
    } finally {
      prepared.dispose(true);
    }
  });

  test.each([false, true])("that has weights alone takes a track, on one link: %s", (single: boolean): void => {
    const plain: IAutoMovieModel = createSkinnedTubeModel("dual-quaternion");
    const { geometry } = plain.parts[0]!;
    assert.equal(geometry.type, "mesh");
    const { skin } = (geometry as Extract<typeof geometry, { readonly type: "mesh" }>).mesh;
    if (single) {
      skin!.boneIndices = Array.from(skin!.boneIndices, (): number => 1);
      skin!.weights = Array.from(skin!.weights, (_, i): number => (i % 4 === 0 ? 1 : 0));
    }
    const track: IAutoMovieSkinTrack = {
      part: "tube", reach: new Int32Array(0),
      keys: [{ second: 0, surface: {
        corrected: new Int16Array(0), unit: 0, shading: new Int16Array(0),
        vertices: Int32Array.of(5), shifts: Float64Array.of(0.25, 0, -0.5), shaded: Int32Array.of(5), turns: Float32Array.of(0, 0.5, 0),
      } }],
    };
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(plain);
    try {
      const [played, other]: readonly IAutoMovieRenderModelInstance[] = [prepared.instantiate(), prepared.instantiate()];
      const rest: readonly number[] = points(other!);
      const binding: IAutoMovieRenderBodyBinding = played!.bindBody(staged);
      const { write, take } = binding.prepare(motion);
      take([track], { start: 0, end: 1 });
      write(sample(0.5), 0.5);
      const settled: readonly number[] = points(played!).map((x, i): number => x - rest[i]!);
      assert.ok(apart(settled, settled.map((_, i): number => ({ 15: 0.25, 17: -0.5 })[i] ?? 0)) <= 1e-6);
      assert.deepEqual(points(other!), rest);
      const mesh = played!.model.parts.get("tube") as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
      assert.deepEqual([...mesh.geometry.getAttribute("skinTurn").array].slice(15, 18), [0, 0.5, 0]);
      const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
      mesh.material.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
      assert.ok(shader.vertexShader.includes("automovieBlend * skinTurn"));
      // Without a track the weights alone draw it.
      binding.write(sample(0.5));
      assert.deepEqual(points(played!), rest);
    } finally {
      prepared.dispose(true);
    }
  });

  test("follows a changed shape by the older rig and says so, until the body is bound again", (): void => {
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    try {
      const [bound, posed]: readonly IAutoMovieRenderModelInstance[] = [prepared.instantiate(), prepared.instantiate()];
      const old: IAutoMovieRenderBodyBinding = bound!.bindBody(staged);
      const player: IAutoMovieRenderBodyPlayer = old.prepare(motion);
      const around: IAutoMovieMotionInterval = { start: 0.75, end: 1 };
      player.take(solve(model, around), around);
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

  test("skips re-solving the skin rig when playing a solved skin interval and solves outside it", (): void => {
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    try {
      const played: IAutoMovieRenderModelInstance = prepared.instantiate();
      const holder = played.model.object as THREE.Object3D & {
        [MODEL_SKINS]?: IModelSkinDrawing;
      };
      const original: IModelSkinDrawing | undefined = holder[MODEL_SKINS];
      assert.ok(original !== undefined);
      let solvesReads: number = 0;
      let poseCalls: number = 0;
      let playCalls: number = 0;
      Object.defineProperty(holder, MODEL_SKINS, {
        configurable: true,
        value: {
          ...original,
          get solves(): boolean {
            ++solvesReads;
            return original.solves;
          },
          pose: (shown: Parameters<IModelSkinDrawing["pose"]>[0]): void => {
            ++poseCalls;
            original.pose(shown);
          },
          play: (
            tracks: Parameters<IModelSkinDrawing["play"]>[0],
            second: number,
            side: Parameters<IModelSkinDrawing["play"]>[2],
          ): void => {
            ++playCalls;
            original.play(tracks, second, side);
          },
        } satisfies IModelSkinDrawing,
      });
      const { write, take } = played.bindBody(staged).prepare(motion);
      take(solve(model, { start: 0, end: 1 }), { start: 0, end: 1 });
      for (const second of [0, 0.25, 0.5, 0.75, 1]) write(sample(second), second);
      // Old code evaluated `if (drawn && skins?.solves)` on every write (5 reads inside [0, 1]).
      assert.equal(solvesReads, 0);
      assert.equal(poseCalls, 0);
      assert.equal(playCalls, 5);
      // Positive control: outside the solved interval the skin solves live.
      write(sample(1.5), 1.5);
      assert.equal(solvesReads, 1);
      assert.equal(poseCalls, 1);
      assert.equal(playCalls, 5);
    } finally {
      prepared.dispose(true);
    }
  });
});
