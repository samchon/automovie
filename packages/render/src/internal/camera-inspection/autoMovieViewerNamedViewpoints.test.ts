import type { IAutoMovieRenderViewerViewpoint } from "../../scene/IAutoMovieRenderViewerViewpoint";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { autoMovieViewerNamedViewpoints } from "./autoMovieViewerNamedViewpoints";

/** Unit direction from the subject's centre to a camera standing at the viewpoint. */
function direction(viewpoint: IAutoMovieRenderViewerViewpoint): [number, number, number] {
  const azimuth: number = (viewpoint.azimuthDeg * Math.PI) / 180;
  const elevation: number = (viewpoint.elevationDeg * Math.PI) / 180;
  return [Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), Math.cos(azimuth) * Math.cos(elevation)];
}

describe("autoMovieViewerNamedViewpoints", (): void => {
  test("lists the eight names in their documented order", (): void => {
    assert.deepEqual(
      autoMovieViewerNamedViewpoints().map((viewpoint: IAutoMovieRenderViewerViewpoint): string => viewpoint.id),
      ["front", "back", "right", "left", "top", "bottom", "three-quarter", "three-quarter-back"],
    );
  });

  test("puts each camera where its name says, the front on +Z and the right on +X", (): void => {
    const expected: Record<string, [number, number, number]> = {
      front: [0, 0, 1],
      back: [0, 0, -1],
      right: [1, 0, 0],
      left: [-1, 0, 0],
      top: [0, 1, 0],
      bottom: [0, -1, 0],
    };
    for (const viewpoint of autoMovieViewerNamedViewpoints()) {
      const want: [number, number, number] | undefined = expected[viewpoint.id];
      if (want === undefined) continue;
      const got: [number, number, number] = direction(viewpoint);
      for (let axis: number = 0; axis < 3; ++axis)
        assert.ok(Math.abs(got[axis]! - want[axis]!) < 1e-12, `${viewpoint.id} axis ${axis}`);
    }
  });

  test("raises the two three-quarter views 20 degrees between a front and a side", (): void => {
    const views: IAutoMovieRenderViewerViewpoint[] = autoMovieViewerNamedViewpoints();
    const front: [number, number, number] = direction(views.find((v: IAutoMovieRenderViewerViewpoint): boolean => v.id === "three-quarter")!);
    const back: [number, number, number] = direction(views.find((v: IAutoMovieRenderViewerViewpoint): boolean => v.id === "three-quarter-back")!);
    const horizontal: number = Math.cos((20 * Math.PI) / 180);
    const diagonal: number = horizontal * Math.SQRT1_2;
    const wanted: [[number, number, number], [number, number, number]] = [
      [diagonal, Math.sin((20 * Math.PI) / 180), diagonal],
      [-diagonal, Math.sin((20 * Math.PI) / 180), -diagonal],
    ];
    [front, back].forEach((got: [number, number, number], index: number): void => {
      for (let axis: number = 0; axis < 3; ++axis) assert.ok(Math.abs(got[axis]! - wanted[index]![axis]!) < 1e-12);
    });
  });

  test("gives every view the stated distance factor, 1.25 when omitted", (): void => {
    for (const viewpoint of autoMovieViewerNamedViewpoints()) assert.equal(viewpoint.distanceFactor, 1.25);
    for (const viewpoint of autoMovieViewerNamedViewpoints(2.5)) assert.equal(viewpoint.distanceFactor, 2.5);
  });

  test("returns a fresh list each call", (): void => {
    const first: IAutoMovieRenderViewerViewpoint[] = autoMovieViewerNamedViewpoints();
    first[0]!.distanceFactor = 9;
    assert.equal(autoMovieViewerNamedViewpoints()[0]!.distanceFactor, 1.25);
  });

  test("refuses a distance factor that is not positive", (): void => {
    assert.throws(() => autoMovieViewerNamedViewpoints(0), /^RangeError: named viewpoint distance factor must be positive, not 0$/);
    assert.throws(() => autoMovieViewerNamedViewpoints(-2), /^RangeError: named viewpoint distance factor must be positive, not -2$/);
  });
});
