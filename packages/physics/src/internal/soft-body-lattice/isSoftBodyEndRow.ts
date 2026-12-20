/** Whether a lattice row is the first or the last. */
export function isSoftBodyEndRow(row: number, rows: number): boolean {
  return row === 0 || row === rows - 1;
}
