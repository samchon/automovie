import type {
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISkinReaches } from "./ISkinReaches";

/**
 * Measure how far the skin of each side of a fold lies from the origin of the bone
 * that carries it, which is the lever that a turn of the bone moves it by.
 *
 * The regions of a contact have one, and with correctives or strain so has each
 * joint of the skin. Without them a list is empty, because no fold reads it.
 *
 * @param rest The bones of the model at rest, in the axes of the mesh.
 */
export function measureSkinReaches(
  { positions, skin, contact }: Pick<IAutoMovieMesh, "positions" | "skin" | "contact">,
  rest: readonly IAutoMovieResolvedBone[],
): ISkinReaches {
  const origins: ReadonlyMap<string, IAutoMovieVector3> = new Map(
    rest.map(({ bone, worldPosition }): [string, IAutoMovieVector3] => [
      bone,
      worldPosition,
    ]),
  );
  function distance(vertex: number, bone: string): number {
    const origin: IAutoMovieVector3 | undefined = origins.get(bone);
    return origin
      ? Math.hypot(
          positions[3 * vertex]! - origin.x,
          positions[3 * vertex + 1]! - origin.y,
          positions[3 * vertex + 2]! - origin.z,
        )
      : 0;
  }
  const regions: number[] = [];
  if (contact) {
    const { carriers, vertexRegions } = contact;
    regions.push(...carriers.map((): number => 0));
    for (let vertex: number = 0; vertex < vertexRegions.length; ++vertex) {
      const region: number = vertexRegions[vertex]!;
      if (region >= 0)
        regions[region] =
          Math.max(regions[region]!, distance(vertex, carriers[region]!));
    }
  }
  const bones: number[] = [];
  if (skin && (skin.correctives || skin.strain)) {
    const { influences = 4, joints, boneIndices, weights } = skin;
    bones.push(...joints.map((): number => 0));
    for (let slot: number = 0; slot < weights.length; ++slot) {
      const joint: number = boneIndices[slot]!;
      if (weights[slot]! > 0)
        bones[joint] =
          Math.max(bones[joint]!, distance(Math.floor(slot / influences), joints[joint]!));
    }
  }
  return { regions, joints: bones };
}
