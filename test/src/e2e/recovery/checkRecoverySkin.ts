import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshPiece,
  IAutoMovieModel,
} from "@automovie/interface";
import assert from "node:assert/strict";

/**
 * Require one closed skin in one piece, with something drawn at the end of every
 * limb.
 *
 * No part is named. A thumb, an ear or a lip that hangs loose is a second piece,
 * and a digit that is missing leaves the last link of its chain without a
 * vertex. The mouth, the nostrils and the pockets of the eyes are walls of the
 * same sheet, so no edge is open.
 *
 * @param surface The skin, whose seams share their indices.
 * @param model The drawn figure with its rig.
 */
export function checkRecoverySkin(
  surface: IAutoMovieMesh,
  model: IAutoMovieModel,
): void {
  // Two sheets that only touch share no index, so a corner is its own identity.
  // A triangle without an area joins nothing.
  const { positions, indices } = surface;
  assert.ok(indices);
  const corners: number[] = [...indices];
  const degenerate: number[] = [];
  for (let i: number = 0; i < indices.length; i += 3)
    if (!hasArea(positions, indices, i)) {
      corners.fill(-1, i, i + 3);
      degenerate.push(i / 3);
    }
  const pieces: IAutoMovieMeshPiece[] =
    AutoMovieGeometryMeshInspectionOperations.measureMeshPieces(
      surface,
      false,
      {
        indices,
        corners,
        degenerate,
        identities: positions.length / 3,
      },
    );
  assert.equal(
    pieces.length,
    1,
    `The skin has pieces of ${pieces.map(({ faces }): number => faces).join(", ")} triangles.`,
  );
  assert.equal(
    countOpenEdges(indices, positions.length / 3),
    0,
    "Edges of the skin that do not run once each way",
  );

  // A link may also carry an eye or the tongue, which have their own meshes.
  assert.ok(model.rig);
  const { links, joints: holders } = model.rig.rig;
  const inner: Set<string> = new Set(holders?.map(({ parent }): string => parent));
  const carrying: Set<string> = new Set();
  for (const { attachedBone, geometry } of model.parts) {
    if (attachedBone) carrying.add(attachedBone);
    if (geometry.type !== "mesh" || !geometry.mesh.skin) continue;
    const { joints, boneIndices, weights } = geometry.mesh.skin;
    for (let i: number = 0; i < weights.length; ++i)
      if (weights[i]! > 0) carrying.add(joints[boneIndices[i]!]!);
  }
  assert.deepEqual(
    links.map(({ id }): string => id)
      .filter((id: string): boolean => !inner.has(id) && !carrying.has(id)),
    [],
    "Links at the end of a chain that carry nothing",
  );
}

/**
 * Count the edges that a triangle runs along without exactly one other triangle
 * running back. A triangle without an area counts as well, for its neighbours
 * meet along it.
 */
function countOpenEdges(indices: ArrayLike<number>, vertices: number): number {
  const runs: Map<number, number> = new Map();
  for (let i: number = 0; i < indices.length; ++i) {
    const next: number = i % 3 === 2 ? i - 2 : i + 1;
    const edge: number = indices[i]! * vertices + indices[next]!;
    runs.set(edge, (runs.get(edge) ?? 0) + 1);
  }
  let open: number = 0;
  for (const [edge, count] of runs) {
    const from: number = Math.floor(edge / vertices);
    if (count !== 1 || runs.get((edge % vertices) * vertices + from) !== 1) ++open;
  }
  return open;
}

/** Whether the triangle that starts at an index entry has a finite area above zero. */
function hasArea(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  start: number,
): boolean {
  const [a, b, c]: number[] = [0, 1, 2].map(
    (corner): number => 3 * indices[start + corner]!,
  );
  const x: number = positions[b!]! - positions[a!]!;
  const y: number = positions[b! + 1]! - positions[a! + 1]!;
  const z: number = positions[b! + 2]! - positions[a! + 2]!;
  const u: number = positions[c!]! - positions[a!]!;
  const v: number = positions[c! + 1]! - positions[a! + 1]!;
  const w: number = positions[c! + 2]! - positions[a! + 2]!;
  const twice: number = Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u);
  return Number.isFinite(twice) && twice > 0;
}
