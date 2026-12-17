import type {
  IAutoMovieDrawnPass,
  IAutoMovieInspectionPickHit,
  IAutoMovieInspectionPickPoint,
  IAutoMovieTrackSeed,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieRenderDrawFrameOptions } from "../../draw/IAutoMovieRenderDrawFrameOptions";
import { bindTrackSeeds } from "./bindTrackSeeds";

describe("bindTrackSeeds", (): void => {
  const TIMES: readonly number[] = [0, 0.25, 0.5];

  function hit(path: string, opaque: boolean): IAutoMovieInspectionPickHit {
    return {
      path,
      node: path,
      bone: null,
      material: null,
      materialType: "MeshStandardMaterial",
      opaque,
      depth: 1,
      point: { x: 0, y: 0, z: -1 },
      surface: { path, topology: "sha256:fixture", corner: 0, barycentric: [1, 0, 0] },
    };
  }

  /** A page that shows glass over a wall left of centre and nothing right of it. */
  function page() {
    const asked: [number, number][] = [];
    return {
      asked,
      frame: async (
        seconds: number,
        _passes: readonly string[],
        _diagnostics?: unknown,
        _background?: unknown,
        _diagnosticPass?: unknown,
        options?: IAutoMovieRenderDrawFrameOptions,
      ): Promise<IAutoMovieDrawnPass[]> => {
        asked.push([seconds, options?.pick?.length ?? 0]);
        return [
          {
            pass: "mask",
            picture: { width: 1, height: 1, pixels: new Uint8ClampedArray(4) },
            picks: (options?.pick ?? []).map((point: IAutoMovieInspectionPickPoint) => ({
              point,
              hits: point.u < 0.5 ? [hit("glass", false), hit(`wall${seconds}`, true)] : [],
              skipped: [],
            })),
          },
        ];
      },
    };
  }

  function seed(id: string, frame: number, u: number = 0.25): IAutoMovieTrackSeed {
    return { id, frame, u, v: 0.5 };
  }

  test("takes the nearest opaque surface in seed order with one draw a frame", async (): Promise<void> => {
    const session = page();
    const bound = await bindTrackSeeds(session, [seed("a", 2), seed("b", 0), seed("c", 2)], TIMES);
    assert.ok(bound.success);
    assert.deepEqual(bound.value.map(({ path }) => path), ["wall0.5", "wall0", "wall0.5"]);
    assert.deepEqual(session.asked, [[0.5, 2], [0, 1]]);
    const none = page();
    assert.deepEqual(await bindTrackSeeds(none, [], TIMES), { success: true, value: [] });
    assert.deepEqual(none.asked, []);
  });

  test("refuses a malformed seed before any draw and an empty place after its own", async (): Promise<void> => {
    const refusals: [IAutoMovieTrackSeed[], RegExp, number][] = [
      [[seed(" ", 0)], /blank id/u, 0],
      [[seed("a", 0), seed("a", 1)], /"a" is named twice/u, 0],
      [[seed("a", 3)], /frame 3, outside the film's 3 frames/u, 0],
      [[seed("a", 0.5)], /frame 0\.5, outside/u, 0],
      [[seed("a", 0, Number.NaN)], /outside the picture/u, 0],
      [[seed("a", 0, 0.75)], /no opaque surface at 0\.75:0\.5 of frame 0/u, 1],
    ];
    for (const [seeds, reason, draws] of refusals) {
      const session = page();
      const refused = await bindTrackSeeds(session, seeds, TIMES);
      assert.equal(refused.success, false);
      assert.equal(refused.errors[0]?.kind, "controls");
      assert.match(refused.errors[0]!.reason, reason);
      assert.equal(session.asked.length, draws);
    }
  });

  test("reports a page that fails as the draw's own failure", async (): Promise<void> => {
    const cause: Error = new Error("page closed");
    const failed = await bindTrackSeeds(
      { frame: (): Promise<never> => Promise.reject(cause) },
      [seed("a", 1)],
      TIMES,
    );
    assert.equal(failed.success, false);
    assert.deepEqual(
      [failed.errors[0]?.kind, failed.errors[0]?.value, failed.errors[0]?.location?.filmTime],
      ["draw", cause, 0.25],
    );
  });
});
