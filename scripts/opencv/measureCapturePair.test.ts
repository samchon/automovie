import assert from "node:assert/strict";
import { test } from "node:test";

import type { ICaptureRaster, OpenCV } from "./captureTypes.ts";
import { measureCapturePair } from "./measureCapturePair.ts";
import { readOpenCV } from "./readOpenCV.ts";

function mask(...rows: string[]): ICaptureRaster {
  const width = rows[0]!.length;
  const rgba = new Uint8Array(4 * width * rows.length);
  for (const [y, row] of rows.entries()) {
    assert.equal(row.length, width);
    for (const [x, value] of [...row].entries())
      rgba.set(value === "#" ? [0, 1, 0, 255] : [0, 0, 0, 255], 4 * (y * width + x));
  }
  return { width, height: rows.length, pass: "mask", rgba };
}

test("identical silhouettes survive different visible colors and invisible RGB", async () => {
  const cv = await readOpenCV();
  const before = mask("....", ".##.", ".##.");
  const after = mask("....", ".##.", ".##.");
  after.rgba.set([255, 255, 255, 0], 0);
  after.rgba.set([0, 0, 255, 1], 20);
  after.rgba.set([255, 0, 0, 255], 24);
  const originals = structuredClone([before, after]);
  const block = { x: 1, y: 1, width: 2, height: 2, area: 4, touchesEdge: true };
  const side = { pixels: 4, boundaryPixels: 4, components: [block], islands: [], holes: [] };
  const at = { x: 1, y: 1 };
  const distance = { samples: 4, meanPx: 0, maxPx: 0, at, nearest: at };
  const expected = {
    before: side, after: side, beforeToAfter: distance, afterToBefore: distance,
    addedPixels: 0, removedPixels: 0,
  };
  assert.deepEqual(measureCapturePair(cv, before, before), expected);
  assert.deepEqual(measureCapturePair(cv, before, after), expected);
  assert.deepEqual([before, after], originals);
});

test("a two-pixel horizontal shift exposes opposite leading edges", async () => {
  const cv = await readOpenCV();
  const before = mask(".......", ".###...", ".###...", ".###...", ".......");
  const after = mask(".......", "...###.", "...###.", "...###.", ".......");
  const report = measureCapturePair(cv, before, after);
  assert.equal(report.addedPixels, 6);
  assert.equal(report.removedPixels, 6);
  // The two horizontal edges contribute 2 + 1 + 0 apiece and the middle contributes 2.
  const distances = { samples: 8, meanPx: 1, maxPx: 2, nearest: { x: 3, y: 1 } };
  assert.deepEqual(report.beforeToAfter, { ...distances, at: { x: 1, y: 1 } });
  assert.deepEqual(report.afterToBefore, { ...distances, at: { x: 5, y: 1 } });
});

test("OpenCV measures a detached edge pixel across a 3-4-5 triangle", async () => {
  const cv = await readOpenCV();
  const calls = new Set<string>();
  const observed = new Proxy(cv, {
    get(target, key, receiver) {
      const value = Reflect.get(target, key, receiver);
      if (typeof key !== "string" ||
          !["connectedComponentsWithStats", "findContours", "distanceTransform"].includes(key))
        return value;
      return new Proxy(value, {
        apply(fn, self, args) {
          calls.add(key);
          return Reflect.apply(fn, self, args);
        },
      });
    },
  });
  const before = mask("##...", ".....", ".....", ".....", ".....");
  const after = mask("##...", ".....", ".....", ".....", "....#");
  const result = measureCapturePair(observed, before, after);
  assert.deepEqual(calls, new Set(["connectedComponentsWithStats", "findContours", "distanceTransform"]));
  const island = { x: 4, y: 4, width: 1, height: 1, area: 1, touchesEdge: true };
  assert.deepEqual(result.after, {
    pixels: 3, boundaryPixels: 3, holes: [], islands: [island],
    components: [{ x: 0, y: 0, width: 2, height: 1, area: 2, touchesEdge: true }, island],
  });
  assert.deepEqual([result.addedPixels, result.removedPixels], [1, 0]);
  assert.deepEqual(result.afterToBefore, {
    samples: 3, meanPx: 5 / 3, maxPx: 5, at: { x: 4, y: 4 }, nearest: { x: 1, y: 0 },
  });
  assert.deepEqual(result.beforeToAfter, {
    samples: 2, meanPx: 0, maxPx: 0, at: { x: 0, y: 0 }, nearest: { x: 0, y: 0 },
  });
});

test("a through-cut splits a full mask and exposes both rims without enclosing a hole", async () => {
  const cv = await readOpenCV();
  const solid = mask("#######", "#######", "#######", "#######", "#######");
  const cut = mask("###.###", "###.###", "###.###", "###.###", "###.###");
  const report = measureCapturePair(cv, solid, cut);
  const left = { x: 0, y: 0, width: 3, height: 5, area: 15, touchesEdge: true };
  const right = { ...left, x: 4 };
  assert.deepEqual(report.after, {
    pixels: 30, boundaryPixels: 24, components: [left, right], islands: [right], holes: [],
  });
  assert.deepEqual([report.addedPixels, report.removedPixels], [0, 5]);
  assert.deepEqual(report.beforeToAfter, {
    samples: 20, meanPx: 2 / 20, maxPx: 1, at: { x: 3, y: 0 }, nearest: { x: 2, y: 0 },
  });
  assert.deepEqual(report.afterToBefore, {
    samples: 24, meanPx: 8 / 24, maxPx: 2, at: { x: 2, y: 2 }, nearest: { x: 2, y: 0 },
  });
});

test("an intentional aperture stays visible in identical masks and opens to the exterior", async () => {
  const cv = await readOpenCV();
  const full = "#######";
  const gap = "###.###";
  const ring = mask(full, full, full, gap, full, full, full);
  const unchanged = measureCapturePair(cv, ring, ring);
  const hole = { x: 3, y: 3, width: 1, height: 1, area: 1, touchesEdge: false };
  assert.deepEqual(unchanged.before.holes, [hole]);
  assert.equal(unchanged.before.pixels, 48);
  assert.equal(unchanged.before.boundaryPixels, 28);
  assert.equal(unchanged.beforeToAfter.maxPx, 0);
  const filled = measureCapturePair(cv, ring, mask(full, full, full, full, full, full, full));
  assert.deepEqual(filled.beforeToAfter, {
    samples: 28, meanPx: 8 / 28, maxPx: 2, at: { x: 3, y: 2 }, nearest: { x: 3, y: 0 },
  });
  assert.deepEqual(filled.after.holes, []);
  assert.equal(filled.afterToBefore.maxPx, 0);
  const slit = measureCapturePair(cv, ring, mask(gap, gap, gap, gap, full, full, full));
  assert.deepEqual(slit.after.holes, []);
  assert.equal(slit.removedPixels, 3);
  assert.equal(slit.after.components.length, 1);
  assert.deepEqual(measureCapturePair(cv, ring, ring), unchanged);
});

test("diagonal foreground joins while diagonal background keeps a one-pixel hole", async () => {
  const cv = await readOpenCV();
  const report = measureCapturePair(cv, mask("#..", ".#.", "..#"), mask(".##", "#.#", "###"));
  assert.deepEqual(report.before.components, [
    { x: 0, y: 0, width: 3, height: 3, area: 3, touchesEdge: true },
  ]);
  assert.equal(report.before.boundaryPixels, 3);
  assert.deepEqual(report.after.holes, [
    { x: 1, y: 1, width: 1, height: 1, area: 1, touchesEdge: false },
  ]);
  assert.equal(report.after.boundaryPixels, 7);
});

test("empty masks have no distance witness in either direction", async () => {
  const cv = await readOpenCV();
  const empty = mask(".");
  const full = mask("#");
  const none = { samples: 0, meanPx: null, maxPx: null, at: null, nearest: null };
  const side = { pixels: 0, boundaryPixels: 0, components: [], islands: [], holes: [] };
  assert.deepEqual(measureCapturePair(cv, empty, empty), {
    before: side, after: side, beforeToAfter: none, afterToBefore: none,
    addedPixels: 0, removedPixels: 0,
  });
  const lost = measureCapturePair(cv, full, empty);
  assert.deepEqual(lost.beforeToAfter, { ...none, samples: 1 });
  assert.deepEqual(lost.afterToBefore, none);
  assert.deepEqual([lost.addedPixels, lost.removedPixels], [0, 1]);
  const gained = measureCapturePair(cv, empty, full);
  assert.deepEqual(gained.afterToBefore, { ...none, samples: 1 });
  assert.deepEqual(gained.beforeToAfter, none);
  assert.deepEqual([gained.addedPixels, gained.removedPixels], [1, 0]);
});

test("invalid raster pairs are refused before OpenCV allocates a matrix", async () => {
  const cv: OpenCV = new Proxy(await readOpenCV(), {
    get(_target, key) { assert.fail("Unexpected OpenCV access to " + String(key)); },
  });
  const valid = mask("##");
  for (const invalid of [
    { ...valid, pass: "normal" }, mask("#", "#"),
    { ...valid, rgba: new Uint8Array(7) }, { ...valid, rgba: new Uint8Array(9) },
  ]) {
    assert.throws(() => measureCapturePair(cv, valid, invalid), RangeError);
    assert.throws(() => measureCapturePair(cv, invalid, valid), RangeError);
  }
  for (const width of [0, -1, 0.5, NaN, Infinity, 65537]) {
    const invalid = { ...valid, width, rgba: new Uint8Array(width === 65537 ? 4 * width : 0) };
    assert.throws(() => measureCapturePair(cv, invalid, invalid), RangeError);
  }
});
