import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryCameraBudget,
  IAutoMovieRecoveryCameraPolicy,
  IAutoMovieRecoveryCameraView,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieRecoveryImageFeaturesMatching,
} from "@automovie/interface";

import { matchRecoveryImageFeatures } from "../camera-tracks/matchRecoveryImageFeatures";
import { createRecoveryMapInput } from "../test/recovery/createRecoveryMapInput";
import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { extractRecoveryImageFeatures } from "./extractRecoveryImageFeatures";

describe("extractRecoveryImageFeatures", (): void => {
  const policy: IAutoMovieRecoveryCameraPolicy = createRecoveryMapInput(1, 1).seedPolicy;
  const budget: IAutoMovieRecoveryCameraBudget = {
    ...createRecoveryMapInput(1, 1).seedBudget,
    maxCandidates: 10000,
    maxFeatures: 10000,
  };
  type IResult = IAutoMovieRecoveryImageFeaturesExtraction.IResult;
  type IPoint = IAutoMovieRecoveryImageFeaturesExtraction.IResultPoint;
  function extract(view: IAutoMovieRecoveryCameraView): IResult {
    return requireRecoveryValue(extractRecoveryImageFeatures(view, policy, budget));
  }

  test("finds nothing in an even picture", (): void => {
    const result: IResult = extract(draw(64, 64, []));
    assert.equal(result.extractor, "sift");
    assert.equal(result.rawResponses, 0);
    assert.deepEqual(result.points, []);
  });

  test("measures the place and the size of a blob at every size from two pixels", (): void => {
    for (const size of [2, 2.4, 2.8, 3.3, 4.1, 5.7, 8, 11, 16])
      for (const offset of [0, 0.3, 0.5]) {
        const side: number = Math.ceil(8 * size) + 21,
          x: number = Math.floor(side / 2) + offset;
        const found: IPoint[] = extract(draw(side, side, [{ x, y: x, size, height: 0.45 }])).points.filter(
          ({ point }: IPoint): boolean => Math.hypot(point[0] - x, point[1] - x) < size / 4,
        );
        assert.ok(found.length > 0, `size ${size} at ${offset}`);
        for (const { point, scale } of found) {
          assert.ok(Math.hypot(point[0] - x, point[1] - x) < 0.1 * size, `place ${point} for ${size} at ${offset}`);
          assert.ok(Math.abs(scale / size - 1) < 0.05, `${scale} for ${size}`);
        }
      }
  });

  test("finds and matches the same places in a turned and grown picture", (): void => {
    const side: number = 160,
      next: number = 280;
    const blobs: IBlob[] = scatter(side, 110);
    const before: IPoint[] = extract(draw(side, side, blobs)).points.filter(
      ({ point, scale }: IPoint): boolean => Math.min(...point, side - 1 - point[0], side - 1 - point[1]) > 3 * scale,
    );
    for (const [degrees, grow] of [[30, 1], [0, 1.4], [30, 1.4]] as const) {
      const cosine: number = grow * Math.cos((degrees * Math.PI) / 180),
        sine: number = grow * Math.sin((degrees * Math.PI) / 180);
      function moved(x: number, y: number): [number, number] {
        const u: number = x - side / 2,
          v: number = y - side / 2;
        return [next / 2 + 0.3 + cosine * u - sine * v, next / 2 - 0.2 + sine * u + cosine * v];
      }
      const after: IResult = extract(draw(next, next, blobs.map(({ x, y, size, height }: IBlob): IBlob => {
        const [u, v] = moved(x, y);
        return { x: u, y: v, size: grow * size, height };
      })));
      const label: string = `${degrees} degrees, ${grow}`;
      const kept: number = before.filter(({ point }: IPoint): boolean => {
        const [x, y] = moved(...point);
        return after.points.some((other: IPoint): boolean => Math.hypot(other.point[0] - x, other.point[1] - y) <= 2);
      }).length;
      assert.ok(before.length > 50);
      assert.ok(kept >= 0.9 * before.length, `${label}: ${kept} of ${before.length} found again`);
      const matches: IAutoMovieRecoveryImageFeaturesMatching.IResult =
        requireRecoveryValue(matchRecoveryImageFeatures({ extractor: "sift", points: before }, after, 0.8, 1e8));
      const right: number = matches.filter(({ first, second }): boolean => {
        const [x, y] = moved(...first);
        return Math.hypot(second[0] - x, second[1] - y) <= 2;
      }).length;
      assert.ok(right >= 0.5 * before.length, `${label}: ${right} of ${before.length} matched`);
      assert.ok(right >= 0.95 * matches.length, `${label}: ${matches.length - right} wrong`);
    }
  });

  test("observes a picture of 32 by 32 pixels", (): void => {
    const { points } = extract(draw(32, 32, [{ x: 12, y: 14, size: 2, height: 0.4 }, { x: 22, y: 18, size: 1.5, height: -0.4 }]));
    for (const [x, y] of [[12, 14], [22, 18]] as const)
      assert.ok(points.some(({ point }: IPoint): boolean => Math.hypot(point[0] - x, point[1] - y) < 0.5), `${x}, ${y}`);
    for (const { descriptor } of points) assert.ok(Math.abs(Math.hypot(...descriptor) - 1) < 1e-12);
  });

  test("keeps the features that stand alone, and refuses more candidates than the budget", (): void => {
    // The second blob is weaker than its neighbour; the third is weaker still
    // but far from both.
    const view: IAutoMovieRecoveryCameraView = draw(180, 60, [
      { x: 30, y: 30, size: 3, height: 0.45 },
      { x: 48, y: 30, size: 3, height: 0.3 },
      { x: 140, y: 30, size: 3, height: 0.2 },
    ]);
    const all: IResult = extract(view);
    const strongest: number = all.points.filter(({ point }: IPoint): boolean => Math.hypot(point[0] - 30, point[1] - 30) < 1).length;
    const bounded: IResult = requireRecoveryValue(
      extractRecoveryImageFeatures(view, policy, { ...budget, maxFeatures: strongest + 1 }),
    );
    assert.equal(bounded.selectedBeforeDescriptor, strongest + 1);
    assert.ok(Math.hypot(bounded.points.at(-1)!.point[0] - 140, bounded.points.at(-1)!.point[1] - 30) < 1);
    const limited: ReturnType<typeof extractRecoveryImageFeatures> = extractRecoveryImageFeatures(
      view, policy, { ...budget, maxCandidates: 1, maxFeatures: 1 },
    );
    assert.ok(!limited.success);
    assert.equal(limited.value, null);
    assert.equal(limited.errors[0]?.path, "$input.budget.maxCandidates");
    assert.deepEqual(limited.errors[0]?.value, { required: 2, limit: 1 });
    assert.match(limited.errors[0]!.reason, /valid candidate budget exhausted/u);
  });

  interface IBlob {
    x: number;
    y: number;
    /** Standard deviation in the scene, before the camera's own blur. */
    size: number;
    height: number;
  }

  function scatter(side: number, count: number): IBlob[] {
    // Additive recurrences of irrational steps fill the square evenly.
    return Array.from({ length: count }, (_: unknown, at: number): IBlob => ({
      x: side * ((at * 0.7548776662) % 1),
      y: side * ((at * 0.5698402909) % 1),
      size: 1.3 * 5 ** ((at * 0.6180339887) % 1),
      height: 0.5 * ((at * 0.4142135623) % 1) - 0.25,
    }));
  }

  /** Grey blobs seen through a pixel's blur of half a pixel. */
  function draw(width: number, height: number, blobs: readonly IBlob[]): IAutoMovieRecoveryCameraView {
    const rgb8: Uint8Array = new Uint8Array(3 * width * height);
    for (let at: number = 0; at < width * height; at++) {
      let grey: number = 0.5;
      for (const blob of blobs) {
        const variance: number = blob.size ** 2 + 0.25;
        const distance: number = ((at % width) - blob.x) ** 2 + (Math.floor(at / width) - blob.y) ** 2;
        grey += ((blob.height * blob.size ** 2) / variance) * Math.exp(-distance / (2 * variance));
      }
      rgb8.fill(Math.round(255 * Math.min(1, Math.max(0, grey))), 3 * at, 3 * at + 3);
    }
    return { ...createRecoveryMapInput(1, 1).views[0]!, width, height, rgb8 };
  }
});
