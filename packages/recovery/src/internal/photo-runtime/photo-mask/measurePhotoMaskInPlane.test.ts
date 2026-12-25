import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IPhotoSubjectView } from "../../../photo/IPhotoSubjectView";
import type { IPhotoMaskPlane } from "./IPhotoMaskPlane";
import { measurePhotoMaskInPlane } from "./measurePhotoMaskInPlane";

/** A wall seen upright: image rows run down, the subject's Y runs up. */
const WALL: IPhotoMaskPlane = { point: [0, 0, 0], right: [2, 0, 0], up: [0.5, 3, 0] };
const FACING: readonly number[] = [1, 0, 0, 0, -1, 0, 0, 0, -1];

function mark(width: number, height: number, inside: (x: number, y: number) => boolean): Uint8Array {
  return Uint8Array.from({ length: width * height }, (_: unknown, i: number): number =>
    inside(i % width, Math.floor(i / width)) ? 1 : 0);
}

/** A camera 4 units before the wall that turns about the upright by `angle`. */
function around(angle: number): IPhotoSubjectView.IPerspective {
  const c: number = Math.cos(angle);
  const s: number = Math.sin(angle);
  return {
    type: "perspective",
    intrinsic: [500, 0, 320, 0, 500, 240, 0, 0, 1],
    pose: { rotation: [c, 0, -s, 0, -1, 0, -s, 0, -c], translation: [0, 0, 4] },
  };
}

describe("measurePhotoMaskInPlane", () => {
  it("measures marked cells by the scale of a distant camera", () => {
    const mask: Uint8Array = mark(20, 10, (x, y) => x >= 3 && x <= 12 && y >= 2 && y <= 5);
    const camera = { type: "parallel", rotation: FACING, scale: 5, offset: [7, 4] } as const;
    const { value: extent } = measurePhotoMaskInPlane(mask, 20, camera, WALL);
    assert.ok(extent);
    // A mask that ends within a row is measured by its whole rows.
    const cut = measurePhotoMaskInPlane(mask.slice(0, -7), 20, camera, WALL);
    assert.ok(!cut.success && /13 more than 9 rows/.test(cut.errors[0]!.reason));
    assert.deepEqual(cut.value, extent);
    assert.ok(Math.abs(extent.width - 2) < 1e-12);
    assert.ok(Math.abs(extent.height - 0.8) < 1e-12);
  });

  it("gives the true size of a wall seen from the side", () => {
    for (const angle of [0, 0.5, -0.9]) {
      const { intrinsic: k, pose: { rotation: r, translation: t } } = around(angle);
      // The wall's rectangle of 1.2 by 0.8, by the pixel centres whose line of sight meets it.
      const mask: Uint8Array = mark(640, 480, (x, y) => {
        const u: number = (x - k[2]!) / k[0]!;
        const v: number = (y - k[5]!) / k[4]!;
        const a: number = (u * t[2]) / (r[0]! - u * r[6]!);
        const b: number = -v * (r[6]! * a + t[2]);
        return Math.abs(a) <= 0.6 && Math.abs(b) <= 0.4;
      });
      const { value: extent } = measurePhotoMaskInPlane(mask, 640, around(angle), WALL);
      assert.ok(extent);
      // Each edge lies within a pixel, which covers at most 4.6 / 500 / cos(0.9) here.
      assert.ok(Math.abs(extent.width - 1.2) < 0.03, String(extent.width));
      assert.ok(Math.abs(extent.height - 0.8) < 0.03, String(extent.height));
    }
  });

  it("gives nothing for an empty or cut mask and an edge-on plane", () => {
    const some: Uint8Array = mark(640, 480, (x, y) => x > 300 && x < 340 && y > 200 && y < 280);
    const nothing = { success: true, value: null };
    assert.deepEqual(measurePhotoMaskInPlane(new Uint8Array(12), 4, around(0), WALL), nothing);
    for (const edge of [1, 4, 7, 10])
      assert.deepEqual(measurePhotoMaskInPlane(mark(4, 3, (x, y) => y * 4 + x === edge), 4, around(0), WALL), nothing);
    assert.deepEqual(measurePhotoMaskInPlane(some, 640, around(0), { ...WALL, right: [0, 0, 1] }), nothing);
    assert.deepEqual(measurePhotoMaskInPlane(some, 640, around(0), { ...WALL, point: [0, 0, 9] }), nothing);
  });

  it("tells a row length that is no count of pixels", () => {
    for (const width of [0, -4, 2.5, NaN]) {
      const result = measurePhotoMaskInPlane(new Uint8Array(12), width, around(0), WALL);
      assert.ok(!result.success && result.errors[0]!.path === "$input.width");
      assert.equal(result.value, null);
    }
  });
});
