import { AutoMovieGeometryGarment } from "@automovie/geometry";
import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentTopology,
  IAutoMovieRigLooseSheet,
} from "@automovie/interface";

import type { IGarmentCloth } from "./IGarmentCloth";

/**
 * Make a sheet of a sewn cloth.
 *
 * It begins where it was put, and its flat pieces are its shape without strain. So what
 * was stretched and bent there pulls back. Its mass is that of the garment. A piece that names
 * its own cloth has the weight and the stiffness of that, and what is left of the mass is spread
 * evenly over the others. The first thread of a triangle is the warp of its piece.
 *
 * Plies share a stretch, so they are as many times as heavy, as thick and as hard to stretch as one
 * cloth. Loose ones would bend as so many cloths and one solid cloth as the cube of them. A sewn or
 * interlined stack lies between, at the square.
 *
 * A pressed fold rests at its angle. An edge of it that the seams have joined to one point
 * bends nothing and is left out.
 *
 * @param positions Where each draw vertex begins, as `XYZ` triples.
 * @param points The point of each particle. All that one point joins begins in the middle.
 * @param over Ids of the sheets inside of it.
 */
export function writeGarmentSheet(
  { pattern }: Pick<IAutoMovieGarmentCut, "pattern">,
  { flat, particles, indices, masses, panels, plies, folds }: IAutoMovieGarmentTopology,
  fabric: IGarmentCloth,
  positions: ArrayLike<number>,
  id: string,
  points: readonly number[],
  over: readonly string[],
  measured: ReturnType<typeof AutoMovieGeometryGarment.measureThickness> =
    AutoMovieGeometryGarment.measureThickness({ panels, indices, plies }, pattern, fabric.thickness),
): IAutoMovieRigLooseSheet & { readonly flat: Float64Array } {
  const counts: number[] = [];
  for (const particle of particles) counts[points[particle]!] = (counts[points[particle]!] ?? 0) + 1;
  const rest: Float64Array = new Float64Array(3 * counts.length);
  for (const [row, particle] of particles.entries()) {
    const point: number = points[particle]!;
    for (let axis: number = 0; axis < 3; ++axis)
      rest[3 * point + axis]! += positions[3 * row + axis]! / counts[point]!;
  }
  const cuts: ReadonlyMap<string, IAutoMovieGarmentPanel> = new Map(
    pattern.panels.map((panel) => [panel.id, panel]),
  );
  const pieces: number[] = [];
  const threads: number[] = [];
  const runs: { readonly from: number; count: number; readonly stack: number; readonly own: IAutoMovieGarmentPanel["fabric"] }[] = [];
  /** Square metres of the cloth of the garment, each ply counted. */
  let area: number = 0;
  /** Kilograms of the garment without the pieces of another cloth. */
  let mass: number = masses.reduce((sum, one) => sum + one, 0);
  for (let first: number = 0; first < indices.length; first += 3) {
    const [a, b, c] = [
      flat[indices[first]!]!,
      flat[indices[first + 1]!]!,
      flat[indices[first + 2]!]!,
    ];
    const stack: number = measured.stacks?.[first / 3] ?? 1;
    const { fabric: own, grain: { x, y } } = cuts.get(panels[indices[first]!]!)!;
    const last = runs[runs.length - 1];
    if (last?.stack === stack && last.own === own) ++last.count;
    else runs.push({ from: first / 3, count: 1, stack, own });
    const size: number = (stack * Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x))) / 2;
    if (own === undefined) area += size;
    else mass -= own.density * size;
    pieces.push(a.x, a.y, b.x, b.y, c.x, c.y);
    const length: number = Math.sqrt(x * x + y * y);
    threads.push(x / length, y / length, 0);
  }
  // Where every piece names its own cloth, no triangle reads the number of the sheet.
  const density: number = area > 0 ? mass / area : runs[0]!.own!.density;
  const thick: readonly IAutoMovieRigLooseSheet.IPanel[] = runs.filter((
    { stack, own },
  ) => stack !== 1 || own !== undefined).map(
    ({ from, count, stack, own }) => {
      const cloth: IGarmentCloth = own ?? fabric;
      return {
        from,
        count,
        ...(own === undefined ? {} : { material: own.id, retardation: own.damping }),
        thickness: measured.faces?.[from] ?? measured.base,
        density: stack * (own?.density ?? density),
        stretch: cloth.warp && stack * cloth.warp,
        across: cloth.weft && stack * cloth.weft,
        shear: cloth.shear && stack * cloth.shear,
        bend: stack * stack * cloth.bending,
      };
    },
  );
  const pointOf = (row: number): number => points[particles[row]!]!;
  const pressed: readonly IAutoMovieRigLooseSheet.IFold[] = (folds ?? []).map(
    ({ degrees, edges }) => ({
      degrees,
      edges: Uint32Array.from(
        edges
          .map(([a, b]): readonly [number, number] => [pointOf(a), pointOf(b)])
          .filter(([a, b]) => a !== b)
          .flat(),
      ),
    }),
  ).filter((fold) => fold.edges.length > 0);
  return {
    type: "sheet",
    id,
    rest,
    fixed: [],
    material: fabric.id,
    ...(fabric.damping === undefined ? {} : { retardation: fabric.damping }),
    triangles: Uint32Array.from(indices, pointOf),
    flat: Float64Array.from(pieces),
    thickness: fabric.thickness,
    density,
    stretch: fabric.warp,
    across: fabric.weft,
    shear: fabric.shear,
    bend: fabric.bending,
    thread: Float64Array.from(threads),
    ...(pressed.length === 0 ? {} : { folds: pressed }),
    ...(thick.length === 0 ? {} : { panels: thick }),
    ...(over.length === 0 ? {} : { over }),
  };
}
