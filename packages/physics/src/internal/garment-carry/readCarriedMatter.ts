import type {
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentSolver,
  IAutoMovieRigLooseSheet,
} from "@automovie/interface";

import { readClothRun } from "../garment-wear/readClothRun";

/**
 * The material of a carried sheet: that of its cloth, and a run for each
 * stretch of triangles of another cloth or another ply count, in face order.
 */
export function readCarriedMatter(
  fabric: IAutoMovieGarmentFabric,
  panels: IAutoMovieGarmentSolver.ICarried["panels"],
  thickness: IAutoMovieGarmentSolver.IThickness | undefined,
) {
  return {
    ...readClothRun(fabric, fabric.density, fabric.thickness, 1),
    panels: materialRuns(fabric, panels, thickness),
  };
}

/** Split runs where the cloth or the mean ply count changes. */
function materialRuns(
  base: IAutoMovieGarmentFabric,
  panels: IAutoMovieGarmentSolver.ICarried["panels"],
  thickness: IAutoMovieGarmentSolver.IThickness | undefined,
): readonly IAutoMovieRigLooseSheet.IPanel[] | undefined {
  if (!thickness?.stacks)
    return panels?.map(({ from, count, fabric }) => ({
      from,
      count,
      friction: fabric.friction,
      ...readClothRun(fabric, fabric.density, fabric.thickness, 1),
    }));
  const { stacks } = thickness;
  const fabrics = new Array<IAutoMovieGarmentFabric>(stacks.length).fill(base);
  for (const { from, count, fabric } of panels ?? []) fabrics.fill(fabric, from, from + count);
  const runs: IAutoMovieRigLooseSheet.IPanel[] = [];
  for (let from = 0; from < stacks.length;) {
    const fabric = fabrics[from]!;
    const stack = stacks[from]!;
    let end = from + 1;
    while (end < stacks.length && fabrics[end] === fabric && stacks[end] === stack) ++end;
    if (fabric !== base || stack !== 1)
      runs.push({
        from,
        count: end - from,
        friction: fabric.friction,
        ...readClothRun(fabric, fabric.density, thickness.faces?.[from] ?? thickness.base, stack),
      });
    from = end;
  }
  return runs;
}
