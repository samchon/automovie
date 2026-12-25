import type { ILooseCase } from "./ILooseCase";

/** Find the numbers that the cells of a part keep of their strain: the first one and how many. A cord has none there. */
export function spanOfWear(
  { meshes }: Pick<ILooseCase, "meshes">,
  matter: number,
): readonly [from: number, count: number] {
  const sheet = meshes?.sheets.find((one) => one.matter === matter);
  if (sheet) return [sheet.wear, 3 * sheet.sheet.mesh.parents.length];
  const volume = meshes?.volumes.find((one) => one.matter === matter);
  return volume ? [volume.wear, 9 * volume.volume.mesh.parents.length] : [0, 0];
}
