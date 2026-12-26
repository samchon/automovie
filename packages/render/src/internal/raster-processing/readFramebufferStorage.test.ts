import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieRenderFramebufferStorage } from "../../scene/viewer/IAutoMovieRenderFramebufferStorage";
import { readFramebufferStorage } from "./readFramebufferStorage";

/** A context whose bound attachment has these channels. */
function read(
  component: "UNSIGNED_NORMALIZED" | "FLOAT" | "UNSIGNED_INT",
  sizes: readonly number[],
  encoding: "LINEAR" | "SRGB" = "LINEAR",
): IAutoMovieRenderFramebufferStorage {
  // Every constant is its own name.
  const gl: object = new Proxy(
    {
      checkFramebufferStatus: (): string => "FRAMEBUFFER_COMPLETE",
      getParameter: (parameter: string): object => {
        assert.equal(parameter, "DRAW_FRAMEBUFFER_BINDING");
        return {};
      },
      getFramebufferAttachmentParameter: (
        _target: string,
        _attachment: string,
        parameter: string,
      ): string | number =>
        parameter.endsWith("COMPONENT_TYPE")
          ? component
          : parameter.endsWith("COLOR_ENCODING")
            ? encoding
            : sizes[
                ["RED", "GREEN", "BLUE", "ALPHA"].findIndex((name): boolean =>
                  parameter.includes(name),
                )
              ]!,
    },
    {
      has: (): boolean => true,
      get: (target: object, name: string): unknown =>
        Reflect.get(target, name) ?? name,
    },
  );
  return readFramebufferStorage({ getContext: () => gl as WebGL2RenderingContext });
}

describe("readFramebufferStorage", (): void => {
  test("describes ten bits of colour and says that alpha has four levels", (): void => {
    const storage: IAutoMovieRenderFramebufferStorage = read(
      "UNSIGNED_NORMALIZED",
      [10, 10, 10, 2],
    );
    assert.equal(1 / storage.step + 1, 1024);
    assert.equal(1 / storage.alphaStep! + 1, 4);
    assert.equal(storage.largest, 1);
  });

  test("describes small floats without alpha, which hold bright light", (): void => {
    const storage: IAutoMovieRenderFramebufferStorage = read("FLOAT", [11, 11, 10, 0]);
    assert.equal(storage.kind, "float");
    assert.equal(storage.alphaStep, null);
    // Blue has the coarser mantissa: its greatest value is 64,512.
    assert.equal(storage.largest, 64_512);
    assert.equal(storage.step, 1 / 64);
    assert.ok(storage.step > 1 / 255, "levels of an 8-bit picture are lost");
  });

  test("keeps every level of an 8-bit picture in the common formats", (): void => {
    const half: IAutoMovieRenderFramebufferStorage = read("FLOAT", [16, 16, 16, 16]);
    assert.equal(half.largest, 65_504);
    for (const storage of [
      half,
      read("FLOAT", [32, 32, 32, 32]),
      read("UNSIGNED_NORMALIZED", [8, 8, 8, 8], "SRGB"),
    ])
      assert.ok(storage.step <= 1 / 255 && storage.alphaStep! <= 1 / 255);
    assert.equal(read("UNSIGNED_NORMALIZED", [8, 8, 8, 8], "SRGB").encoding, "srgb");
  });

  test("refuses what a picture cannot be drawn into", (): void => {
    assert.throws(() => read("UNSIGNED_INT", [8, 8, 8, 8]), /incompatible/);
    assert.throws(() => read("UNSIGNED_NORMALIZED", [8, 0, 0, 0]), /colour channel/);
    assert.throws(() => read("UNSIGNED_NORMALIZED", [5, 6, 5, 0]), /eight/);
  });
});
