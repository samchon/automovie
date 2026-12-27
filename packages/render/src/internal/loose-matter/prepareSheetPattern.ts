import type { IAutoMovieRigLooseSheet } from "@automovie/interface";

import type { IDrawnParts } from "./IDrawnParts";
import type { ISheetAttribute } from "./ISheetAttribute";
import type { ISheetPattern } from "./ISheetPattern";

/**
 * Read a sewn sheet before joining its draw vertices at the seams.
 *
 * A mesh in the same corner order supplies its own paint. On a fitted garment
 * the flat coordinates also identify the corners when a fastener brought
 * several rest points together. Without drawn UVs the flat pieces give them.
 */
export function prepareSheetPattern(
  { triangles: cells, thickness: base, panels, flat }: IAutoMovieRigLooseSheet,
  drawn: IDrawnParts | null,
  rest: Float32Array,
): ISheetPattern | undefined {
  let thickness: Float64Array | undefined;
  for (const panel of panels ?? []) {
    if (panel.thickness === undefined || panel.thickness === base) continue;
    thickness ??= new Float64Array(cells.length / 3).fill(base);
    thickness.fill(panel.thickness, panel.from, panel.from + panel.count);
  }
  const attributes: ISheetAttribute[] = [];
  if (
    drawn &&
    drawn.sizes.size &&
    drawn.surface.triangles.length === cells.length
  ) {
    const { triangles, values }: IDrawnParts["surface"] = drawn.surface;
    const aligned: boolean = triangles.every((
      vertex: number,
      corner: number,
    ): boolean => {
      const at: number = 3 * cells[corner]!;
      const { x, y, z }: IDrawnParts["surface"]["values"][number] = values[vertex]!;
      return Math.fround(x) === rest[at] && Math.fround(y) === rest[at + 1] && Math.fround(z) === rest[at + 2];
    }) || (flat !== undefined && drawn.sizes.has("uv") && triangles.every((
      vertex: number,
      corner: number,
    ): boolean =>
      drawn.readAttribute("uv", vertex, 0) === Math.fround(flat[2 * corner]!) &&
      drawn.readAttribute("uv", vertex, 1) === Math.fround(flat[2 * corner + 1]!),
    ));
    if (aligned)
      for (const [name, size] of drawn.sizes) {
        const values: Float32Array = new Float32Array(size * cells.length);
        for (const [corner, vertex] of triangles.entries())
          for (let part: number = 0; part < size; ++part)
            values[size * corner +
              part] =
              drawn.readAttribute(name, vertex, part);
        attributes.push({ name, size, values });
      }
  }
  if (flat && !drawn?.sizes.has("uv"))
    attributes.push({ name: "uv", size: 2, values: Float32Array.from(flat) });
  return thickness || attributes.length
    ? { cells, attributes, thickness }
    : undefined;
}
