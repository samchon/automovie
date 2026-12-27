import type { ILooseSystem } from "./ILooseSystem";

/**
 * Add a number to what one unknown of a node asks of itself.
 *
 * @param value A row that asks for nothing gives nothing with 1.
 */
export function addDiagonal(
  { elimination: { sizes, offsets }, values }: ILooseSystem,
  node: number,
  row: number,
  value: number = 1,
): void {
  values[offsets.get(node * sizes.length + node)! +
    (sizes[node]! +
    1) * row]! +=
    value;
}
