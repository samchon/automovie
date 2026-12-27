import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieRenderSceneLayout } from "../../index";
import * as THREE from "three";

import { nclose } from "@automovie/config";

type Chart = Parameters<typeof AutoMovieRenderSceneLayout.createMetricOrthographicCamera>[0];

/** A horizontal view by its azimuth, with the principal point off the middle. */
const HORIZONTAL = {
  width: 320, height: 240, pixelPitchMeters: 0.0004, principalPointPx: { x: 133, y: 201 },
  azimuthRadians: 0, distanceMeters: 1, nearMeters: 0.01, farMeters: 2,
} satisfies Chart;

/** A free view of a box ten metres wide, a centimetre for each pixel. */
const FREE = {
  width: 1600, height: 1200, pixelPitchMeters: 0.01, centerMeters: { x: 300, y: 0, z: -200 },
  bounds: { min: { x: 295, y: 0, z: -206 }, max: { x: 305, y: 7, z: -194 } },
};

/** The pixel of a world point, which has to lie between the clips. */
function pixel(chart: Chart, x: number, y: number, z: number): THREE.Vector2 {
  const ndc: THREE.Vector3 = new THREE.Vector3(x, y, z).project(AutoMovieRenderSceneLayout.createMetricOrthographicCamera(chart));
  assert.ok(Math.abs(ndc.z) < 1, `depth ${ndc.z} is clipped`);
  return new THREE.Vector2(((ndc.x + 1) * chart.width) / 2, ((1 - ndc.y) * chart.height) / 2);
}

function near(told: number, wanted: number, tolerance: number): void {
  assert.ok(nclose(told, wanted, tolerance), `${told} is not ${wanted}`);
}

describe("a horizontal view by its azimuth", (): void => {
  const POINT: readonly [number, number, number] = [0.012, 0.033, -0.008];

  test("places a point at its metres over the pitch from the principal point", (): void => {
    // The projections onto the three horizontal axes, in metres.
    for (const [azimuthRadians, across] of [[0, 0.012], [Math.PI / 2, -0.008], [-1.13, 0.012355215210192495]] as const) {
      const at: THREE.Vector2 = pixel({ ...HORIZONTAL, azimuthRadians }, ...POINT);
      near(at.x, 133 + across / 0.0004, 1e-9);
      near(at.y, 201 - POINT[1] / 0.0004, 1e-9);
    }
  });

  test("takes a pixel back along one level ray at every depth", (): void => {
    const angle: number = 0.37;
    const camera: THREE.OrthographicCamera =
      AutoMovieRenderSceneLayout.createMetricOrthographicCamera({ ...HORIZONTAL, azimuthRadians: angle });
    const ndc: THREE.Vector3 = new THREE.Vector3(...POINT).project(camera);
    const [front, back] = [-0.7, 0.6].map((z: number): THREE.Vector3 => new THREE.Vector3(ndc.x, ndc.y, z).unproject(camera));
    const ray: THREE.Vector3 = back!.clone().sub(front!).normalize();
    near(ray.x, 0.361615431964962, 1e-12);
    near(ray.y, 0, 1e-12);
    near(ray.z, -0.9323273456060345, 1e-12);
    near(front!.project(camera).x, ndc.x, 1e-12);
    near(back!.project(camera).y, ndc.y, 1e-12);
  });

  test("refuses a pitch of zero and depth limits out of order", (): void => {
    for (const wrong of [{ pixelPitchMeters: 0 }, { farMeters: HORIZONTAL.nearMeters }])
      assert.throws(
        (): unknown => AutoMovieRenderSceneLayout.createMetricOrthographicCamera({ ...HORIZONTAL, ...wrong }),
        { message: "A horizontal metric pixel chart and positive ordered depth limits are required" },
      );
  });
});

describe("a free view by its direction", (): void => {
  const DOWN = { x: 0, y: -1, z: 0 };

  test("draws a plan to scale with its centre in the middle", (): void => {
    const plan: Chart = { ...FREE, direction: DOWN };
    near(pixel(plan, 298, 3, -200).distanceTo(pixel(plan, 302, 3, -200)), 400, 1e-6);
    const middle: THREE.Vector2 = pixel(plan, 300, 0, -200);
    near(middle.x, 800, 1e-6);
    near(middle.y, 600, 1e-6);
  });

  test("keeps the length of a rafter seen square to its slope of 30 degrees", (): void => {
    const slope: Chart = { ...FREE, direction: { x: 0.5, y: -Math.sqrt(3) / 2, z: 0 } };
    near(pixel(slope, 300, 5, -200).distanceTo(pixel(slope, 300 - Math.sqrt(3), 4, -200)), 200, 1e-6);
  });

  test("stands upright in a side view", (): void => {
    const side: Chart = { ...FREE, direction: { x: 0, y: 0, z: -1 } };
    const foot: THREE.Vector2 = pixel(side, 300, 0, -200);
    const top: THREE.Vector2 = pixel(side, 300, 5, -200);
    near(top.x, foot.x, 1e-6);
    near(foot.y - top.y, 500, 1e-6);
  });

  test("puts a line at a whole multiple of the pitch on a pixel edge when it aligns", (): void => {
    const edge: number = pixel(
      { ...FREE, centerMeters: { x: 300.0037, y: 0, z: -200.0021 }, direction: DOWN, alignPixels: true },
      298, 0, -200,
    ).x;
    near(edge, Math.round(edge), 1e-6);
  });

  test("refuses a direction without a length", (): void => {
    assert.throws(
      (): unknown => AutoMovieRenderSceneLayout.createMetricOrthographicCamera({ ...FREE, direction: { x: 0, y: 0, z: 0 } }),
      /direction to look along/u,
    );
  });
});
