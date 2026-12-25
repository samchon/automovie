import type { IFaceSiteTable } from "./IFaceSiteTable";
import type { IPoint } from "./IPoint";

/** Place every site of a table by averaging the points it lists. */
export function readFaceSites(
  table: IFaceSiteTable,
  point: (index: number) => IPoint,
): Record<string, IPoint> {
  return Object.fromEntries(
    Object.entries(table).map((
      [name, indices]: [string, readonly number[]],
    ): [string, IPoint] => {
      const points: IPoint[] = indices.map(point);
      function mean(read: (p: IPoint) => number): number {
        return points.reduce((sum: number, p: IPoint): number => sum + read(p), 0) / points.length;
      }
      return [name, {
        x: mean((p: IPoint): number => p.x),
        y: mean((p: IPoint): number => p.y),
        depth: mean((p: IPoint): number => p.depth),
      }];
    }),
  );
}
