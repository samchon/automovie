import * as THREE from "three";

import { hasGeometryMorphTargets } from "../scene-assembly/hasGeometryMorphTargets";
import { readSparseMorphLayout } from "../scene-assembly/readSparseMorphLayout";
import { isBatchedMesh } from "../three-kinds/isBatchedMesh";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { IRigidPiece } from "./IRigidPiece";

/**
 * List what a part draws, so that each piece has one material and one place.
 *
 * A part with several materials gives a piece for each group, and an instanced one a
 * piece for each placement. A skin and morph targets stay at rest. What cannot be
 * drawn in this way is told, with the field of the part, and the rest is listed.
 */
export function listRigidPieces(
  mesh: THREE.Mesh,
  part: number,
  tell: (field: string, value: unknown, reason: string, fix: string) => void,
): readonly IRigidPiece[] {
  const { geometry, material }: THREE.Mesh = mesh;
  if (isBatchedMesh(mesh)) {
    tell(
      "geometry",
      mesh.name,
      "has a nested batch of several shapes, which is left out.",
      "Supply its shapes as parts of their own.",
    );
    return [];
  }
  const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined = geometry.getAttribute(
    "position",
  );
  if (position === undefined) {
    tell(
      "geometry.position",
      mesh.name,
      "has a source mesh with no vertex positions, which is left out.",
      "Supply a source mesh with its vertex positions.",
    );
    return [];
  }
  const skinned: boolean = isSkinnedMesh(mesh);
  if (skinned)
    tell("skin", mesh.name, "has a skinned source mesh, which is drawn at rest and does not bend.",
      "Choose a model of rigid parts for this instanced tier.");
  const morphed: boolean = hasGeometryMorphTargets(geometry) ||
    readSparseMorphLayout(geometry) !== undefined;
  if (morphed)
    tell("geometry.morphAttributes", mesh.name, "has morph-target source geometry, which is drawn without its targets.",
      "Bake the shape of the mesh before it is instanced.");
  const color: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined = geometry.getAttribute(
    "color",
  );
  const colorless: boolean = color !== undefined &&
    ((color.itemSize !== 3 &&
      color.itemSize !== 4) ||
      color.count !== position.count);
  if (colorless)
    tell("geometry.color", { components: color!.itemSize, vertices: color!.count },
      "needs one RGB or RGBA colour per vertex, and is drawn without them.",
      "Supply RGB or RGBA colours for every vertex in the source geometry.");

  const places: readonly THREE.Matrix4[] = isInstancedMesh(mesh)
    ? Array.from({ length: mesh.count }, (_, i): THREE.Matrix4 => {
        const place: THREE.Matrix4 = new THREE.Matrix4();
        mesh.getMatrixAt(i, place);
        return place.premultiply(mesh.matrixWorld);
      })
    : [mesh.matrixWorld];
  if (isInstancedMesh(mesh) && mesh.instanceColor !== null)
    tell("instanceColor", mesh.name, "has a nested batch with a colour for each placement, which is drawn in the colour of its material.",
      "Supply the placements as parts with materials of their own.");

  const total: number = geometry.index?.count ?? position.count;
  const from: number = Math.max(geometry.drawRange.start, 0);
  const to: number = Math.min(
    geometry.drawRange.start + geometry.drawRange.count,
    total,
  );
  const draws: readonly Pick<IRigidPiece, "material" | "range">[] = Array.isArray(
    material,
  )
    ? geometry.groups.flatMap(({ start, count, materialIndex = 0 }) => {
        const own: THREE.Material | undefined = material[materialIndex];
        const first: number = Math.max(start, from);
        const last: number = Math.min(start + count, to);
        return own === undefined || last <= first
          ? []
          : [{ material: own, range: { start: first, count: last - first } }];
      })
    : [{ material }];
  if (draws.length === 0)
    tell("material", (material as THREE.Material[]).length, "has a multi-material source mesh whose groups draw nothing, so it is left out.",
      "Give each material a group of the geometry.");
  return places.flatMap((matrix) => draws.map((draw): IRigidPiece =>
    ({ ...draw, mesh, part, matrix, colorless, frozen: skinned || morphed })));
}
