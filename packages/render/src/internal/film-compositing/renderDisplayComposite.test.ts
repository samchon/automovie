import * as THREE from "three";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { createDisplayCompositor } from "./createDisplayCompositor";
import { disposeDisplayCompositor } from "./disposeDisplayCompositor";
import type { IDisplayCompositor } from "./IDisplayCompositor";
import { renderDisplayComposite } from "./renderDisplayComposite";

interface IComposite {
  copyBacking: boolean;
  outgoing: unknown;
  alpha: number;
  fade: boolean;
  fadeTransparent: boolean;
  sourcePremultiplied: boolean;
  outputPremultiplied: boolean;
  outputSRGB: boolean;
  target: THREE.WebGLRenderTarget | null;
  autoClear: boolean;
  toneMapping: THREE.ToneMapping;
  viewport: number[];
}

/** WebGL2 constants the fake context answers with. */
const GL = {
  SCISSOR_BOX: 1,
  SCISSOR_TEST: 2,
  FRAMEBUFFER: 3,
  FRAMEBUFFER_COMPLETE: 4,
  COLOR_ATTACHMENT0: 5,
  FRAMEBUFFER_ATTACHMENT_COMPONENT_TYPE: 6,
  FRAMEBUFFER_ATTACHMENT_RED_SIZE: 7,
  FRAMEBUFFER_ATTACHMENT_GREEN_SIZE: 8,
  FRAMEBUFFER_ATTACHMENT_BLUE_SIZE: 9,
  FRAMEBUFFER_ATTACHMENT_ALPHA_SIZE: 10,
  FRAMEBUFFER_ATTACHMENT_COLOR_ENCODING: 11,
  UNSIGNED_NORMALIZED: 12,
  FLOAT: 13,
  LINEAR: 14,
  SRGB: 15,
};

/**
 * A renderer that records the compositor's calls and composites; it draws
 * nothing. `target` is the destination selected when the call starts.
 */
function record(
  compositor: IDisplayCompositor,
  target: THREE.WebGLRenderTarget | null,
  premultipliedAlpha: boolean,
): { renderer: THREE.WebGLRenderer; log: string[]; composites: IComposite[] } {
  const log: string[] = [];
  const composites: IComposite[] = [];
  let current: THREE.WebGLRenderTarget | null = target;
  let viewport: THREE.Vector4 = new THREE.Vector4(0, 0, 8, 4);
  let clear: [THREE.Color, number] = [new THREE.Color(0.25, 0.5, 0.75), 0.5];
  const fake = {
    autoClear: true,
    toneMapping: THREE.ACESFilmicToneMapping as THREE.ToneMapping,
    toneMappingExposure: 2,
    getRenderTarget: (): THREE.WebGLRenderTarget | null => current,
    setRenderTarget: (next: THREE.WebGLRenderTarget | null): void => {
      current = next;
    },
    getActiveCubeFace: (): number => 0,
    getActiveMipmapLevel: (): number => 0,
    getViewport: (out: THREE.Vector4): THREE.Vector4 => out.copy(viewport),
    getCurrentViewport: (out: THREE.Vector4): THREE.Vector4 => out.copy(viewport),
    setViewport: (next: THREE.Vector4): void => {
      viewport = next.clone();
    },
    getScissor: (out: THREE.Vector4): THREE.Vector4 => out.set(0, 0, 8, 4),
    setScissor: (): void => {},
    getScissorTest: (): boolean => false,
    setScissorTest: (): void => {},
    getPixelRatio: (): number => 2,
    getContextAttributes: () => ({ premultipliedAlpha }),
    getContext: () => ({
      ...GL,
      getParameter: (): number[] => [0, 0, 8, 4],
      isEnabled: (): boolean => false,
      checkFramebufferStatus: (): number => GL.FRAMEBUFFER_COMPLETE,
      getFramebufferAttachmentParameter: (_: number, __: number, parameter: number): number =>
        parameter === GL.FRAMEBUFFER_ATTACHMENT_COMPONENT_TYPE
          ? GL.UNSIGNED_NORMALIZED
          : parameter === GL.FRAMEBUFFER_ATTACHMENT_COLOR_ENCODING
            ? GL.SRGB
            : 8,
    }),
    getClearColor: (out: THREE.Color): THREE.Color => out.copy(clear[0]),
    getClearAlpha: (): number => clear[1],
    setClearColor: (color: THREE.Color, alpha: number): void => {
      clear = [color.clone(), alpha];
    },
    clear: (): void => void log.push("clear"),
    resetState: (): void => {},
    copyFramebufferToTexture: (texture: THREE.FramebufferTexture): void => {
      const name: string =
        texture === compositor.backing ? "backing" : texture === compositor.sources[0] ? "source0" : "source1";
      log.push(`copy ${name}`);
    },
    render: (scene: THREE.Object3D): void => {
      assert.equal(scene, compositor.scene);
      const uniforms: Record<string, THREE.IUniform> = compositor.material.uniforms;
      composites.push({
        copyBacking: uniforms.copyBacking!.value,
        outgoing: uniforms.outgoing!.value,
        alpha: uniforms.alpha!.value,
        fade: uniforms.fade!.value,
        fadeTransparent: uniforms.fadeTransparent!.value,
        sourcePremultiplied: uniforms.sourcePremultiplied!.value,
        outputPremultiplied: uniforms.outputPremultiplied!.value,
        outputSRGB: uniforms.outputSRGB!.value,
        target: current,
        autoClear: renderer.autoClear,
        toneMapping: renderer.toneMapping,
        viewport: viewport.toArray(),
      });
      log.push("composite");
    },
  };
  const renderer: THREE.WebGLRenderer = Object.assign(Object.create(THREE.WebGLRenderer.prototype), fake);
  return { renderer, log, composites };
}

describe("renderDisplayComposite", (): void => {
  test("dissolves two sources onto the canvas from their display copies and restores the renderer", (): void => {
    const compositor: IDisplayCompositor = createDisplayCompositor(8, 4);
    const { renderer, log, composites } = record(compositor, null, true);
    renderDisplayComposite(
      compositor,
      renderer,
      (): void => void log.push("outgoing"),
      (): void => void log.push("incoming"),
      0.25,
    );
    assert.deepEqual(log, [
      "copy backing",
      "clear",
      "outgoing",
      "copy source0",
      "clear",
      "incoming",
      "copy source1",
      "composite",
    ]);
    assert.deepEqual(composites[0], {
      copyBacking: false,
      outgoing: compositor.sources[0],
      alpha: 0.25,
      fade: false,
      fadeTransparent: false,
      sourcePremultiplied: true,
      outputPremultiplied: true,
      outputSRGB: false,
      target: null,
      autoClear: false,
      toneMapping: THREE.NoToneMapping,
      viewport: [0, 0, 8, 4],
    });
    assert.equal(renderer.getRenderTarget(), null);
    assert.deepEqual([renderer.autoClear, renderer.toneMapping, renderer.toneMappingExposure], [true, THREE.ACESFilmicToneMapping, 2]);
    assert.deepEqual([renderer.getClearColor(new THREE.Color()).toArray(), renderer.getClearAlpha()], [[0.25, 0.5, 0.75], 0.5]);
  });

  test("fades one source toward black, or toward transparency, without drawing a second", (): void => {
    for (const transparent of [false, true]) {
      const compositor: IDisplayCompositor = createDisplayCompositor(8, 4);
      const { renderer, log, composites } = record(compositor, null, false);
      renderDisplayComposite(compositor, renderer, (): void => void log.push("outgoing"), null, 0.75, transparent);
      assert.deepEqual(log, ["copy backing", "clear", "outgoing", "copy source0", "composite"]);
      assert.deepEqual(
        [composites[0]!.fade, composites[0]!.fadeTransparent, composites[0]!.alpha, composites[0]!.outputPremultiplied],
        [true, transparent, 0.75, false],
      );
    }
  });

  test("encodes for an sRGB destination target and then restores the whole saved canvas", (): void => {
    const compositor: IDisplayCompositor = createDisplayCompositor(8, 4);
    const destination: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(8, 4);
    const { renderer, composites } = record(compositor, destination, true);
    renderDisplayComposite(compositor, renderer, (): void => {}, (): void => {}, 0.5);
    assert.equal(composites.length, 2);
    assert.deepEqual(
      [composites[0]!.target, composites[0]!.outputSRGB, composites[0]!.outputPremultiplied],
      [destination, true, false],
    );
    assert.deepEqual(
      [composites[1]!.copyBacking, composites[1]!.outgoing, composites[1]!.target, composites[1]!.viewport],
      [true, compositor.backing, null, [0, 0, 4, 2]],
    );
    assert.equal(renderer.getRenderTarget(), destination);
  });

  test("restores the saved canvas and the renderer when a source leaves a render target selected", (): void => {
    const compositor: IDisplayCompositor = createDisplayCompositor(8, 4);
    const { renderer, composites } = record(compositor, null, false);
    const stray: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(1, 1);
    assert.throws(
      () => renderDisplayComposite(compositor, renderer, (): void => renderer.setRenderTarget(stray), null, 0.5),
      /A display source callback must leave the default framebuffer selected\./,
    );
    assert.deepEqual(
      composites.map((composite: IComposite): boolean => composite.copyBacking),
      [true],
    );
    assert.equal(renderer.getRenderTarget(), null);
    assert.deepEqual([renderer.autoClear, renderer.toneMapping, renderer.toneMappingExposure], [true, THREE.ACESFilmicToneMapping, 2]);
  });

  test("refuses a closed compositor before touching the renderer", (): void => {
    const compositor: IDisplayCompositor = createDisplayCompositor(8, 4);
    disposeDisplayCompositor(compositor);
    const { renderer, log } = record(compositor, null, false);
    assert.throws(() => renderDisplayComposite(compositor, renderer, (): void => {}, null, 0), /This display compositor is disposed\./);
    assert.deepEqual(log, []);
  });
});
