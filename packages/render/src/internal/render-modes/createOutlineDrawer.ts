import * as THREE from "three";

import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { captureFramebufferRestore } from "../raster-processing/captureFramebufferRestore";
import { createScreenPlane } from "../raster-processing/createScreenPlane";
import { OUTLINE_SHADERS } from "./OUTLINE_SHADERS";

/**
 * Open what draws a scene under the outline pass: its surfaces into a picture of
 * depths, bodies and normals, and from that the lines into the renderer's
 * current target, white on black.
 *
 * The lines have the width in pixels at every distance and size of the bodies.
 * The renderer's destination, raster rectangle and clearing are put back before
 * a draw returns or throws.
 */
export function createOutlineDrawer(): IAutoMovieRenderPass.IDrawer {
  const nearest: THREE.RenderTargetOptions = {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    generateMipmaps: false,
    format: THREE.RGBAFormat,
  };
  // A half float holds a distance of two metres only to a millimetre.
  const bodies: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(1, 1, {
    ...nearest,
    count: 2,
    type: THREE.FloatType,
  });
  const marks: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(1, 1, {
    ...nearest,
    depthBuffer: false,
  });
  const spans: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(1, 1, {
    ...nearest,
    depthBuffer: false,
    type: THREE.HalfFloatType,
  });
  const reach: THREE.IUniform<number> = { value: 0 };
  const lines: THREE.RawShaderMaterial = program(OUTLINE_SHADERS.lines, {
    tBody: { value: bodies.textures[0] },
    tTurn: { value: bodies.textures[1] },
    uInverse: { value: new THREE.Matrix4() },
    uStraight: { value: false },
    uBodies: { value: true },
    uSteps: { value: true },
    uFolds: { value: true },
    uTurn: { value: 0 },
  });
  const rows: THREE.RawShaderMaterial = program(OUTLINE_SHADERS.rows, {
    tLines: { value: marks.texture },
    uReach: reach,
  });
  const strokes: THREE.RawShaderMaterial = program(OUTLINE_SHADERS.strokes, {
    tRows: { value: spans.texture },
    uReach: reach,
    uWidth: { value: 1 },
    uOrigin: { value: new THREE.Vector2() },
  });
  const quad: THREE.Mesh<THREE.PlaneGeometry, THREE.RawShaderMaterial> =
    new THREE.Mesh(createScreenPlane("position"), lines);
  quad.frustumCulled = false;
  const frame: THREE.Scene = new THREE.Scene().add(quad);
  const still: THREE.OrthographicCamera = new THREE.OrthographicCamera(
    -1,
    1,
    1,
    -1,
    0,
    1,
  );

  return {
    draw: (
      { renderer, scene, camera, values }: IAutoMovieRenderPass.IDrawProps,
    ): void => {
      if (renderer.getContext().getExtension("EXT_color_buffer_float") === null)
        throw new Error(
          "The outline pass needs EXT_color_buffer_float, which this WebGL2 context does not offer.",
        );
      const view: THREE.Vector4 = renderer.getCurrentViewport(new THREE.Vector4());
      const width: number = Number(values.width);
      for (const target of [bodies, marks, spans])
        target.setSize(view.z, view.w);
      lines.uniforms.uInverse!.value.copy(camera.projectionMatrixInverse);
      lines.uniforms.uStraight!.value = camera.projectionMatrix.elements[15] === 1;
      lines.uniforms.uBodies!.value = values.bodies;
      lines.uniforms.uSteps!.value = values.steps;
      lines.uniforms.uFolds!.value = values.folds;
      lines.uniforms.uTurn!.value = Math.cos(THREE.MathUtils.degToRad(Number(values.angle)));
      reach.value = Math.ceil(0.5 * width + 0.5);
      strokes.uniforms.uWidth!.value = width;
      strokes.uniforms.uOrigin!.value.set(view.x, view.y);

      const restore: () => void = captureFramebufferRestore(renderer);
      const autoClear: boolean = renderer.autoClear;
      let restored: boolean = false;
      function giveBack(): void {
        if (restored) return;
        restored = true;
        renderer.autoClear = autoClear;
        restore();
      }
      try {
        renderer.autoClear = true;
        renderer.setRenderTarget(bodies);
        renderer.render(scene, camera);
        quad.material = lines;
        renderer.setRenderTarget(marks);
        renderer.render(frame, still);
        quad.material = rows;
        renderer.setRenderTarget(spans);
        renderer.render(frame, still);
        giveBack();
        quad.material = strokes;
        renderer.render(frame, still);
      } finally {
        giveBack();
      }
    },
    dispose: (): void => {
      for (
        const owned of
        [bodies, marks, spans, lines, rows, strokes, quad.geometry]
      )
        owned.dispose();
    },
  };
}

function program(
  fragmentShader: string,
  uniforms: Record<string, THREE.IUniform>,
): THREE.RawShaderMaterial {
  return new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: OUTLINE_SHADERS.vertex,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    blending: THREE.NoBlending,
  });
}
