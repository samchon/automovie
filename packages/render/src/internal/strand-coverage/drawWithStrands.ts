import * as THREE from "three";

import { DIRECT_FAULTS } from "../draw-faults/DIRECT_FAULTS";
import { startSurfaceDrawing } from "../draw-faults/startSurfaceDrawing";
import { applyAuxiliaryMaterial } from "../raster-processing/applyAuxiliaryMaterial";
import { listShownObjects } from "../scene-assembly/listShownObjects";
import { isShaderMaterial } from "../three-kinds/isShaderMaterial";
import type { IStrandLook } from "./IStrandLook";
import type { IStrands } from "./IStrands";
import { MESH_STRANDS } from "./MESH_STRANDS";
import { STRAND_OFFSET } from "./STRAND_OFFSET";
import { prepareStrandLook } from "./prepareStrandLook";

const SINGLE_STRAND_GROUPS: THREE.BufferGeometry["groups"] = [
  { start: 0, count: Infinity, materialIndex: 0 },
  { start: 0, count: Infinity, materialIndex: 1 },
];

/**
 * Draw a beauty picture with every bound mesh of strands as its two parts.
 *
 * The parts are two material groups over the same triangles, put on the mesh
 * for this draw alone. Guide passes, masks, picks, collision and visibility
 * checks therefore read the mesh as it was built. Three draws the solid part
 * with the opaque objects and the thin part after them, against their depth.
 *
 * Strands without offsets are drawn as an ordinary mesh, with a fault on it.
 *
 * @param shown The visible objects of the scene, where the caller lists them.
 */
export function drawWithStrands(
  scene: THREE.Scene,
  draw: () => void,
  shown?: readonly THREE.Object3D[],
): void {
  const report: ReturnType<typeof startSurfaceDrawing> = startSurfaceDrawing(
    scene,
  );
  const restore: Array<() => void> = [];
  try {
    if (scene.overrideMaterial === null)
      for (const object of shown ?? listShownObjects(scene)) {
        if (DIRECT_FAULTS.has(object)) DIRECT_FAULTS.delete(object);
        const strands: IStrands | undefined = MESH_STRANDS.get(
          object as THREE.Mesh,
        );
        if (strands !== undefined) split(object as THREE.Mesh, strands);
      }
    draw();
  } finally {
    for (const step of restore.reverse()) step();
  }

  function split(mesh: THREE.Mesh, strands: IStrands): void {
    const { geometry, material }: THREE.Mesh = mesh;
    // A custom program has no lit fragment to blend, so it draws as it is.
    if (Array.isArray(material)) {
      for (let i: number = 0; i < material.length; ++i)
        if (isShaderMaterial(material[i]!)) return;
    } else if (isShaderMaterial(material)) return;
    if (!geometry.hasAttribute(STRAND_OFFSET)) {
      report(mesh, {
        code: "strand-offsets",
        message: `Strands "${mesh.name}" are drawn without the share of a pixel that each covers, because they have no offsets: set the attribute AutoMovieRenderStrands.OFFSET on their geometry.`,
      });
      return;
    }
    const groups: THREE.BufferGeometry["groups"] = geometry.groups;
    let parts: THREE.Material[];
    let nextGroups: THREE.BufferGeometry["groups"];
    if (!Array.isArray(material)) {
      const look: IStrandLook = prepareStrandLook(strands, material);
      parts = [look.solid, look.thin];
      nextGroups = SINGLE_STRAND_GROUPS;
    } else {
      parts = new Array<THREE.Material>(material.length * 2);
      for (let i: number = 0; i < material.length; ++i) {
        const look: IStrandLook = prepareStrandLook(strands, material[i]!);
        parts[2 * i] = look.solid;
        parts[2 * i + 1] = look.thin;
      }
      nextGroups = new Array<THREE.BufferGeometry["groups"][number]>(
        groups.length * 2,
      );
      for (let i: number = 0; i < groups.length; ++i) {
        const range = groups[i]!;
        const matIndex: number = range.materialIndex ?? 0;
        nextGroups[2 * i] = {
          start: range.start,
          count: range.count,
          materialIndex: 2 * matIndex,
        };
        nextGroups[2 * i + 1] = {
          start: range.start,
          count: range.count,
          materialIndex: 2 * matIndex + 1,
        };
      }
    }
    restore.push(applyAuxiliaryMaterial(mesh, parts));
    restore.push((): void => {
      geometry.groups = groups;
    });
    geometry.groups = nextGroups;
  }
}
