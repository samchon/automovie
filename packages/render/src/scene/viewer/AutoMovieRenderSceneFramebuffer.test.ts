import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import {
  AutoMovieRenderCapabilities,
  AutoMovieRenderFilmDisplay,
  AutoMovieRenderSceneFramebuffer,
} from "../../index";
import { createScenePassRendererDouble } from "../../internal/test/render/createScenePassRendererDouble";

/** Only the six attachment queries in WebGL 2.0, with no writable GL state. */
function attachment(canvas: boolean, valid: boolean, edge: number) {
  const gl = {
    FRAMEBUFFER: 0x8d40, FRAMEBUFFER_COMPLETE: 0x8cd5,
    DRAW_FRAMEBUFFER_BINDING: 0x8ca6, FRAMEBUFFER_BINDING: 0x8ca6,
    BACK: 0x0405, COLOR_ATTACHMENT0: 0x8ce0,
    FRAMEBUFFER_ATTACHMENT_RED_SIZE: 0x8212, FRAMEBUFFER_ATTACHMENT_GREEN_SIZE: 0x8213,
    FRAMEBUFFER_ATTACHMENT_BLUE_SIZE: 0x8214, FRAMEBUFFER_ATTACHMENT_ALPHA_SIZE: 0x8215,
    FRAMEBUFFER_ATTACHMENT_COLOR_ENCODING: 0x8210, FRAMEBUFFER_ATTACHMENT_COMPONENT_TYPE: 0x8211,
    UNSIGNED_NORMALIZED: 0x8c17, FLOAT: 0x1406, SRGB: 0x8c40, LINEAR: 0x2601,
    getParameter: (parameter: number) => {
      assert.equal(parameter, 0x8ca6);
      return canvas ? null : {};
    },
    checkFramebufferStatus: (target: number) => {
      assert.equal(target, 0x8d40);
      return valid ? 0x8cd5 : 0x8cd6;
    },
    getFramebufferAttachmentParameter: (target: number, selected: number, name: number) => {
      assert.equal(target, 0x8d40);
      // OpenGL ES 3.0.6 section 6.1.13, default versus user framebuffers.
      assert.equal(selected, canvas ? 0x0405 : 0x8ce0);
      switch (name) {
        case 0x8210: return canvas ? 0x8c40 : 0x2601;
        case 0x8211: return canvas ? 0x8c17 : 0x1406;
        case 0x8212: case 0x8213: return canvas ? 8 : 11;
        case 0x8214: return canvas ? 8 : 10;
        case 0x8215: return canvas ? 8 : 0;
        default: return assert.fail("unknown attachment query");
      }
    },
  };
  return {
    capabilities: { maxTextureSize: edge },
    getContext: () => gl as WebGL2RenderingContext,
  };
}

test("keeps the bound float target and the physical canvas distinct", () => {
  for (const canvas of [false, true]) {
    const renderer = attachment(canvas, true, canvas ? 4096 : 16384);
    const capabilities = AutoMovieRenderCapabilities.of(renderer);
    assert.equal(capabilities.textureEdge, canvas ? 4096 : 16384);
    assert.equal(capabilities.shadowFilters.point?.includes("vsm"), false);
    assert.equal(capabilities.shadowFilters.directional?.includes("vsm"), true);
    const storage = AutoMovieRenderSceneFramebuffer.readStorage(renderer);
    assert.equal(storage.encoding, canvas ? "srgb" : "linear");
    assert.equal(AutoMovieRenderSceneFramebuffer.readDestinationEncoding(renderer), storage.encoding);
    assert.equal(storage.kind, canvas ? "normalized" : "float");
    assert(nclose(storage.step, canvas ? 1 / 255 : 1 / 64, 0));
    assert.equal(storage.alphaStep, canvas ? 1 / 255 : null);
    assert.equal(storage.largest, canvas ? 1 : 64_512);
  }
});

test("refuses an incomplete attachment before reading its channels", () => {
  const renderer = attachment(false, false, 8192);
  assert.throws(() => AutoMovieRenderSceneFramebuffer.readStorage(renderer), /incomplete/);
  assert.throws(() => AutoMovieRenderSceneFramebuffer.readDestinationEncoding(renderer), /incomplete/);
});

test("restores physical scissor state after successful and failed reductions", () => {
  const display = new AutoMovieRenderFilmDisplay();
  for (const [width, height, fails] of [[48, 32, false], [32, 80, true]] as const) {
    const fault = new Error("lost destination");
    const target = new THREE.WebGLRenderTarget(width, height);
    const bindings: number[][] = [];
    const renderer: AutoMovieRenderFilmDisplay.IReduceProps["renderer"] = {
      ...createScenePassRendererDouble(),
      autoClear: true,
      getDrawingBufferSize: (size) => size.set(width, height),
      getPixelRatio: () => 2,
      getRenderTarget: () => target,
      getViewport: (box) => box.set(0, 0, width / 2, height / 2),
      getCurrentViewport: (box) => box.set(0, 0, width, height),
      getScissor: (box) => box.set(1, 2, 3, 4),
      getScissorTest: () => false,
      getContext: () => ({
        SCISSOR_BOX: 0x0c10,
        SCISSOR_TEST: 0x0c11,
        getParameter: (key) => {
          assert.equal(key, 0x0c10);
          return Int32Array.of(2, 4, width - 2, height - 4);
        },
        isEnabled: (key) => {
          assert.equal(key, 0x0c11);
          return true;
        },
      }),
      setRenderTarget: (selected) => {
        if (selected === null) return;
        assert.equal(selected, target);
        assert(selected.scissorTest);
        bindings.push(selected.scissor.toArray());
      },
      resetState: () => {},
      copyFramebufferToTexture: () => {},
      setViewport: () => {},
      setScissor: () => {},
      setScissorTest: () => {},
      render: () => {
        assert.equal(renderer.autoClear, false);
        if (fails) throw fault;
      },
    };
    const reduce = () => display.reduce({ renderer, factor: 2, width: width / 2, height: height / 2 });
    if (fails) assert.throws(reduce, (error: unknown) => error === fault);
    else reduce();
    assert.deepEqual(bindings, [[2, 4, width - 2, height - 4]]);
    assert.equal(renderer.autoClear, true);
    assert.equal(target.scissorTest, false);
    assert.deepEqual(target.scissor.toArray(), [0, 0, width, height]);
    target.dispose();
  }
  display.dispose();
});
