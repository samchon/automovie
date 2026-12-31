import type { ILooseSystem } from "./ILooseSystem";

/**
 * Add a number to what one unknown of a node asks of itself.
 *
 * @param value A row that asks for nothing gives nothing with 1.
 */
export function addDiagonal(
  { elimination: { sizes, diagOffsets }, values }: ILooseSystem,
  node: number,
  row: number,
  value: number = 1,
): void {
  values[diagOffsets[node]! + (sizes[node]! + 1) * row]! += value;
}
