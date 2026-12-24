import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { turnPoint } from "../internal/test/turnPoint";
import type { IPhotoPart } from "./IPhotoPart";
import type { IPhotoPartFit } from "./IPhotoPartFit";
import { measurePart } from "./measurePart";
import type { IPhotoFacePoint } from "./runtime/structures/IPhotoFacePoint";

// A crate of 200 by 80 by 120 mm, by its eight corners.
const CORNERS: [string, [number, number, number]][] = [-1, 1].flatMap((x: number) => [-1, 1].flatMap((y: number) =>
  [-1, 1].map((z: number): [string, [number, number, number]] => [`corner${x}${y}${z}`, [100 * x, 40 * y, 60 * z]])));
const CRATE: IPhotoPart<never> = {
  shape: Object.fromEntries(CORNERS.map(([name, position]) => [name, { position, weight: 1 }])),
  tiltDegrees: 80,
  scale: "width",
  conditions: {},
  spans: [
    { field: "width", from: ["corner-1-1-1"], to: ["corner1-1-1"], direction: [1, 0, 0] },
    { field: "height", from: ["corner-1-1-1"], to: ["corner-11-1"], direction: [0, 2, 0] },
    { field: "length", from: ["corner-1-1-1"], to: ["corner-1-11"], direction: [0, 0, 1] },
  ],
};

function photo(yaw: number, pitch: number, roll: number, order: number[]): IPhotoFacePoint[] {
  const points: IPhotoFacePoint[] = [];
  for (const [i, [, position]] of CORNERS.entries()) {
    const [x, y]: readonly number[] = turnPoint(position, yaw, pitch, roll);
    points[order[i]!] = { x: 500 + 3 * x!, y: 400 - 3 * y! };
  }
  return points;
}
function sites(order: number[]): Record<string, number[]> {
  return Object.fromEntries(CORNERS.map(([name], i: number): [string, number[]] => [name, [order[i]!]]));
}
const PLAIN: number[] = [0, 1, 2, 3, 4, 5, 6, 7];

test("a crate seen obliquely returns its three edges under any numbering of its corners", (): void => {
  const fit: IPhotoPartFit<never> = measurePart(CRATE, sites(PLAIN), photo(25, 10, 7, PLAIN), { mmPerPixel: 1 / 3 });
  assert.deepEqual(fit.omissions, []);
  for (const [i, expected] of [200, 80, 120].entries())
    assert.ok(nclose(fit.estimates[i]!.value / expected, 1, 1e-9));
  assert.ok(nclose(fit.pose!.yaw, 25, 1e-9) && nclose(fit.pose!.pitch, 10, 1e-9) && nclose(fit.pose!.roll, 7, 1e-9));
  const order: number[] = [90, 3, 41, 7, 12, 55, 0, 23];
  assert.deepEqual(measurePart(CRATE, sites(order), photo(25, 10, 7, order), { mmPerPixel: 1 / 3 }), fit);
});

test("an edge toward the camera is open, and a hidden corner leaves the turn known", (): void => {
  const front: IPhotoPartFit<never> = measurePart(CRATE, sites(PLAIN), photo(0, 0, 0, PLAIN), { mmPerPixel: 1 / 3 });
  assert.deepEqual(front.omissions, [{ field: "length", reason: "depth" }]);
  const side: IPhotoPartFit<never> = measurePart(CRATE, sites(PLAIN), photo(90, 0, 0, PLAIN), { mmPerPixel: 1 / 3 });
  assert.deepEqual(side.omissions, [{ field: "width", reason: "view" }]);
  assert.ok(nclose(side.estimates[1]!.value, 120, 1e-9));
  const points: IPhotoFacePoint[] = photo(25, 10, 7, PLAIN);
  points[7] = { x: NaN, y: NaN };
  const hidden: IPhotoPartFit<never> = measurePart(CRATE, sites(PLAIN), points, { mmPerPixel: 1 / 3 });
  assert.ok(nclose(hidden.estimates[0]!.value, 200, 1e-9));
  points.length = 3;
  assert.equal(measurePart(CRATE, sites(PLAIN), points, { mmPerPixel: 1 / 3 }).pose, null);
});

test("a known length sets the scale and the caller's limits decide what is kept", (): void => {
  const points: IPhotoFacePoint[] = photo(25, 10, 7, PLAIN);
  const fit: IPhotoPartFit<never> = measurePart(CRATE, sites(PLAIN), points, { known: { width: 400 } });
  assert.equal(fit.scale?.type, "assumed");
  assert.deepEqual(fit.estimates.map(({ field }) => field), ["height", "length"]);
  assert.ok(nclose(fit.estimates[1]!.value, 240, 1e-9));
  function kept(maximum: number): string[] {
    return measurePart(CRATE, sites(PLAIN), points, { mmPerPixel: 1 / 3, limits: { width: { minimum: 50, maximum } } })
      .estimates.map(({ field }) => field);
  }
  assert.deepEqual(kept(190), ["height", "length"]);
  assert.deepEqual(kept(260), ["width", "height", "length"]);
  assert.equal(measurePart(CRATE, sites(PLAIN), points).scale, null);
});
