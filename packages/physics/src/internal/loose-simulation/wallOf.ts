import type { ILooseCase } from "./ILooseCase";
import type { ILooseWall } from "./ILooseWall";

/** Read what a matter and a solid do at one point of the matter, by the material there. */
export function wallOf(
  { meshes }: Pick<ILooseCase, "meshes">,
  wall: ILooseWall,
  point: number,
): ILooseWall {
  return wall.runs?.[meshes!.kinds[point]] ?? wall;
}
