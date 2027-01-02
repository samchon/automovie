import * as THREE from "three";

import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { identifyVertexDeformations } from "../vertex-deformation/identifyVertexDeformations";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import { FLOW_TEXTURE_SIZE } from "./FLOW_TEXTURE_SIZE";
import type { IFlowState } from "./IFlowState";
import type { IFlowSurface } from "./IFlowSurface";
import { makeFlowVertexMaterial } from "./makeFlowVertexMaterial";
import { standInForMesh } from "./standInForMesh";

/**
 * Draw the clip position of every vertex of the listed meshes into its texel.
 *
 * Meshes with the same deformations share a material. One that no mesh of this
 * second needs is given back.
 */
export function drawFlowVertices(
  places: IFlowState["places"],
  deformationIds: IFlowState["deformationIds"],
  target: THREE.WebGLRenderTarget,
  renderer: THREE.WebGLRenderer,
  camera: THREE.Camera,
  surfaces: readonly IFlowSurface[],
): void {
  const texels: number = surfaces.reduce(
    (most: number, { offset, vertices, copies }: IFlowSurface): number =>
      offset < 0 ? most : Math.max(most, offset + vertices * copies),
    1,
  );
  // The picture only grows, so a crowd that comes and goes costs no new one.
  target.setSize(
    FLOW_TEXTURE_SIZE,
    Math.max(target.height, Math.ceil(texels / FLOW_TEXTURE_SIZE)),
  );
  const stage: THREE.Scene = new THREE.Scene();
  stage.matrixWorldAutoUpdate = false;
  const drawn: Map<THREE.Object3D, IFlowSurface> = new Map();
  const needed: Set<string> = new Set();
  for (const surface of surfaces) {
    if (surface.offset < 0) continue;
    const deformations: readonly IVertexDeformation[] = readVertexDeformations(
      surface.mesh,
    );
    const key: string = identifyVertexDeformations(deformations, deformationIds);
    needed.add(key);
    let material: THREE.ShaderMaterial | undefined = places.get(key);
    if (material === undefined) {
      material = makeFlowVertexMaterial(deformations);
      material.userData.flowUniforms = material.onBeforeRender;
      places.set(key, material);
    }
    const points: THREE.Object3D = standInForMesh(surface.mesh, material, {
      points: true,
      copies: surface.copies,
    });
    drawn.set(points, surface);
    // `add` would take the object out of its parent, which is the mesh's own.
    stage.children.push(points);
  }
  for (const [key, material] of places) {
    if (!needed.has(key)) {
      places.delete(key);
      material.dispose();
      continue;
    }
    // The deformations look their state up by the mesh, not by what stands in.
    const fill: THREE.Material["onBeforeRender"] = material.userData.flowUniforms;
    material.onBeforeRender = (
      gl,
      scene,
      view,
      geometry,
      object,
      group,
    ): void => {
      const surface: IFlowSurface = drawn.get(object)!;
      fill.call(material, gl, scene, view, geometry, surface.mesh, group);
      material.uniforms.uFlowSize!.value.set(target.width, target.height);
      material.uniforms.uFlowOffset!.value = surface.offset;
      material.uniforms.uFlowVertices!.value = surface.vertices;
      material.uniformsNeedUpdate = true;
    };
  }
  renderer.setRenderTarget(target);
  renderer.render(stage, camera);
}
