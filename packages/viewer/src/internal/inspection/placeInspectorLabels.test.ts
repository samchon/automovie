import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieInspectionDroppedLabel,
  IAutoMovieInspectionLabel,
  IAutoMovieInspectionLabelPlacement,
} from "@automovie/interface";
import { AutoMovieRenderPicture } from "@automovie/render";
import * as THREE from "three";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { placeInspectorLabels } from "./placeInspectorLabels";

describe("placeInspectorLabels", (): void => {
  const raster: { width: number; height: number } = { width: 640, height: 360 };
  const hero: IAutoMovieInspectionLabel = { path: "hero", text: "hero", x: 100, y: 50 };
  const prop: IAutoMovieInspectionLabel = { path: "prop", text: "prop", x: 600, y: 300 };
  const hidden: IAutoMovieInspectionDroppedLabel = {
    path: "hidden",
    text: "hidden",
    x: 0,
    y: 0,
    reason: "behind-camera",
  };

  /** Place through an inspection that records its arguments and places `hero` and `prop`. */
  function place(
    shown: { width: number; height: number },
    calls: [THREE.Camera, number, number, number][],
    camera: THREE.Camera,
  ): IAutoMovieViewerInspectorScene.ILabels {
    return placeInspectorLabels({
      inspection: {
        labels: (
          at: THREE.Camera,
          width: number,
          height: number,
          scale: number,
        ): IAutoMovieInspectionLabelPlacement => {
          calls.push([at, width, height, scale]);
          return { labels: [hero, prop], dropped: [hidden] };
        },
      },
      camera,
      raster,
      shown: { ...shown, pixelRatio: 1 },
    });
  }

  test("places on the raster at the stamp scale that keeps a font pixel one CSS pixel, then scales to the canvas", (): void => {
    // A 180-pixel-high canvas shows the 360-pixel raster at half size, so the
    // stamp doubles: scale ceil(360 / 180) = 2.
    const calls: [THREE.Camera, number, number, number][] = [];
    const camera: THREE.Camera = new THREE.PerspectiveCamera();
    const placed: IAutoMovieViewerInspectorScene.ILabels = place(
      { width: 320, height: 180 },
      calls,
      camera,
    );
    assert.deepEqual(calls, [[camera, 640, 360, 2]]);
    assert.deepEqual(
      placed.labels,
      [hero, prop].map((
        label: IAutoMovieInspectionLabel,
      ): IAutoMovieViewerInspectorScene.ILabels["labels"][number] => {
        const box: AutoMovieRenderPicture.ILabelBox = AutoMovieRenderPicture.labelBox(
          raster,
          label.text,
          2,
          label,
        );
        return {
          path: label.path,
          text: label.text,
          left: box.left / 2,
          top: box.top / 2,
          width: box.width / 2,
          height: box.height / 2,
          glyphs: {
            left: box.glyphs.left / 2,
            top: box.glyphs.top / 2,
            width: box.glyphs.width / 2,
            height: box.glyphs.height / 2,
          },
        };
      }),
    );
    // Nine font rows at scale 2 are 18 raster rows, 9 CSS pixels.
    assert.deepEqual(
      placed.labels.map(({ height }: IAutoMovieViewerInspectorScene.ILabel): number => height),
      [9, 9],
    );
    assert.equal(placed.dropped, 1);
    assert.deepEqual(placed.droppedLabels, [hidden]);
  });

  test("keeps the stamp at scale 1 on a canvas larger than the raster", (): void => {
    const calls: [THREE.Camera, number, number, number][] = [];
    const placed: IAutoMovieViewerInspectorScene.ILabels = place(
      { width: 1280, height: 720 },
      calls,
      new THREE.PerspectiveCamera(),
    );
    assert.equal(calls[0]?.[3], 1);
    assert.equal(placed.labels[0]?.height, 18);
  });

  test("covers the capture's rectangle at every scale, also at the lower edge", (): void => {
    const low: IAutoMovieInspectionLabel = { path: "low", text: "low", x: 639, y: 359 };
    for (const scale of [1, 2, 3]) {
      const shown: { width: number; height: number } = { width: 640 / scale, height: 360 / scale };
      const [label]: IAutoMovieViewerInspectorScene.ILabel[] = placeInspectorLabels({
        inspection: {
          labels: (): IAutoMovieInspectionLabelPlacement => ({ labels: [low], dropped: [] }),
        },
        camera: new THREE.PerspectiveCamera(),
        raster,
        shown: { ...shown, pixelRatio: 1 },
      }).labels;
      const box: AutoMovieRenderPicture.ILabelBox = AutoMovieRenderPicture.labelBox(raster, "low", scale, low);
      assert.ok(label !== undefined);
      for (const side of ["left", "top", "width", "height"] as const)
        assert.ok(Math.abs(label[side] - box[side] / scale) < 1e-9, `${side} at scale ${scale}`);
      assert.ok(label.top + label.height <= shown.height + 1e-9);
      assert.ok(label.left + label.width <= shown.width + 1e-9);
    }
  });

  test("places nothing on a canvas with no area", (): void => {
    for (const shown of [
      { width: 0, height: 180 },
      { width: 320, height: 0 },
    ]) {
      const calls: [THREE.Camera, number, number, number][] = [];
      assert.deepEqual(place(shown, calls, new THREE.PerspectiveCamera()), {
        labels: [],
        dropped: 0,
        droppedLabels: [],
      });
      assert.deepEqual(calls, []);
    }
  });
});
