/** Fill a 6 by 6 table, indexed by finger 1-5 with row and column 0 unused. */
export function grid(value: number): number[][] {
  return Array.from({ length: 6 }, (): number[] =>
    new Array<number>(6).fill(value),
  );
}
