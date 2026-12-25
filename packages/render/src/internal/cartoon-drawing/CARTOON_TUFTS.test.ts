import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createCoverageMipmaps } from "../material-textures/createCoverageMipmaps";
import { halveCoverageMipmap } from "../material-textures/halveCoverageMipmap";
import type { ICoverageMipmap } from "../material-textures/ICoverageMipmap";
import { CARTOON_TUFTS } from "./CARTOON_TUFTS";

describe("CARTOON_TUFTS", (): void => {
  const SIZE: number = 256;

  /** A card of shapes, each a row of soft discs along a straight way. */
  function card(
    count: number,
    length: number,
    turn: (index: number) => number,
    radius: (share: number) => number,
  ): ICoverageMipmap {
    const data: Uint8Array = new Uint8Array(4 * SIZE * SIZE).fill(255);
    for (let i: number = 3; i < data.length; i += 4) data[i] = 0;
    for (let n: number = 0; n < count; ++n) {
      // The plastic number spreads the shapes evenly without a grid.
      const x: number = SIZE * ((n * 0.7548776662) % 1);
      const y: number = SIZE * ((n * 0.5698402910) % 1);
      const angle: number = turn(n);
      for (let along: number = 0; along <= length; along += 0.5) {
        const r: number = radius(along / length);
        const u: number = x + along * Math.cos(angle);
        const v: number = y + along * Math.sin(angle);
        for (let j: number = Math.floor(v - r - 1); j <= v + r + 1; ++j)
          for (let i: number = Math.floor(u - r - 1); i <= u + r + 1; ++i) {
            const at: number =
              4 * (((j + SIZE) % SIZE) * SIZE + ((i + SIZE) % SIZE)) + 3;
            const alpha: number = Math.min(1, r + 0.5 - Math.hypot(i - u, j - v));
            data[at] = Math.max(data[at]!, Math.round(255 * Math.max(0, alpha)));
          }
      }
    }
    return { data, width: SIZE, height: SIZE };
  }

  /** Share of the texels whose coverage reaches a limit. */
  function share({ data }: ICoverageMipmap, limit: number): number {
    let count: number = 0;
    for (let i: number = 3; i < data.length; i += 4)
      if (data[i]! / 255 >= limit) ++count;
    return (4 * count) / data.length;
  }

  test("a mass of leaves or of fur is no thinner than its picture, and leaves keep their gaps", (): void => {
    const cards: Record<string, [ICoverageMipmap, number]> = {
      // Leaves of 50 by 18 texels in all directions; the gaps between them stay.
      leaves: [card(16, 50, (n) => 2.4 * n, (s) => 0.5 + 34 * s * (1 - s)), 1.6],
      // Tapering strands three texels wide that hang one way; the gaps close.
      fur: [card(180, 60, (n) => 1.4 + 0.3 * ((n * 0.618) % 1), (s) => 1.5 * (1 - 0.9 * s)), Infinity],
    };
    for (const [name, [picture, most]] of Object.entries(cards))
      for (const cutoff of [0.3, 0.5]) {
        const own: number = share(picture, cutoff);
        createCoverageMipmaps(picture, cutoff, true)
          .slice(1, 5)
          .forEach((level: ICoverageMipmap, index: number): void => {
            const kept: number =
              share(level, CARTOON_TUFTS.mass.full * cutoff) / own;
            assert.ok(
              kept >= 1 && kept <= most,
              `${name} cut at ${cutoff}, tufts of ${2 ** (index + 1)} texels: ${kept.toFixed(2)}`,
            );
          });
      }
  });

  test("ink.far keeps a fine stroke visible at mip level 4 where the unscaled threshold drops it", (): void => {
    const data: Uint8Array = new Uint8Array(4 * SIZE * SIZE);
    for (let y: number = 128; y < 130; ++y)
      for (let x: number = 0; x < SIZE; ++x) {
        const at: number = 4 * (y * SIZE + x);
        data[at] = 255;
        data[at + 1] = 255;
        data[at + 2] = 255;
        data[at + 3] = 255;
      }
    let level: ICoverageMipmap = { data, width: SIZE, height: SIZE };
    for (let mip: number = 0; mip < 4; ++mip)
      level = halveCoverageMipmap(level, true);
    for (const cutoff of [0.3, 0.5]) {
      const nearLimit: number = CARTOON_TUFTS.ink.full * cutoff;
      const farLimit: number = nearLimit * CARTOON_TUFTS.ink.far;
      assert.equal(share(level, nearLimit), 0);
      assert.ok(share(level, farLimit) > 0);
    }
  });
});
