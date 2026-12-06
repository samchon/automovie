import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";
import { followInspectorSize } from "./followInspectorSize";

describe("followInspectorSize", (): void => {
  /** A mount whose renderer records each resize call in `calls`. */
  interface IMount {
    renderer: Pick<IAutoMovieViewerInspectorSceneHost.IRenderer, "setPixelRatio" | "setSize">;
    size: IAutoMovieViewerInspectorSceneHost.ISize | undefined;
    dirty: boolean;
  }

  function mount(
    calls: string[],
    size: IAutoMovieViewerInspectorSceneHost.ISize | undefined,
  ): IMount {
    return {
      renderer: {
        setPixelRatio: (ratio: number): void => {
          calls.push(`ratio ${ratio}`);
        },
        setSize: (width: number, height: number, updateStyle?: boolean): void => {
          calls.push(`size ${width}x${height} ${updateStyle}`);
        },
      },
      size,
      dirty: false,
    };
  }

  test("resizes the drawing buffer, not the layout, to a new size and marks a redraw", (): void => {
    const calls: string[] = [];
    const now: IMount = mount(calls, undefined);
    const size: IAutoMovieViewerInspectorSceneHost.ISize = { width: 640, height: 360, pixelRatio: 2 };
    assert.equal(followInspectorSize(now, size), true);
    assert.deepEqual(calls, ["ratio 2", "size 640x360 false"]);
    assert.equal(now.size, size);
    assert.equal(now.dirty, true);
  });

  test("leaves an unchanged size alone and resizes when any one side or the ratio changes", (): void => {
    const cases: [IAutoMovieViewerInspectorSceneHost.ISize, boolean][] = [
      [{ width: 640, height: 360, pixelRatio: 1 }, false],
      [{ width: 641, height: 360, pixelRatio: 1 }, true],
      [{ width: 640, height: 361, pixelRatio: 1 }, true],
      [{ width: 640, height: 360, pixelRatio: 1.5 }, true],
    ];
    for (const [next, resized] of cases) {
      const calls: string[] = [];
      const now: IMount = mount(calls, { width: 640, height: 360, pixelRatio: 1 });
      assert.equal(followInspectorSize(now, next), true);
      assert.equal(calls.length > 0, resized);
      assert.equal(now.dirty, resized);
    }
  });

  test("refuses to draw at a zero or negative side or ratio and keeps the last size", (): void => {
    for (const next of [
      { width: 0, height: 360, pixelRatio: 1 },
      { width: 640, height: -1, pixelRatio: 1 },
      { width: 640, height: 360, pixelRatio: 0 },
    ]) {
      const calls: string[] = [];
      const kept: IAutoMovieViewerInspectorSceneHost.ISize = { width: 320, height: 180, pixelRatio: 1 };
      const now: IMount = mount(calls, kept);
      assert.equal(followInspectorSize(now, next), false);
      assert.deepEqual(calls, []);
      assert.equal(now.size, kept);
      assert.equal(now.dirty, false);
    }
  });
});
