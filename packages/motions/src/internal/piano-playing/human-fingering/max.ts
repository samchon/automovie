export function max(table: readonly (readonly number[])[], f: number, g: number): number {
  return table[f - 1]![g - 1]!;
}
