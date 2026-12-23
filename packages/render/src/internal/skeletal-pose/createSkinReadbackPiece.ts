import * as THREE from "three";

import type { ISkinReadbackPiece } from "./ISkinReadbackPiece";
import type { ISparseMorphUniforms } from "./ISparseMorphUniforms";
import type { PosedSkinnedMesh } from "./PosedSkinnedMesh";
import { SPARSE_MORPH_UNIFORMS } from "./SPARSE_MORPH_UNIFORMS";
import { applySparseMorphVertex } from "./applySparseMorphVertex";
import { createSparseMorphUniforms } from "./createSparseMorphUniforms";
import { releaseSparseMorphInfluences } from "./releaseSparseMorphInfluences";
import { dualQuaternionSkinningVertex } from "./dualQuaternionSkinningVertex";
import { eightSlotLinearSkinningVertex } from "./eightSlotLinearSkinningVertex";

/**
 * Route Three's skin and morph chunks, plus AutoMovie's CSR sparse morph
 * position and normal evaluation, to one pixel per vertex index.
 *
 * WebGL2 gl_VertexID includes the index lookup, so repeated triangle corners
 * land on the same pixel. Points reuse the geometry's sparse morph textures
 * (or Three's morph texture for stock geometries) and skeleton uniforms
 * without changing the live mesh or drawing its material. `readMode == 0`
 * writes posed mesh-local `transformed` positions and `readMode == 1` writes
 * posed mesh-local `objectNormal` directions; a per-draw `sentinel` uniform
 * written to alpha verifies coverage without clearing the host readback buffer
 * between pieces (#5149, #5151 B7).
 */
export function createSkinReadbackPiece(
  part: string,
  mesh: PosedSkinnedMesh,
  side: number,
): ISkinReadbackPiece {
  const source: string = /* glsl */ `
    #include <common>
    #include <morphtarget_pars_vertex>
    #include <skinning_pars_vertex>
    varying vec3 localValue;
    uniform int side;
    uniform int readMode;
    void main() {
      #include <beginnormal_vertex>
      #include <morphnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <morphtarget_vertex>
      #include <skinning_vertex>
      localValue = readMode == 0 ? transformed : objectNormal;
      vec2 pixel = vec2(gl_VertexID % side, gl_VertexID / side);
      gl_Position = vec4((pixel + 0.5) * (2.0 / float(side)) - 1.0, 0.0, 1.0);
      gl_PointSize = 1.0;
    }
  `;
  const eightSlot: boolean =
    mesh.geometry.getAttribute("skinIndex1") !== undefined;
  const skinnedShader: string =
    mesh.method === "dual-quaternion"
      ? dualQuaternionSkinningVertex(source)
      : eightSlot
        ? eightSlotLinearSkinningVertex(source)
        : source;
  const vertexShader: string = applySparseMorphVertex(skinnedShader);
  const sparseUniforms: ISparseMorphUniforms = createSparseMorphUniforms();
  const material: THREE.ShaderMaterial = new THREE.ShaderMaterial({
    uniforms: {
      side: { value: side },
      sentinel: { value: 1 },
      readMode: { value: 0 },
      ...sparseUniforms,
    },
    ...(eightSlot ? { defines: { AUTOMOVIE_SKINNING_8: 1 } } : {}),
    vertexShader,
    fragmentShader: /* glsl */ `
      varying vec3 localValue;
      uniform float sentinel;
      void main() {
        gl_FragColor = vec4(localValue, sentinel);
      }
    `,
    blending: THREE.NoBlending,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  SPARSE_MORPH_UNIFORMS.set(material, sparseUniforms);
  material.addEventListener("dispose", (): void =>
    releaseSparseMorphInfluences(sparseUniforms),
  );
  const points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> =
    new THREE.Points(mesh.geometry, material);
  Object.assign(points, {
    isSkinnedMesh: true,
    skeleton: mesh.skeleton,
    bindMatrix: mesh.bindMatrix,
    bindMatrixInverse: mesh.bindMatrixInverse,
    frustumCulled: false,
  });
  return {
    part,
    mesh,
    points,
    positions: new Float32Array(
      3 * mesh.geometry.getAttribute("position").count,
    ),
  };
}
