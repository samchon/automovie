/** Rotate the source's Y-up decimetres into right-handed Z-up metres. */
export function appendMetres(out: number[], row: string[]): void {
  const x: number = Number(row[1]);
  const y: number = Number(row[2]);
  const z: number = Number(row[3]);
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z))
    throw new Error("Expected finite HM08 coordinates.");
  out.push(x / 10, -z / 10, y / 10);
}
