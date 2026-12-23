import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRecoveryCoverageOutline } from "./IRecoveryCoverageOutline";
import { traceRecoveryCoverage } from "./traceRecoveryCoverage";

describe("traceRecoveryCoverage", (): void => {
  /** Signed area as seen: positive with the foreground inside. */
  function area(outline: IRecoveryCoverageOutline): number {
    return outline.points.reduce((sum: number, a: [number, number], k: number): number => {
      const b: [number, number] = outline.points[(k + 1) % outline.points.length]!;
      return sum + (b[0] * a[1] - a[0] * b[1]) / 2;
    }, 0);
  }

  /** Coverage of each pixel by a shape, averaged over 16 x 16 points. */
  function cover(width: number, height: number, shape: (x: number, y: number) => boolean): Float64Array {
    const field: Float64Array = new Float64Array(width * height);
    for (let k: number = 0; k < field.length; ++k)
      for (let s: number = 0; s < 256; ++s)
        if (shape((k % width) + ((s % 16) + 0.5) / 16, Math.floor(k / width) + (Math.floor(s / 16) + 0.5) / 16)) field[k]! += 1 / 256;
    return field;
  }

  function trace(field: Float64Array, width: number, height: number, step: number = 1 / 256): IRecoveryCoverageOutline[] {
    return traceRecoveryCoverage(field, width, height, 0.5, step);
  }

  test("finds the radius of a disk with grey edges within a twentieth of a pixel", (): void => {
    const [outline, ...rest] = trace(cover(64, 60, (x, y) => Math.hypot(x - 31.3, y - 29.7) < 20), 64, 60);
    assert.equal(rest.length, 0);
    assert.ok(outline !== undefined && !outline.cropped && !outline.hole);
    const mean: number = outline.points.reduce((sum, [x, y]) => sum + Math.hypot(x - 31.3, y - 29.7), 0) / outline.points.length;
    assert.ok(Math.abs(mean - 20) < 0.05, String(mean));
  });

  test("gives a ring two outlines of one part with opposite orientation and the exact area", (): void => {
    const outlines = trace(cover(64, 64, (x, y) => Math.abs(Math.hypot(x - 32, y - 32) - 20) < 5), 64, 64);
    assert.deepEqual(outlines.map(({ part, hole, cropped }) => [part, hole, cropped]), [[0, false, false], [0, true, false]]);
    assert.ok(area(outlines[0]!) > 0 && area(outlines[1]!) < 0);
    const exact: number = Math.PI * (25 * 25 - 15 * 15);
    assert.ok(Math.abs(area(outlines[0]!) + area(outlines[1]!) - exact) < 0.005 * exact);
  });

  test("keeps two disks, a disk in a ring and both holes of a plate apart", (): void => {
    const disks = trace(cover(80, 40, (x, y) => Math.hypot(x - 20, y - 20) < 10 || Math.hypot(x - 60, y - 20) < 10), 80, 40);
    assert.deepEqual(disks.map(({ part }) => part), [0, 1]);
    const target = trace(cover(60, 60, (x, y) => Math.hypot(x - 30, y - 30) < 6 || Math.abs(Math.hypot(x - 30, y - 30) - 20) < 5), 60, 60);
    assert.deepEqual(target.map(({ part, hole }) => [part, hole]), [[0, false], [0, true], [1, false]]);
    const plate = trace(cover(60, 40, (x, y) => x > 5 && x < 55 && y > 5 && y < 35 && Math.hypot(x - 20, y - 20) > 6 && Math.hypot(x - 40, y - 20) > 6), 60, 40);
    assert.deepEqual(plate.map(({ part, hole }) => [part, hole]), [[0, false], [0, true], [0, true]]);
  });

  test("decides two pixels that touch at a corner by the mean of the four samples", (): void => {
    const field: Float64Array = new Float64Array(36);
    field[14] = 1;
    field[21] = 1;
    assert.equal(traceRecoveryCoverage(field, 6, 6, 0.5, 1).length, 1);
    assert.equal(traceRecoveryCoverage(field, 6, 6, 0.6, 1).length, 2);
  });

  test("leaves the outline of a cut part open and invents no edge at the frame", (): void => {
    const [disk, ...rest] = trace(cover(40, 40, (x, y) => Math.hypot(x, y - 20) < 12), 40, 40);
    assert.equal(rest.length, 0);
    assert.ok(disk !== undefined && disk.cropped);
    for (const [x, y] of disk.points) assert.ok(Math.abs(Math.hypot(x, y - 20) - 12) < 0.2);
    assert.ok(disk.points[0]![0] === 0.5 && disk.points.at(-1)![0] === 0.5);
    // A band across the picture shows two edges of one part, and its hole belongs to it.
    const band = trace(cover(40, 40, (x, y) => y > 10 && y < 30 && Math.hypot(x - 20, y - 20) > 5), 40, 40);
    assert.deepEqual(band.map(({ part, hole, cropped }) => [part, hole, cropped]), [[0, false, true], [0, false, true], [0, true, false]]);
    // A picture that is filled up to its frame shows only the hole.
    const filled = trace(cover(40, 40, (x, y) => Math.hypot(x - 20, y - 20) > 5), 40, 40);
    assert.deepEqual(filled.map(({ part, hole, cropped }) => [part, hole, cropped]), [[0, true, false]]);
  });

  test("states the error of a point from the step of the samples and their slope", (): void => {
    const field: Float64Array = new Float64Array([0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 0]);
    for (const error of traceRecoveryCoverage(field, 4, 4, 0.5, 1)[0]!.errors)
      assert.ok(Math.abs(error - 1 / Math.sqrt(12)) < 1e-15);
    for (const error of traceRecoveryCoverage(field, 4, 4, 0.5, 0.25)[0]!.errors)
      assert.ok(Math.abs(error - 0.25 / Math.sqrt(12)) < 1e-15);
  });

  test("finds no outline without an edge", (): void => {
    assert.deepEqual(trace(new Float64Array(16), 4, 4), []);
    assert.deepEqual(trace(new Float64Array(16).fill(1), 4, 4), []);
    assert.deepEqual(trace(new Float64Array([0, 1, 0]), 3, 1), []);
  });
});
