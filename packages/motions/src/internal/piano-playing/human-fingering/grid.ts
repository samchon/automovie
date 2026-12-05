export function grid(value: number): number[][] {
  return Array.from({ length: 6 }, (): number[] =>
    new Array<number>(6).fill(value),
  );
}
