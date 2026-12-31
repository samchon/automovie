import type { ILooseWorkspace } from "./ILooseWorkspace";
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
  workspace?: ILooseWorkspace,
): (cell: number) => Float64Array {
  function read(cell: number): Float64Array {
    workspace?.work.debit("operations");
    workspace?.doubles(12);
    return keepSlopes(slopes, wear, cell);
  }
  if (!repeated) return read;
  const held: (Float64Array | undefined)[] = [];
  return (cell) => (held[cell] ??= read(cell));
}
