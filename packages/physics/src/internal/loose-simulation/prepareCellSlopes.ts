import { keepSlopes } from "./keepSlopes";

/**
 * Read the transformed rest gradients in one sweep. Pressure, residual and yield
 * all use the same wear, whereas the current deformation changes after each move.
 * Nothing survives the sweep that writes the next wear or cuts the mesh.
 */
export function prepareCellSlopes(
  slopes: ArrayLike<number>,
  wear: ArrayLike<number>,
  repeated: boolean,
): (cell: number) => Float64Array {
  if (!repeated) return (cell) => keepSlopes(slopes, wear, cell);
  const held: (Float64Array | undefined)[] = [];
  return (cell) => (held[cell] ??= keepSlopes(slopes, wear, cell));
}
