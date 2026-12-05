import type {
  IAutoMovieRasterImage,
  IAutoMovieRasterLabel,
} from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { stampDrawLegend } from "./stampDrawLegend";

test("A still's legend goes in the corner where it hides the fewest drawn pixels", (): void => {
  const legend: { label: string; color: number; count: number }[] = [
    { label: "trail", color: 0x3070c0, count: 1 },
    { label: "drift", color: 0x7b4fa8, count: 2 },
  ];
  function blank(): IAutoMovieRasterImage {
    const pixels: Uint8ClampedArray = new Uint8ClampedArray(100 * 60 * 4);
    for (let offset: number = 0; offset < pixels.length; offset += 4)
      pixels.set([200, 200, 200, 255], offset);
    return { width: 100, height: 60, pixels };
  }
  function draw(
    picture: IAutoMovieRasterImage,
    left: number,
    top: number,
  ): void {
    for (let y: number = top; y < top + 15; y++)
      for (let x: number = left; x < left + 15; x++)
        picture.pixels.set([40, 40, 40, 255], (y * 100 + x) * 4);
  }
  function at(picture: IAutoMovieRasterImage, x: number, y: number): number[] {
    return Array.from(
      picture.pixels.subarray((y * 100 + x) * 4, (y * 100 + x) * 4 + 3),
    );
  }

  // Empty picture: bottom-left.
  const empty: IAutoMovieRasterImage = blank();
  const first: IAutoMovieRasterLabel[] = stampDrawLegend(empty, legend, 1);
  assert.deepEqual(
    first,
    [
    { text: "trail 1", x: 9, y: 42 },
    { text: "drift 2", x: 9, y: 51 },
  ],
    "bottom-left anchors",
  );
  assert.deepEqual(
    [at(empty, 0, 42), at(empty, 8, 59)],
    [
      [0x30, 0x70, 0xc0],
      [0x7b, 0x4f, 0xa8],
    ],
    "swatches",
  );

  // A figure in the bottom-left corner.
  const left: IAutoMovieRasterImage = blank();
  draw(left, 0, 45);
  const second: IAutoMovieRasterLabel[] = stampDrawLegend(left, legend, 1);
  const width: number = 9 + 4 + 7 * 4 - 1;
  assert.deepEqual(
    second[0],
    {
    text: "trail 1",
    x: 100 - width + 9,
    y: 42,
  },
    "bottom-right anchors",
  );
  assert.deepEqual(at(left, 2, 50), [40, 40, 40], "the figure is untouched");

  // Both bottom corners drawn.
  const bottoms: IAutoMovieRasterImage = blank();
  draw(bottoms, 0, 45);
  draw(bottoms, 85, 45);
  assert.deepEqual(
    stampDrawLegend(bottoms, legend, 1)[0],
    {
      text: "trail 1",
      x: 100 - width + 9,
      y: 0,
    },
    "top-right anchors",
  );

  // Three corners drawn: the top-left, free now that captions sit under the cell.
  const three: IAutoMovieRasterImage = blank();
  for (const [x, y] of [
    [0, 45],
    [85, 45],
    [85, 0],
  ] as const)
    draw(three, x, y);
  assert.deepEqual(
    stampDrawLegend(three, legend, 1)[0],
    {
      text: "trail 1",
      x: 9,
      y: 0,
    },
    "top-left anchors",
  );

  // Every corner drawn.
  const full: IAutoMovieRasterImage = blank();
  for (const [x, y] of [
    [0, 45],
    [85, 45],
    [85, 0],
    [0, 0],
  ] as const)
    draw(full, x, y);
  assert.deepEqual(
    stampDrawLegend(full, legend, 1)[0],
    {
      text: "trail 1",
      x: 9,
      y: 42,
    },
    "bottom-left among equals",
  );

  // No legend.
  const untouched: IAutoMovieRasterImage = blank();
  assert.deepEqual(stampDrawLegend(untouched, [], 1), [], "nothing returned");
  assert.deepEqual(at(untouched, 0, 59), [200, 200, 200], "nothing painted");
});
