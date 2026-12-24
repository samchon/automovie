import type { IAutoMovieMesh, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";

import type { IStagedFold } from "./IStagedFold";

/**
 * List what the surface of a skin follows: the two sides of every contact that is
 * resolved, and with correctives or strain each joint between the bones of the
 * skin.
 *
 * Both links of a contact are seen from each other, because the further point
 * decides how fast they close.
 *
 * @param rest The bones of the model at rest, in the axes of the mesh.
 * @param linkOf Number of the link that carries a bone.
 * @param parentOf Number of the link above a link, -1 above the root.
 */
export function listStagedFolds(
  { positions, skin, contact }: Pick<IAutoMovieMesh, "positions" | "skin" | "contact">,
  rest: readonly IAutoMovieResolvedBone[],
  linkOf: (bone: string) => number,
  parentOf: (link: number) => number,
): readonly IStagedFold[] {
  const origins: ReadonlyMap<string, IAutoMovieVector3> = new Map(rest.map(({ bone, worldPosition }): [string, IAutoMovieVector3] => [bone, worldPosition]));
  function distance(vertex: number, bone: string): number {
    const origin: IAutoMovieVector3 | undefined = origins.get(bone);
    return origin ? Math.hypot(positions[3 * vertex]! - origin.x, positions[3 * vertex + 1]! - origin.y, positions[3 * vertex + 2]! - origin.z) : 0;
  }
  const folds: Map<string, IStagedFold> = new Map();
  function add(from: number, to: number, radius: number): void {
    if (from === to) return;
    const key: string = `${from}:${to}`;
    folds.set(key, { from, to, radius: Math.max(radius, folds.get(key)?.radius ?? 0) });
  }
  if (contact) {
    const { carriers, pairs, vertexRegions } = contact;
    const radii: number[] = carriers.map((): number => 0);
    for (let vertex: number = 0; vertex < vertexRegions.length; ++vertex) {
      const region: number = vertexRegions[vertex]!;
      if (region >= 0) radii[region] = Math.max(radii[region]!, distance(vertex, carriers[region]!));
    }
    for (const [a, b] of pairs) {
      add(linkOf(carriers[a]!), linkOf(carriers[b]!), radii[b]!);
      add(linkOf(carriers[b]!), linkOf(carriers[a]!), radii[a]!);
    }
  }
  if (skin && (skin.correctives || skin.strain)) {
    const { influences = 4, joints, boneIndices, weights } = skin;
    const radii: number[] = joints.map((): number => 0);
    for (let slot: number = 0; slot < weights.length; ++slot) {
      const joint: number = boneIndices[slot]!;
      if (weights[slot]! > 0) radii[joint] = Math.max(radii[joint]!, distance(Math.floor(slot / influences), joints[joint]!));
    }
    for (const [joint, radius] of radii.entries()) {
      const link: number = linkOf(joints[joint]!);
      if (radius > 0 && parentOf(link) >= 0) add(parentOf(link), link, radius);
    }
  }
  return [...folds.values()];
}
