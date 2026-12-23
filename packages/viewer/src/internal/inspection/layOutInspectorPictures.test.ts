import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { layOutInspectorPictures } from "./layOutInspectorPictures";

describe("layOutInspectorPictures", (): void => {
  const picture = { width: 1920, height: 1080 };
  const area = { width: 801, height: 451 };

  test("gives a single picture the whole area", (): void => {
    assert.deepEqual(
      layOutInspectorPictures({ area, picture, rows: 1, columns: 1, caption: 20 }),
      { ...area, places: [{ left: 0, top: 0 }] },
    );
  });

  test("keeps the rows and columns of a table, each picture in the middle of its place", (): void => {
    const { width, height, places } = layOutInspectorPictures({
      ...{ area, picture, rows: 3, columns: 2, caption: 20 },
    });
    // Three rows leave 449 / 3 - 20 = 129.67 px, less than 400 px of width need.
    assert.deepEqual([width, height], [230, 129]);
    assert.equal(places.length, 6);
    assert.deepEqual(
      places.map(({ left }): number => left),
      [85, 486, 85, 486, 85, 486],
    );
    const tops: number[] = places.map(({ top }): number => top);
    assert.deepEqual(tops[0], tops[1]);
    assert.ok(tops[2]! - tops[0]! > height + 20);
    assert.ok(tops[5]! + height + 20 <= area.height);
  });

  test("lays one row out in the columns that give the largest pictures", (): void => {
    const wide = layOutInspectorPictures({
      ...{ area: { width: 1200, height: 200 }, picture, rows: 1, columns: 3, caption: 0 },
    });
    assert.deepEqual(new Set(wide.places.map(({ top }) => top)).size, 1);
    const high = layOutInspectorPictures({
      ...{ area: { width: 200, height: 1200 }, picture, rows: 1, columns: 3, caption: 0 },
    });
    assert.deepEqual(new Set(high.places.map(({ left }) => left)).size, 1);
    // A column of the views is laid out as a row of the passes is.
    assert.deepEqual(
      layOutInspectorPictures({
        ...{ area: { width: 1200, height: 200 }, picture, rows: 3, columns: 1, caption: 0 },
      }),
      wide,
    );
  });

  test("takes fewer columns where both give pictures of one size", (): void => {
    // Two columns leave (20 - 1) / 2 a side, and so do two rows.
    const { places } = layOutInspectorPictures({
      area: { width: 20, height: 20 },
      picture: { width: 1, height: 1 },
      ...{ rows: 1, columns: 2, caption: 0 },
    });
    assert.equal(places[0]!.left, places[1]!.left);
  });
});
