import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose, ulps } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieInspectionCamera,
  IAutoMovieInspectionView,
  IAutoMovieInspectionViewFixed,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import type { IAutoMovieRenderViewerSubjectBounds } from "../../scene/viewer/IAutoMovieRenderViewerSubjectBounds";

import { parseInspectionView } from "../inspection-identity/parseInspectionView";
import { frameInspectionCamera } from "./frameInspectionCamera";

describe("frameInspectionCamera", (): void => {
  const record: IAutoMovieInspectionCamera = {
    view: "film",
    projection: "perspective",
    position: { x: 0, y: 0, z: 4 },
    target: { x: 0, y: 0, z: 3 },
    up: { x: 0, y: 1, z: 0 },
    fovDeg: 60,
    metresPerPixel: null,
    near: 0.1,
    far: 1000,
  };

  function box(
    centre: IAutoMovieVector3,
    size: IAutoMovieVector3,
  ): IAutoMovieRenderViewerSubjectBounds {
    return {
      min: { x: centre.x - size.x / 2, y: centre.y - size.y / 2, z: centre.z - size.z / 2 },
      max: { x: centre.x + size.x / 2, y: centre.y + size.y / 2, z: centre.z + size.z / 2 },
    };
  }

  function frame(
    props: Partial<AutoMovieRenderInspectionCamera.IFrameProps> &
      Pick<AutoMovieRenderInspectionCamera.IFrameProps, "bounds">,
  ): IAutoMovieInspectionViewFixed {
    const text: string | null = frameInspectionCamera({
      ...{ record, delivery: record, sizes: [], width: 1600, height: 900 },
      ...props,
    });
    assert.ok(text !== null);
    const view: IAutoMovieInspectionView = parseInspectionView(text);
    if (view.type !== "fixed") assert.fail(text);
    return view;
  }

  test("fits a ring and a ship by the same rule", (): void => {
    // The near face stands half the depth before the centre, and its half width
    // fills tan(30 deg) * 16 / 9.
    const cases: [IAutoMovieVector3, IAutoMovieVector3][] = [
      [{ x: 0, y: 0, z: 0 }, { x: 0.02, y: 0.005, z: 0.02 }],
      [{ x: 500, y: 10, z: 0 }, { x: 80, y: 20, z: 12 }],
    ];
    for (const [centre, size] of cases) {
      const gap: number = size.x / 2 / ((1 / Math.sqrt(3)) * (16 / 9));
      const view: IAutoMovieInspectionViewFixed = frame({ bounds: box(centre, size) });
      assert.ok(nclose(view.target.x, centre.x, ulps(10, 64)));
      assert.ok(nclose(view.target.y, centre.y, ulps(10, 64)));
      assert.ok(Math.abs((view.position.z - centre.z) / (size.z / 2 + gap) - 1) < 1e-9);
      // The box lies between the clips.
      assert.ok(view.clip != null);
      assert.ok(view.clip.near < gap && view.clip.near > 0);
      assert.ok(view.clip.far > gap + size.z);
    }
  });

  test("fits the horizontal angle of a tall picture", (): void => {
    // atan(tan 30 deg * 9 / 16) = 17.998 degrees.
    const view: IAutoMovieInspectionViewFixed = frame({
      bounds: box({ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }),
      ...{ width: 900, height: 1600 },
    });
    const angle: number = AutoMovieGeometryMath.atan2(9, 16 * Math.sqrt(3));
    assert.ok(nclose(view.position.z, 1 / AutoMovieGeometryMath.tan(angle), ulps(10, 64)));
  });

  test("spans the height of an orthographic picture and keeps its own clips", (): void => {
    const view: IAutoMovieInspectionViewFixed = frame({
      record: {
        ...record,
        projection: "orthographic",
        ...{ fovDeg: null, metresPerPixel: 1 },
      },
      bounds: box({ x: 0, y: 0, z: 0 }, { x: 0, y: 6, z: 8 }),
    });
    assert.ok(nclose(view.metresPerPixel!, 6 / 900, ulps(10, 64)));
    assert.ok(nclose(view.position.z, 10, ulps(10, 64)));
    assert.equal(view.clip, undefined);
  });

  test("gives a point the size of what it belongs to, or turns to it", (): void => {
    const point: IAutoMovieRenderViewerSubjectBounds = box(
      { x: 4, y: 0, z: 4 },
      { x: 0, y: 0, z: 0 },
    );
    const owner: IAutoMovieRenderViewerSubjectBounds = box(
      { x: 0, y: 0, z: 0 },
      { x: 2, y: 0, z: 0 },
    );
    // One metre each side fills tan(30 deg) * 16 / 9 before z = 4.
    assert.ok(nclose(
      frame({ bounds: point, sizes: [point, owner] }).position.z,
      4 + 1 / ((1 / Math.sqrt(3)) * (16 / 9)),
      ulps(10, 64),
    ));
    const turned: IAutoMovieInspectionViewFixed = frame({ bounds: point });
    assert.deepEqual(turned.position, record.position);
    assert.deepEqual(turned.target, { x: 4, y: 0, z: 4 });
    assert.equal(
      frameInspectionCamera({
        ...{ record, delivery: record, sizes: [], width: 16, height: 9 },
        bounds: box(record.position, { x: 0, y: 0, z: 0 }),
      }),
      null,
    );
  });
});
