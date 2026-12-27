import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoDetectorSpec } from "../../../photo/runtime/structures/IPhotoDetectorSpec";
import type { IPhotoEngineInstance } from "../../../photo/runtime/structures/IPhotoEngineInstance";
import type { IPhotoEnginePoint } from "../../../photo/runtime/structures/IPhotoEnginePoint";
import type { IPhotoInstance } from "../../../photo/runtime/structures/IPhotoInstance";
import type { IPhotoRegion } from "../../../photo/runtime/structures/IPhotoRegion";
import { runPhotoDetector } from "./runPhotoDetector";
import { selectPhotoFace } from "./selectPhotoFace";
import { selectPhotoPerson } from "./selectPhotoPerson";

const HORSE: string[] = [
  "nose", "poll", "withers", "croup", "dock",
  ...["fore", "hind"].flatMap((pair) => ["left", "right"].flatMap((side) =>
    ["elbow", "knee", "hoof"].map((joint) => `${side}_${pair}_${joint}`))),
];

function spec(id: string, points?: Record<string, number>): IPhotoDetectorSpec {
  return { id, engine: "fake", reads: "region", graphs: {}, points };
}

function image(width: number, height: number): ImageData {
  return { width, height, data: new Uint8ClampedArray(4 * width * height), colorSpace: "srgb" };
}

function run(
  description: IPhotoDetectorSpec,
  found: IPhotoEngineInstance[],
  region: IPhotoRegion,
  size: ImageData,
): Promise<IPhotoDetectorResult<IPhotoInstance[]>> {
  return runPhotoDetector(description, {
    detect: async () => ({ success: true, value: found }), close(): void {},
  }, region, size);
}

describe("runPhotoDetector", () => {
  it("carries working edge coordinates to photo pixel centres", async () => {
    // At half the width and a third of the height, working edge x = 1 is photo
    // edge 2, the boundary between photo pixels 1 and 2, whose centre
    // coordinate is 1.5; working edge y = 2 is photo edge 6, centre 5.5.
    const point: IPhotoEnginePoint = { name: "left_eye", x: 1, y: 2, confidence: 0.5 };
    for (const [left, top] of [[0, 0], [7, 11]] as const) {
      const result = await run(spec("person"), [{ score: 0.9, points: [point], mask: null }],
        { left, top, width: 20, height: 30 }, image(10, 10));
      assert.ok(result.success);
      assert.deepEqual(result.value[0]!.points,
        [{ name: "left_eye", x: left + 1.5, y: top + 5.5, confidence: 0.5 }]);
    }
  });

  it("reads a quadruped of 17 names and every animal in the picture", async () => {
    assert.equal(HORSE.length, 17);
    // The engine answers in the reverse order, with one output nobody names.
    const points: Record<string, number> = Object.fromEntries(HORSE.map((name, i) => [name, 16 - i]));
    const animal = (shift: number, score: number): IPhotoEngineInstance => ({
      score,
      points: Array.from({ length: 18 }, (_, i): IPhotoEnginePoint => ({ x: i + shift, y: i, confidence: null })),
      mask: null,
    });
    const result = await run(spec("horse", points), [animal(0, 0.4), animal(100, 0.8)],
      { left: 0, top: 0, width: 200, height: 20 }, image(200, 20));
    assert.ok(result.success);
    assert.deepEqual(result.value.map(({ score }) => score), [0.4, 0.8]);
    for (const [k, instance] of result.value.entries())
      assert.deepEqual(instance.points.map(({ name, x }) => [name, x]),
        HORSE.map((name, i) => [name, 16 - i + 100 * k - 0.5]));
    // Another subject never appears as a person or a face.
    assert.equal(selectPhotoPerson(result.value), null);
    assert.equal(selectPhotoFace(result.value), null);
  });

  it("names a described point the engine did not give and hides an engine's own message", async () => {
    const region: IPhotoRegion = { left: 0, top: 0, width: 4, height: 4 };
    const absent = await run(spec("face", { chin: 3 }), [{ score: null, points: [], mask: null }], region, image(4, 4));
    assert.ok(!absent.success && absent.reason === "detector");
    assert.match(absent.message, /face detector gave no point 3 for chin/);
    const broken = await run(spec("face"), [{ score: null, points: [{ x: Number.MAX_VALUE, y: 0, confidence: null }], mask: null }],
      region, image(2, 4));
    assert.ok(!broken.success && broken.reason === "detector");
    const thrown = await runPhotoDetector(spec("face"), {
      async detect() { throw new Error("private pixels"); }, close(): void {},
    }, region, image(4, 4));
    assert.ok(!thrown.success && thrown.reason === "detector");
    assert.doesNotMatch(thrown.message, /private/);
  });

  it("places a mask on its region and keeps the best scored person", async () => {
    const mask = { width: 2, height: 4, probabilities: new Float32Array(8) };
    const person = (score: number): IPhotoEngineInstance => ({
      score, points: [{ name: "nose", x: 0.5, y: 0.5, confidence: 1 }], mask,
    });
    const result = await run(spec("person"), [person(0.3), person(0.7), person(0.7)],
      { left: 10, top: 20, width: 8, height: 8 }, image(8, 8));
    assert.ok(result.success);
    const selected = selectPhotoPerson(result.value);
    assert.equal(selected?.pose.score, 0.7);
    assert.equal(selected.silhouette, result.value[1]!.silhouette);
    assert.deepEqual(selected.silhouette, { ...mask, left: 10, top: 20, scaleX: 4, scaleY: 2 });
    assert.deepEqual(selected.pose.sites, [{ name: "nose", x: 10, y: 20, visibility: 1 }]);
  });

  it("keeps the vertices of a face model of any size in its order", async () => {
    for (const count of [468, 478]) {
      const result = await run(spec("face"), [{
        score: null, mask: null,
        points: Array.from({ length: count }, (_, i): IPhotoEnginePoint => ({ x: i, y: 0, confidence: null })),
      }], { left: 0, top: 0, width: 500, height: 1 }, image(500, 1));
      assert.ok(result.success);
      const face = selectPhotoFace(result.value);
      assert.equal(face?.points.length, count);
      assert.deepEqual(face.points[count - 1], { x: count - 1.5, y: -0.5 });
      assert.equal(result.value[0]!.points[count - 1]!.name, String(count - 1));
    }
  });
});
