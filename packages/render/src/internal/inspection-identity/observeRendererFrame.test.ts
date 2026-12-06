import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRendererFrameCounters } from "../../scene/IAutoMovieRendererFrameCounters";
import { observeRendererFrame } from "./observeRendererFrame";

describe("observeRendererFrame", (): void => {
  /** Renderer counters that a stale earlier frame has already advanced. */
  function counters(): IAutoMovieRendererFrameCounters & { resets: number } {
    const renderer = {
      resets: 0,
      info: {
        autoReset: true,
        render: { calls: 41, triangles: 99 },
        reset: (): void => {
          renderer.resets += 1;
          renderer.info.render.calls = 0;
          renderer.info.render.triangles = 0;
        },
      },
    };
    return renderer;
  }

  test("counts every draw of one frame from a single reset", (): void => {
    const renderer = counters();
    const autoResets: boolean[] = [];
    const result = observeRendererFrame({
      renderer,
      draw: (): string => {
        autoResets.push(renderer.info.autoReset);
        // An outgoing draw, then the incoming draw of a dissolve.
        renderer.info.render.calls += 2;
        renderer.info.render.triangles += 10;
        renderer.info.render.calls += 1;
        renderer.info.render.triangles += 4;
        return "done";
      },
    });
    assert.equal(result.output, "done");
    assert.deepEqual(result.observed, {
      meshes: null,
      drawCalls: 3,
      triangles: 14,
      materials: null,
      textures: null,
      lights: null,
      shadowMaps: null,
      instanceSlots: null,
    });
    assert.deepEqual(autoResets, [false]);
    assert.equal(renderer.resets, 1);
    assert.equal(renderer.info.autoReset, true);
  });

  test("restores the renderer's reset policy when the draw throws", (): void => {
    const renderer = counters();
    renderer.info.autoReset = false;
    const failure: Error = new Error("draw failed");
    assert.throws(
      (): unknown =>
        observeRendererFrame({
          renderer,
          draw: (): never => {
            throw failure;
          },
        }),
      (error: unknown): boolean => error === failure,
    );
    assert.equal(renderer.info.autoReset, false);
  });
});
