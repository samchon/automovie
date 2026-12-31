import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IFluidSurface } from "./IFluidSurface";
import type { IWaveReader } from "./IWaveReader";
import { readFlowPoints } from "./readFlowPoints";

describe("how a solid lies under waves", (): void => {
  const upright = (): Float64Array => Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
  const solid: Parameters<typeof readFlowPoints>[0] = {
    link: 0,
    centre: { x: 0, y: 0, z: 0 },
    axes: [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }],
    half: [1, 1, 1],
  } as unknown as Parameters<typeof readFlowPoints>[0];
  /** Lifts the carrying frame by a quarter of a metre everywhere. */
  const lift = (frame: Float64Array): void => {
    frame[1]! += 0.25;
  };

  test("asks the waves once for all its eight parts where they can be read together", (): void => {
    const asked: number[] = [];
    let alone = 0;
    const single = ((_second: number, _place: readonly number[], frame: Float64Array): void => {
      ++alone;
      lift(frame);
    }) as IWaveReader;
    const together: IWaveReader = Object.assign(
      (_second: number, _place: readonly number[], _frame: Float64Array): void => assert.fail("each part was read by itself"),
      {
        all: (_second: number, places: readonly (readonly number[])[], frames: readonly Float64Array[]): void => {
          asked.push(places.length);
          frames.forEach(lift);
        },
      },
    );
    const read = (wave: IWaveReader) => {
      const surface: IFluidSurface = { read: (() => undefined) as unknown as IFluidSurface["read"], wave };
      return readFlowPoints(solid, upright(), 0, upright(), surface, 0).map(({ share, height, span }) => [share, height, span]);
    };
    const found = read(together);
    assert.deepEqual(found, read(single));
    assert.deepEqual([asked, alone], [[8], 8]);
    // Each part has its middle half a metre over or under the carrier, so a quarter is taken from that.
    assert.deepEqual(found.map(([, height]) => height), [-0.75, -0.75, 0.25, 0.25, -0.75, -0.75, 0.25, 0.25]);
  });
});
