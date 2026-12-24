import type { ILooseCase } from "./ILooseCase";
import type { ILooseSwept } from "./ILooseSwept";

/** Create what the small steps keep where nothing was strained, stuck or cut yet. `null` without a sheet or a volume. */
export function createSwept(
  { meshes, radii }: Pick<ILooseCase, "meshes" | "radii">,
): ILooseSwept | null {
  if (!meshes) return null;
  const wear: Float64Array = new Float64Array(meshes.wear);
  for (const { volume: { sizes }, wear: from } of meshes.volumes)
    for (let cell: number = 0; cell < sizes.length; ++cell)
      for (
      const k of
      [0, 4, 8]
    )
      wear[from +
      9 * cell +
      k] =
      1;
  return { wear, radii, freed: new Set(), glues: [], entries: [], lips: [] };
}
