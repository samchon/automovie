import assert from "node:assert/strict";
import { test } from "vitest";

import { createInspectorDrawingPage } from "./createInspectorDrawingPage";

test("copies the lower left corner of the drawn canvas over a picture of the page", (): void => {
  const calls: (string | number)[][] = [];
  const canvas = {
    width: 300,
    height: 150,
    getContext: () => ({
      clearRect: (...at: number[]): void => {
        calls.push(["clear", ...at]);
      },
      drawImage: (_source: unknown, ...at: number[]): void => {
        calls.push(["copy", ...at]);
      },
    }),
  };
  const source = { height: 720 } as unknown as HTMLCanvasElement;
  const page = createInspectorDrawingPage(canvas, source);
  page.open({ width: 640, height: 360 });
  assert.deepEqual([canvas.width, canvas.height], [640, 360]);
  page.place({ x: 320, y: 0, width: 320, height: 180 });
  assert.deepEqual(calls, [
    ["clear", 320, 0, 320, 180],
    ["copy", 0, 540, 320, 180, 320, 0, 320, 180],
  ]);
});

test("refuses a canvas that already has another kind of context", (): void => {
  assert.throws(
    () =>
      createInspectorDrawingPage(
        { width: 1, height: 1, getContext: (): null => null },
        { height: 1 } as unknown as HTMLCanvasElement,
      ),
    /no 2D context/u,
  );
});
