import { predictPaeth } from "./predictPaeth";

/**
 * Undo the row filters of inflated PNG image data in place (PNG specification,
 * third edition, §9.2): each row is its filter byte, then `stride` filtered
 * bytes, which become the raw bytes. A byte's left neighbour is `step` bytes
 * back, the bytes of one whole pixel and at least one, and bytes before the
 * first row or column read as zero. The filter bytes stay where they are.
 *
 * The data must hold whole rows. It throws an `Error` naming the first row
 * whose filter is not none, sub, up, average or Paeth; the rows above it are
 * already undone.
 */
export function unfilterPngScanlines(
  rows: Uint8Array,
  stride: number,
  step: number,
): void {
  const height: number = rows.length / (stride + 1);
  for (let y: number = 0; y < height; y++) {
    const start: number = y * (stride + 1) + 1;
    const filter: number = rows[start - 1]!;
    const above: number = start - (stride + 1);
    for (let x: number = 0; x < stride; x++) {
      const left: number = x >= step ? rows[start + x - step]! : 0;
      const up: number = y > 0 ? rows[above + x]! : 0;
      const corner: number = y > 0 && x >= step ? rows[above + x - step]! : 0;
      let predicted: number;
      if (filter === 0) predicted = 0;
      else if (filter === 1) predicted = left;
      else if (filter === 2) predicted = up;
      else if (filter === 3) predicted = Math.floor((left + up) / 2);
      else if (filter === 4) predicted = predictPaeth(left, up, corner);
      else throw new Error(`PNG row ${y} has an unknown filter ${filter}`);
      rows[start + x] = (rows[start + x]! + predicted) & 0xff;
    }
  }
}
