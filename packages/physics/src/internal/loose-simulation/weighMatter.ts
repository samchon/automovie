import type { ILooseMatter } from "./ILooseMatter";

/**
 * Read how much mass each cell of a loose part has, kilograms.
 *
 * It belongs to the shape that the rig declares, so neither a stretch nor another rest shape
 * changes it.
 */
export function weighMatter({ declared, mesh: { cells, parents }, rest }: ILooseMatter): Float64Array {
  const width: number = cells.length / parents.length;
  return Float64Array.from({ length: parents.length }, (_, cell) => {
    const [[ax, ay, az], [bx, by, bz], [cx, cy, cz]] = [1, 2, 3].map((corner) => {
      const [from, to]: [number, number] = [3 * cells[width * cell], 3 * cells[width * cell + (corner % width)]];
      return [rest[to] - rest[from], rest[to + 1] - rest[from + 1], rest[to + 2] - rest[from + 2]];
    });
    if (width === 2) return declared.density * Math.sqrt(ax * ax + ay * ay + az * az);
    const [nx, ny, nz]: readonly number[] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
    return width === 3 ? (declared.density * Math.sqrt(nx * nx + ny * ny + nz * nz)) / 2 : (declared.density * Math.abs(nx * cx + ny * cy + nz * cz)) / 6;
  });
}
