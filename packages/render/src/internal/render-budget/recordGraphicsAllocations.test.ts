import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieRenderAllocations } from "../../renderBudgetPreflight/IAutoMovieRenderAllocations";
import { recordGraphicsAllocations } from "./recordGraphicsAllocations";

const CALLS: readonly string[] = [
  "activeTexture", "bindTexture", "bindRenderbuffer", "bindVertexArray", "bindBuffer",
  "bindBufferBase", "bindBufferRange", "texStorage2D", "texStorage3D", "texImage2D",
  "texImage3D", "compressedTexImage2D", "compressedTexImage3D", "copyTexImage2D",
  "generateMipmap", "renderbufferStorage", "renderbufferStorageMultisample", "bufferData",
  "deleteTexture", "deleteRenderbuffer", "deleteBuffer", "deleteVertexArray",
];

/** A context whose calls do nothing, with the numbers WebGL gives its names. */
function context(): WebGL2RenderingContext {
  return Object.assign(
    Object.fromEntries(CALLS.map((name: string) => [name, (): void => undefined])),
    {
      TEXTURE0: 0x84c0, TEXTURE1: 0x84c1, TEXTURE_2D: 0x0de1, TEXTURE_3D: 0x806f,
      TEXTURE_CUBE_MAP: 0x8513, TEXTURE_CUBE_MAP_POSITIVE_X: 0x8515, RENDERBUFFER: 0x8d41,
      ARRAY_BUFFER: 0x8892, ELEMENT_ARRAY_BUFFER: 0x8893, STATIC_DRAW: 0x88e4,
      UNSIGNED_BYTE: 0x1401, RGBA: 0x1908, RGBA8: 0x8058, DEPTH_COMPONENT24: 0x81a6,
    },
  ) as unknown as WebGL2RenderingContext;
}

/** The bytes and types of what is held, in the order it was made. */
function held(record: IAutoMovieRenderAllocations): (string | number | null)[][] {
  return record.list().map(({ type, bytes }) => [type, bytes]);
}

describe("recordGraphicsAllocations", (): void => {
  test("counts every level of a texture until it is deleted", (): void => {
    const gl: WebGL2RenderingContext = context();
    const record: IAutoMovieRenderAllocations = recordGraphicsAllocations(gl);
    const texture: WebGLTexture = {};
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 11, gl.RGBA8, 1024, 1024);
    assert.deepEqual(held(record), [["texture", 5_592_404]]);
    assert.equal(record.list()[0]!.text, "texture RGBA8 1024x1024");
    gl.deleteTexture(texture);
    assert.deepEqual(held(record), []);
  });

  test("follows units, faces, samples and later levels", (): void => {
    const gl: WebGL2RenderingContext = context();
    const record: IAutoMovieRenderAllocations = recordGraphicsAllocations(gl);
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, {});
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, {});
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 4, 4, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.activeTexture(gl.TEXTURE0);
    gl.texStorage2D(gl.TEXTURE_CUBE_MAP, 1, gl.RGBA8, 2, 2);
    gl.bindRenderbuffer(gl.RENDERBUFFER, {});
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.DEPTH_COMPONENT24, 8, 8);
    assert.deepEqual(held(record), [
      ["texture", 4 * (16 + 4 + 1)],
      ["texture", 6 * 4 * 4],
      ["renderbuffer", 4 * 4 * 64],
    ]);
  });

  test("knows index buffers by their vertex array and forgets a lost context", (): void => {
    const gl: WebGL2RenderingContext = context();
    const record: IAutoMovieRenderAllocations = recordGraphicsAllocations(gl);
    const first: WebGLVertexArrayObject = {};
    gl.bindVertexArray(first);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, {});
    gl.bindVertexArray({});
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, {});
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(3), gl.STATIC_DRAW);
    gl.bindVertexArray(first);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, 100, gl.STATIC_DRAW);
    assert.deepEqual(held(record), [["buffer", 6], ["buffer", 100]]);
    record.clear();
    assert.deepEqual(held(record), []);
  });

  test("counts the part of an array that a buffer takes from an offset on", (): void => {
    const gl: WebGL2RenderingContext = context();
    const record: IAutoMovieRenderAllocations = recordGraphicsAllocations(gl);
    const source: Float32Array<ArrayBuffer> = new Float32Array(10);
    gl.bindBuffer(gl.ARRAY_BUFFER, {});
    // The offset and the length count elements. A length of zero means the rest.
    for (const [offset, length, bytes] of [
      [0, undefined, 40], [4, undefined, 24], [4, 0, 24], [4, 3, 12], [10, undefined, 0],
    ] as const) {
      if (length === undefined) gl.bufferData(gl.ARRAY_BUFFER, source, gl.STATIC_DRAW, offset);
      else gl.bufferData(gl.ARRAY_BUFFER, source, gl.STATIC_DRAW, offset, length);
      assert.deepEqual(held(record), [["buffer", bytes]], `${offset}, ${length}`);
    }
    // A view of bytes without elements counts bytes.
    gl.bufferData(gl.ARRAY_BUFFER, new DataView(new ArrayBuffer(16), 4), gl.STATIC_DRAW, 2);
    assert.deepEqual(held(record), [["buffer", 10]]);
  });

  test("names a format of unknown size by its number", (): void => {
    const gl: WebGL2RenderingContext = context();
    const record: IAutoMovieRenderAllocations = recordGraphicsAllocations(gl);
    gl.bindTexture(gl.TEXTURE_2D, {});
    gl.texStorage2D(gl.TEXTURE_2D, 1, 0x7777, 4, 4);
    assert.deepEqual(held(record), [["texture", null]]);
    assert.match(record.list()[0]!.text, /0x7777/u);
  });
});

test("a refused context hook restores all earlier methods", () => {
  const gl = context();
  const original = gl.activeTexture;
  Object.defineProperty(gl, "bindRenderbuffer", { writable: false });
  assert.throws(() => recordGraphicsAllocations(gl), TypeError);
  assert.equal(gl.activeTexture, original);
});

test("renderer opening textures belong to the context until loss", () => {
  const gl = context();
  const record = recordGraphicsAllocations(gl);
  for (let generation = 0; generation < 2; ++generation) {
    gl.bindTexture(gl.TEXTURE_2D, {});
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, {});
    for (let face = 0; face < 6; ++face)
      gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + face, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const target of [gl.TEXTURE_3D, 0x8c1a]) {
      gl.bindTexture(target, {});
      gl.texImage3D(target, 0, gl.RGBA8, 1, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    assert.deepEqual(record.list().map(({ bytes }) => bytes), [4, 24, 4, 4]);
    record.clear();
    assert.deepEqual(held(record), []);
  }
});
