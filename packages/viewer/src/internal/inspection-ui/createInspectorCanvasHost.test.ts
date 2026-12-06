import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createInspectorCanvasHost } from "./createInspectorCanvasHost";

describe("createInspectorCanvasHost", (): void => {
  test("schedules and cancels frames and reads the size through the canvas's own window", (): void => {
    const calls: string[] = [];
    const view = {
      devicePixelRatio: 2,
      requestAnimationFrame: (callback: (nowMs: number) => void): number => {
        callback(16);
        calls.push("request");
        return 7;
      },
      cancelAnimationFrame: (handle: number): void => {
        calls.push(`cancel:${handle}`);
      },
    };
    const canvas = {
      clientWidth: 640,
      clientHeight: 360,
      ownerDocument: { defaultView: view },
    } as unknown as HTMLCanvasElement;
    const host: IAutoMovieViewerInspectorSceneHost = createInspectorCanvasHost(canvas);
    let seen: number | null = null;
    assert.equal(host.requestFrame((nowMs: number): void => { seen = nowMs; }), 7);
    host.cancelFrame(7);
    assert.equal(seen, 16);
    assert.deepEqual(calls, ["request", "cancel:7"]);
    assert.deepEqual(host.size(), { width: 640, height: 360, pixelRatio: 2 });
  });
});
