import type * as THREE from "three";

import { joinPieceMorph } from "../skeletal-pose/joinPieceMorph";
import type { IPartMorphSupport } from "./IPartMorphSupport";
import type { IPreparedShapePart } from "./IPreparedShapePart";
import type { IShapeMorphDeltaWorkspace } from "./IShapeMorphDeltaWorkspace";
import type { IShapeMorphWriteStats } from "./IShapeMorphWriteStats";
import type { ISparseMorphLayout } from "./ISparseMorphLayout";
import { growMorphLayout } from "./growMorphLayout";
import { ownShapePieceGeometry } from "./ownShapePieceGeometry";
import { readSparseMorphLayout } from "./readSparseMorphLayout";

/**
 * Give one instance's pieces entries for the vertices that its morph targets
 * begin to move, before their deltas are written.
 *
 * Each piece that holds such a vertex takes a layout with the added entries
 * and releases the one it owned before; the template keeps its own, so its
 * other instances draw as they did. The next draw reads the layout that the
 * geometry holds then, so no frame mixes the two. A target that reaches a piece
 * of a split skin for the first time joins that piece at the weight it has on
 * the pieces that carry it.
 *
 * @param grown The added vertices by target name; they join `support`.
 */
export function widenShapeMorphs(
  part: IPreparedShapePart,
  grown: ReadonlyMap<string, IPartMorphSupport>,
  support: ReadonlyMap<string, IPartMorphSupport>,
  ownedGeometries: THREE.BufferGeometry[],
  ownedMorphLayouts: ISparseMorphLayout[],
  workspace: IShapeMorphDeltaWorkspace,
  stats?: IShapeMorphWriteStats,
): void {
  const meshes: readonly THREE.Mesh[] = part.pieces.map(
    (piece): THREE.Mesh => piece.mesh,
  );
  const order: readonly string[] = [...part.targetNames];
  const orderIndex: Map<string, number> = new Map();
  for (let i: number = 0; i < order.length; ++i) {
    const name: string = order[i]!;
    if (!orderIndex.has(name)) orderIndex.set(name, i);
  }
  for (const piece of part.pieces) {
    const current: ISparseMorphLayout | undefined = readSparseMorphLayout(
      piece.mesh.geometry,
    );
    const layout: ISparseMorphLayout | undefined = growMorphLayout(
      current,
      piece.mesh.geometry.getAttribute("position").count,
      piece.mesh.geometry.userData.automovieSourceVertices as
        | Int32Array
        | undefined,
      grown,
    );
    if (layout === undefined) continue;
    if (stats !== undefined && piece.mesh.geometry === piece.geometry)
      stats.geometriesDetached += 1;
    const geometry: THREE.BufferGeometry = ownShapePieceGeometry(
      piece,
      ownedGeometries,
    );
    const at: number =
      current === undefined ? -1 : ownedMorphLayouts.indexOf(current);
    if (at === -1) {
      ownedMorphLayouts.push(layout);
      if (stats !== undefined) stats.morphLayoutsDetached += 1;
    } else {
      ownedMorphLayouts[at] = layout;
      current!.dispose();
    }
    geometry.userData.automovieMorphLayout = layout;
    workspace.pieceCaches.delete(piece);
    joinPieceMorph(piece.mesh, layout, meshes, order, orderIndex);
  }
  for (const [name, { posBits, normBits }] of grown) {
    const known: IPartMorphSupport = support.get(name)!;
    for (let i: number = 0; i < posBits.length; ++i) {
      known.posBits[i] = known.posBits[i]! | posBits[i]!;
      known.normBits[i] = known.normBits[i]! | normBits[i]!;
    }
  }
}
