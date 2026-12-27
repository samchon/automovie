import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";
import { createInspectorCanvasHost } from "./createInspectorCanvasHost";

test("draws every mount of a page on one canvas until the host is released", (): void => {
  /** Of each canvas made to draw on: how often its context was given back. */
  const made: { lost: number }[] = [];
  /** Without a context no renderer is made, so the test needs no graphics. */
  let context: object | null = null;
  const canvas: HTMLCanvasElement = {
    getContext: (): object => ({}),
    ownerDocument: {
      defaultView: {},
      createElement: (): object => {
        const drawn: { lost: number } = { lost: 0 };
        made.push(drawn);
        return {
          addEventListener: (): void => {},
          removeEventListener: (): void => {},
          getContext: (): object | null => context && {
            getExtension: (name: string): object | null =>
              name === "WEBGL_lose_context" ? { loseContext: (): void => void ++drawn.lost } : null,
          },
        };
      },
    },
  } as unknown as HTMLCanvasElement;
  const host: IAutoMovieViewerInspectorSceneHost = createInspectorCanvasHost(canvas);
  assert.equal(made.length, 0);
  for (let mount: number = 0; mount < 3; ++mount)
    assert.throws((): unknown => host.createRenderer(), /WebGL/u);
  assert.throws(() => host.createRenderer(true), /WebGL2/u);
  assert.deepEqual(made, [{ lost: 0 }]);

  context = {};
  host.dispose!();
  host.dispose!();
  assert.deepEqual(made, [{ lost: 1 }]);

  // A page that shows its inspector again draws on a new canvas.
  context = null;
  assert.throws((): unknown => host.createRenderer(), /WebGL/u);
  assert.deepEqual(made, [{ lost: 1 }, { lost: 0 }]);
});
