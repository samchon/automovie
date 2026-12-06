import type { IAutoMovieRenderViewerViewpoint } from "../../scene/IAutoMovieRenderViewerViewpoint";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { viewerNamedViewpoints } from "./viewerNamedViewpoints";

/** Unit direction from the subject's centre to a camera standing at the viewpoint. */
function direction(viewpoint: IAutoMovieRenderViewerViewpoint): [number, number, number] {
  const azimuth: number = (viewpoint.azimuthDeg * Math.PI) / 180;
  const elevation: number = (viewpoint.elevationDeg * Math.PI) / 180;
  return [Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), Math.cos(azimuth) * Math.cos(elevation)];
}

/** Assert two directions agree on every axis to closed-form precision. */
function assertDirection(got: [number, number, number], want: [number, number, number], name: string): void {
  const [gx, gy, gz] = got;
  const [wx, wy, wz] = want;
  for (const [axis, delta] of [gx - wx, gy - wy, gz - wz].entries())
    assert.ok(Math.abs(delta) < 1e-12, `${name} axis ${axis}`);
}

/** The listed viewpoint of a name. */
function named(views: IAutoMovieRenderViewerViewpoint[], id: string): IAutoMovieRenderViewerViewpoint {
  const viewpoint: IAutoMovieRenderViewerViewpoint | undefined = views.find(
    (candidate: IAutoMovieRenderViewerViewpoint): boolean => candidate.id === id,
  );
  assert.ok(viewpoint !== undefined, id);
  return viewpoint;
}

describe("viewerNamedViewpoints", (): void => {
  test("lists the eight names in their documented order", (): void => {
    assert.deepEqual(
      viewerNamedViewpoints().map((viewpoint: IAutoMovieRenderViewerViewpoint): string => viewpoint.id),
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
    for (const viewpoint of viewerNamedViewpoints()) {
      const want: [number, number, number] | undefined = expected[viewpoint.id];
      if (want === undefined) continue;
      assertDirection(direction(viewpoint), want, viewpoint.id);
    }
  });

  test("raises the two three-quarter views 20 degrees between a front and a side", (): void => {
    const views: IAutoMovieRenderViewerViewpoint[] = viewerNamedViewpoints();
    const horizontal: number = Math.cos((20 * Math.PI) / 180);
    const diagonal: number = horizontal * Math.SQRT1_2;
    const rise: number = Math.sin((20 * Math.PI) / 180);
    assertDirection(direction(named(views, "three-quarter")), [diagonal, rise, diagonal], "three-quarter");
    assertDirection(direction(named(views, "three-quarter-back")), [-diagonal, rise, -diagonal], "three-quarter-back");
  });

  test("gives every view the stated distance factor, 1.25 when omitted", (): void => {
    for (const viewpoint of viewerNamedViewpoints()) assert.equal(viewpoint.distanceFactor, 1.25);
    for (const viewpoint of viewerNamedViewpoints(2.5)) assert.equal(viewpoint.distanceFactor, 2.5);
  });

  test("returns a fresh list each call", (): void => {
    named(viewerNamedViewpoints(), "front").distanceFactor = 9;
    assert.equal(named(viewerNamedViewpoints(), "front").distanceFactor, 1.25);
  });

  test("refuses a distance factor that is not positive", (): void => {
    assert.throws(() => viewerNamedViewpoints(0), /^RangeError: named viewpoint distance factor must be positive, not 0$/);
    assert.throws(() => viewerNamedViewpoints(-2), /^RangeError: named viewpoint distance factor must be positive, not -2$/);
  });
});
