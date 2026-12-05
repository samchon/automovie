export function min(table: readonly (readonly number[])[], f: number, g: number): number {
  return -table[g - 1]![f - 1]!;
}
