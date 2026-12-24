import { AutoMovieFilmRenderNode } from "@automovie/film";
import * as THREE from "three";

import type { IAutoMovieRenderFlamesObject } from "../../scene/lighting/IAutoMovieRenderFlamesObject";
import type { IAutoMovieRenderPrepareFlamesProps } from "../../scene/lighting/IAutoMovieRenderPrepareFlamesProps";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { orderInsideContainers } from "../render-order/orderInsideContainers";
import { readBufferAttribute } from "../scene-assembly/readBufferAttribute";
import { createFlameMaterial } from "./createFlameMaterial";
import { flameMeshGeometry } from "./flameMeshGeometry";

/** Mount resolved geometry once and update the same GPU buffers on each draw. */
export function prepareFlameRendering(
  props: IAutoMovieRenderPrepareFlamesProps,
): IAutoMovieRenderFlamesObject {
  type Mesh = THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  const meshes: Mesh[] = [];
  const mounted: Pick<typeof props.view.flames[number], "node" | "id">[] = [];
  const shot: string = props.view.shotId;
  let disposed: boolean = false;
  function dispose(): void {
    if (disposed) return;
    disposed = true;
    for (const mesh of meshes) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }

  function apply(view: IAutoMovieRenderPrepareFlamesProps["view"]): void {
    if (disposed || view.shotId !== shot || view.flames.length !== meshes.length)
      throw new Error("The flame mount does not belong to this shot.");
    for (const [index, cue] of view.flames.entries()) {
      const mesh: Mesh = meshes[index]!;
      const { node, id } = mounted[index]!;
      if (node !== cue.node || id !== cue.id)
        throw new Error("The flame placement changed within the shot.");
      const { position, rotation } = cue.frame;
      mesh.position.copy(position);
      mesh.quaternion.copy(rotation);
      mesh.visible = cue.visible;
      const { color, luminance } = cue.emission;
      mesh.material.color.setRGB(color.r, color.g, color.b).multiplyScalar(luminance);
      const positions: THREE.BufferAttribute = readBufferAttribute(mesh.geometry, "position");
      const normals: THREE.BufferAttribute = readBufferAttribute(mesh.geometry, "normal");
      const indices: THREE.BufferAttribute | null = mesh.geometry.index;
      if (positions.array.length !== cue.mesh.positions.length ||
          normals.array.length !== cue.mesh.normals?.length ||
          (indices?.count ?? null) !== (cue.mesh.indices?.length ?? null))
        throw new Error("The flame topology changed within the shot.");
      positions.copyArray(cue.mesh.positions);
      normals.copyArray(cue.mesh.normals);
      normals.needsUpdate = true;
      positions.needsUpdate = true;
      if (indices && cue.mesh.indices) {
        indices.copyArray(cue.mesh.indices);
        indices.needsUpdate = true;
      }
      mesh.geometry.computeBoundingSphere();
    }
  }
  try {
    for (const cue of props.view.flames) {
      const name: string = AutoMovieFilmRenderNode.autoMovieFlameNodeName(cue.node, cue.id);
      const object: IAutoMovieRenderModelObject | undefined = props.resolveNode(cue.node);
      if (!object) throw new Error(`Flame "${name}" has no mounted prop`);
      const mesh: Mesh = new THREE.Mesh(
        flameMeshGeometry(cue.mesh),
        createFlameMaterial(cue.emission.color, cue.emission.luminance),
      );
      meshes.push(mesh);
      mounted.push({ node: cue.node, id: cue.id });
      mesh.name = name;
      object.object.add(mesh);
    }
    apply(props.view);
    // A flame is seen through the glass around it.
    for (const mesh of meshes) orderInsideContainers(mesh, mesh.parent!);
    return { apply, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}
