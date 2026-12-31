import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IRoundForm } from "./IRoundForm";

/**
 * Read the angles and faces of a prism, preparing them once for each count of sides.
 *
 * @param sides How many flat sides the prism has, 4 at least.
 * @param forms What one preparation holds, by the count of sides.
 */
export function readRoundForm(
  sides: number,
  forms: Map<number, IRoundForm>,
): IRoundForm {
  const known: IRoundForm | undefined = forms.get(sides);
  if (known !== undefined) return known;
  const edges: Float64Array = new Float64Array(2 * sides);
  const normals: IAutoMovieVector3[] = [];
  const loops: number[][] = [];
  for (let side: number = 0; side < sides; ++side) {
    const edge: number = (2 * Math.PI * side) / sides;
    const middle: number = (2 * Math.PI * (side + 0.5)) / sides;
    edges[2 * side] = AutoMovieGeometryMath.cos(edge);
    edges[2 * side + 1] = AutoMovieGeometryMath.sin(edge);
    normals.push({
      x: AutoMovieGeometryMath.cos(middle),
      y: 0,
      z: AutoMovieGeometryMath.sin(middle),
    });
    const next: number = (side + 1) % sides;
    loops.push([2 * side, 2 * side + 1, 2 * next + 1, 2 * next]);
  }
  const around: number[] = Array.from({ length: sides }, (_, side) => 2 * side);
  loops.push(around, around.map((corner) => corner + 1).reverse());
  normals.push({ x: 0, y: -1, z: 0 }, { x: 0, y: 1, z: 0 });
  const form: IRoundForm = { edges, normals, loops };
  forms.set(sides, form);
  return form;
}
