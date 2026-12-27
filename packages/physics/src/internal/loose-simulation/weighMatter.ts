import type { ILooseMatter } from "./ILooseMatter";
import { isLooseSheet } from "./isLooseSheet";
import { layFacets } from "./layFacets";
import { readFabric } from "./readFabric";

/**
 * Read how much mass each cell of a loose part has, kilograms.
 *
 * It belongs to the shape that the rig declares, so neither a stretch nor another rest shape
 * changes it. A sheet that states its flat pieces has the mass of these.
 */
export function weighMatter(
  matter: ILooseMatter,
): Float64Array {
  if (isLooseSheet(matter))
    return matter.areas.map((area, cell) => matter.fabrics[cell]!.density * area);
  const { declared, mesh, rest } = matter;
  if (declared.type === "sheet")
    return Float64Array.from(layFacets(declared, { mesh, rest }), (
    { area },
    cell,
  ) => readFabric(declared, mesh.parents[cell]).density * area);
  const { cells, parents } = mesh;
  const width: number = cells.length / parents.length;
  return Float64Array.from({ length: parents.length }, (_, cell) => {
    const [[ax, ay, az], [bx, by, bz], [cx, cy, cz]] = [1, 2, 3].map(
      (corner) => {
        const [from, to]: [number, number] = [
          3 * cells[width * cell],
          3 * cells[width * cell + (corner % width)],
        ];
        return [
          rest[to] - rest[from],
          rest[to + 1] - rest[from + 1],
          rest[to + 2] - rest[from + 2],
        ];
      },
    );
    if (width === 2)
      return declared.density * Math.sqrt(ax * ax + ay * ay + az * az);
    const [nx, ny, nz]: readonly number[] = [
      ay * bz - az * by,
      az * bx - ax * bz,
      ax * by - ay * bx,
    ];
    return (declared.density * Math.abs(nx * cx + ny * cy + nz * cz)) / 6;
  });
}
