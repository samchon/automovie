import * as THREE from "three";

import { readSkinRest } from "../scene-assembly/readSkinRest";
import { readSkinSlopes } from "../scene-assembly/readSkinSlopes";
import { DRAW_BINDINGS } from "./DRAW_BINDINGS";
import type { ISkinReadbackPiece } from "./ISkinReadbackPiece";
import type { ISparseMorphUniforms } from "./ISparseMorphUniforms";
import type { PosedSkinnedMesh } from "./PosedSkinnedMesh";
import { SPARSE_MORPH_UNIFORMS } from "./SPARSE_MORPH_UNIFORMS";
import { applySparseMorphVertex } from "./applySparseMorphVertex";
import { createSkinRestBinding } from "./createSkinRestBinding";
import { createSkinRestUniforms } from "./createSkinRestUniforms";
import { createSkinSlopeBinding } from "./createSkinSlopeBinding";
import { createSkinSlopeUniforms } from "./createSkinSlopeUniforms";
import { createSparseMorphBinding } from "./createSparseMorphBinding";
import { createSparseMorphUniforms } from "./createSparseMorphUniforms";
import { dualQuaternionSkinningVertex } from "./dualQuaternionSkinningVertex";
import { releaseSparseMorphInfluences } from "./releaseSparseMorphInfluences";
import { skinNormalVertex } from "./skinNormalVertex";
import { skinRestVertex } from "./skinRestVertex";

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
  const rest: boolean = readSkinRest(mesh.geometry) !== undefined;
  const skinned: string =
    mesh.method === "dual-quaternion"
      ? dualQuaternionSkinningVertex(source)
      : source;
  const blended: string = rest ? skinRestVertex(skinned) : skinned;
  const vertexShader: string = applySparseMorphVertex(
    readSkinSlopes(mesh.geometry) === undefined
      ? blended
      : skinNormalVertex(blended),
  );
  const sparseUniforms: ISparseMorphUniforms = createSparseMorphUniforms();
  const restUniforms: ReturnType<typeof createSkinRestUniforms> =
    createSkinRestUniforms();
  const slopeUniforms: ReturnType<typeof createSkinSlopeUniforms> =
    createSkinSlopeUniforms();
  const material: THREE.ShaderMaterial = new THREE.ShaderMaterial({
    uniforms: {
      side: { value: side },
      sentinel: { value: 1 },
      readMode: { value: 0 },
      ...sparseUniforms,
      ...restUniforms,
      ...slopeUniforms,
    },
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
  DRAW_BINDINGS.set(material, [
    createSparseMorphBinding(sparseUniforms),
    createSkinRestBinding(restUniforms),
    createSkinSlopeBinding(slopeUniforms),
  ]);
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
