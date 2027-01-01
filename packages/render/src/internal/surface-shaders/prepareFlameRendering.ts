import * as THREE from "three";

import type { IAutoMovieRenderFlamesObject } from "../../scene/lighting/IAutoMovieRenderFlamesObject";
import type { IAutoMovieRenderPrepareFlamesProps } from "../../scene/lighting/IAutoMovieRenderPrepareFlamesProps";
import { orderInsideContainers } from "../render-order/orderInsideContainers";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { readBufferAttribute } from "../scene-assembly/readBufferAttribute";
import { flameNodeName } from "../semantic-mask/flameNodeName";
import { needsUint32Index } from "../soft-surface/needsUint32Index";
import { createGlowMaterial } from "./createGlowMaterial";
import { flameMeshGeometry } from "./flameMeshGeometry";

/**
 * Mount resolved geometry once and update the same GPU buffers on each draw.
 *
 * A flame that first appears later in the shot is mounted then, one that is gone is
 * hidden, and a mesh of another size gets new buffers. Buffers are written only for
 * a flame that burns and for a mesh that they do not hold already. A flame whose
 * prop nobody mounted is listed in `missing`, and the others burn.
 */
export function prepareFlameRendering(
  props: IAutoMovieRenderPrepareFlamesProps,
): IAutoMovieRenderFlamesObject {
  type Mesh = THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  type Cue = typeof props.view.flames[number];
  const meshes: Map<string, Mesh> = new Map();
  const held: Map<Mesh, Cue["mesh"]> = new Map();
  const missing: Set<string> = new Set();
  const shot: string = props.view.shotId;
  let disposed: boolean = false;
  function dispose(): void {
    if (disposed) return;
    disposed = true;
    const releases: (() => void)[] = [];
    for (const mesh of meshes.values())
      releases.push(
        (): void => void mesh.removeFromParent(),
        (): void => mesh.geometry.dispose(),
        (): void => mesh.material.dispose(),
      );
    meshes.clear();
    held.clear();
    restoreRenderModeState(releases);
  }

  function mount(cue: Cue): Mesh | null {
    const name: string = flameNodeName(cue.node, cue.id);
    const known: Mesh | undefined = meshes.get(name);
    if (known) return known;
    const parent: THREE.Object3D | undefined = props.resolveNode(
      cue.node,
    )?.object;
    if (!parent) {
      missing.add(name);
      return null;
    }
    missing.delete(name);
    if (!cue.visible) return null;
    const { mesh: burning }: Cue = cue;
    const mesh: Mesh = new THREE.Mesh(
      flameMeshGeometry(burning),
      createGlowMaterial(cue.translucent),
    );
    mesh.geometry.computeBoundingSphere();
    held.set(mesh, burning);
    meshes.set(name, mesh);
    mesh.name = name;
    parent.add(mesh);
    return mesh;
  }

  /** Write the triangles into the buffers that are there, or make new ones for another size. */
  function shape(mesh: Mesh, burning: Cue["mesh"]): void {
    if (held.get(mesh) === burning) return;
    held.delete(mesh);
    const positions: THREE.BufferAttribute = readBufferAttribute(
      mesh.geometry,
      "position",
    );
    const normals: THREE.BufferAttribute = readBufferAttribute(
      mesh.geometry,
      "normal",
    );
    const indices: THREE.BufferAttribute | null = mesh.geometry.index;
    if (positions.array.length !== burning.positions.length ||
        normals.array.length !== (burning.normals?.length ?? 0) ||
        (indices?.count ?? null) !== (burning.indices?.length ?? null) ||
        (indices?.array instanceof Uint16Array &&
          needsUint32Index(burning.indices, positions.count))) {
      const prior: THREE.BufferGeometry = mesh.geometry;
      mesh.geometry = flameMeshGeometry(burning);
      prior.dispose();
    } else {
      positions.copyArray(burning.positions);
      positions.clearUpdateRanges();
      mesh.geometry.boundingBox = null;
      positions.needsUpdate = true;
      if (burning.normals) {
        normals.copyArray(burning.normals);
        normals.clearUpdateRanges();
        normals.needsUpdate = true;
      }
      if (indices && burning.indices) {
        indices.copyArray(burning.indices);
        indices.clearUpdateRanges();
        indices.needsUpdate = true;
      }
    }
    mesh.geometry.computeBoundingSphere();
    held.set(mesh, burning);
  }

  function apply(view: IAutoMovieRenderPrepareFlamesProps["view"]): void {
    if (disposed || view.shotId !== shot)
      throw new Error("The flame mount does not belong to this shot.");
    const before: ReadonlySet<Mesh> = new Set(meshes.values());
    const shown: Set<Mesh> = new Set();
    for (const cue of view.flames) {
      const mesh: Mesh | null = mount(cue);
      if (mesh === null) continue;
      shown.add(mesh);
      const { position, rotation } = cue.frame;
      mesh.position.copy(position);
      mesh.quaternion.copy(rotation);
      mesh.visible = cue.visible;
      const { color, luminance } = cue.emission;
      mesh.material.color.setRGB(color.r, color.g, color.b).multiplyScalar(
        luminance,
      );
      if (cue.visible && before.has(mesh)) shape(mesh, cue.mesh);
    }
    for (const mesh of meshes.values()) {
      if (!shown.has(mesh)) mesh.visible = false;
      // A flame is seen through the glass around it.
      if (!before.has(mesh)) orderInsideContainers(mesh, mesh.parent!);
    }
  }
  try {
    apply(props.view);
    return {
      apply,
      dispose,
      get missing(): readonly string[] {
        return [...missing];
      },
    };
  } catch (error) {
    return restoreRenderModeState([dispose], { error });
  }
}
