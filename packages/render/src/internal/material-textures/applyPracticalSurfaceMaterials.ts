import type { IAutoMovieFilmView } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { bindShadowMask } from "../environment-lighting/bindShadowMask";
import { isMorphRegionMesh } from "../scene-assembly/isMorphRegionMesh";
import { isMesh } from "../three-kinds/isMesh";
import type { IRestagedMaterial } from "./IRestagedMaterial";
import { RESTAGED_MATERIALS } from "./RESTAGED_MATERIALS";

/**
 * Apply an admitted shot's practical surface cues to built prop instances.
 *
 * Use the surfaces selected by the film reader. Resolve scene node ids to the distinct model objects
 * mounted for those placements, for example by keeping the results supplied
 * to buildScene. Resolve each model-scoped material id to a prepared,
 * geometry- compatible material for that node and part. The host can use
 * AutoMovieRenderMaterial.build with its existing texture resolver and
 * retains ownership of those materials and textures. An initial key can
 * select the part's original material by supplying that same reference.
 *
 * A part is a mesh, or a group whose meshes below all change. A mesh with
 * several materials needs the cue's slot, and only that slot of a copied list
 * changes, so other meshes over the same list keep theirs.
 *
 * This updates only tracked parts. When reusing a mounted scene across shots,
 * call the returned function first, or author opening tracks for parts whose
 * prior shot changed their material.
 *
 * @returns A function that puts the replaced materials back as staged.
 * @throws {Error} A target has no mesh, asks for a slot it does not have or
 *   leaves it open among several, is changed twice, or its selected variant is
 *   unavailable. Nothing is changed then.
 */
export function applyPracticalSurfaceMaterials(
  view: Pick<IAutoMovieFilmView, "practicalSurfaces">,
  resolveNode: (node: string) => IAutoMovieRenderModelObject | undefined,
  resolveMaterial: (
    node: string,
    part: string,
    material: string,
  ) => THREE.Material | undefined,
): () => void {
  // Each mesh's changed slots, with the cue that changes them.
  const changes: Map<
    THREE.Mesh,
    Map<number, { cue: string; material: THREE.Material }>
  > = new Map();
  for (const track of view.practicalSurfaces) {
    const cue: string = `Practical surface "${track.node}" part "${track.part}"${track.slot === undefined ? "" : ` slot ${track.slot}`}`;
    const meshes: THREE.Mesh[] = listPartMeshes(
      resolveNode(track.node)?.parts.get(track.part),
    );
    if (meshes.length === 0) throw new Error(`${cue} has no mesh`);
    const material: THREE.Material | undefined = resolveMaterial(
      track.node,
      track.part,
      track.material,
    );
    if (material === undefined)
      throw new Error(`${cue} has no prepared material "${track.material}"`);

    let found: boolean = false;
    for (const mesh of meshes) {
      const count: number = [readStaged(mesh)].flat().length;
      if (track.slot === undefined && count > 1)
        throw new Error(
          `${cue} draws ${count} materials; name the slot the cue changes`,
        );
      const slot: number = track.slot ?? 0;
      if (!Number.isInteger(slot) || slot < 0 || slot >= count) continue;
      found = true;
      const slots: Map<number, { cue: string; material: THREE.Material }> =
        changes.get(mesh) ?? new Map();
      const other: string | undefined = slots.get(slot)?.cue;
      if (other !== undefined)
        throw new Error(`${cue} changes the same material as ${other}`);
      changes.set(mesh, slots.set(slot, { cue, material }));
    }
    if (!found) throw new Error(`${cue} does not exist`);
  }

  for (const [mesh, slots] of changes) {
    const staged: THREE.Mesh["material"] = readStaged(mesh);
    let next: THREE.Mesh["material"];
    if (Array.isArray(staged)) {
      next = staged.map(
        (material: THREE.Material, slot: number): THREE.Material =>
          slots.get(slot)?.material ?? material,
      );
      // A list that already draws this is kept.
      const { material }: THREE.Mesh = mesh;
      if (
        Array.isArray(material) &&
        material !== staged &&
        next.every((item, slot) => item === material[slot])
      )
        next = material;
    } else next = slots.get(0)!.material;
    RESTAGED_MATERIALS.set(mesh, { staged, written: next });
    draw(mesh, next);
  }

  return (): void => {
    for (const mesh of changes.keys()) {
      const record: IRestagedMaterial | undefined =
        RESTAGED_MATERIALS.get(mesh);
      if (record === undefined) continue;
      RESTAGED_MATERIALS.delete(mesh);
      if (mesh.material === record.written) draw(mesh, record.staged);
    }
  };
}

/** The mesh a part is, or the meshes below the group it is. */
function listPartMeshes(part: THREE.Object3D | undefined): THREE.Mesh[] {
  if (part === undefined) return [];
  if (isMesh(part)) return [part];
  const meshes: THREE.Mesh[] = [];
  part.traverse((object: THREE.Object3D): void => {
    if (isMesh(object) && !isMorphRegionMesh(object)) meshes.push(object);
  });
  return meshes;
}

/** The material a mesh has without cues. */
function readStaged(mesh: THREE.Mesh): THREE.Mesh["material"] {
  const record: IRestagedMaterial | undefined = RESTAGED_MATERIALS.get(mesh);
  return record !== undefined && record.written === mesh.material
    ? record.staged
    : mesh.material;
}

/** Give a mesh its material; its morph region pieces draw the same surface. */
function draw(mesh: THREE.Mesh, material: THREE.Mesh["material"]): void {
  for (const drawn of [mesh, ...mesh.children.filter(isMorphRegionMesh)]) {
    drawn.material = material;
    bindShadowMask(drawn);
  }
}
