import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieRenderInspection } from "../../index";
import * as THREE from "three";

/**
 * `AutoMovieRenderInspection.placeLabels` places each box's label at its
 * projected centre and drops those that overlap a kept one or fall off the
 * picture.
 *
 * Scenarios:
 *
 * 1. Under a camera 5 m from the origin looking at it, a box centred there is
 *    labelled at the middle of a 200 by 100 picture with its last path name;
 *    the root path is `(root)`.
 * 2. Each dropped label names its reason: a second box at the same place overlaps,
 *    one behind the camera is behind it, one in front beyond the far plane is
 *    depth clipped and one beside the frame is offscreen.
 * 3. A picture or scale of no size is refused.
 * 4. Near the right edge, the stamped box moves left before overlap admission.
 *    Continuous projection decides which side of the border the anchor lies
 *    on.
 *
 */
test("places inspection labels", (): void => {
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
    60,
    2,
    0.1,
    100,
  );
  camera.position.set(0, 0, 5);
  camera.updateMatrixWorld(true);
  function box(path: string, x: number, z: number = 0) {
    return {
      path,
      min: { x: x - 0.5, y: -0.5, z: z - 0.5 },
      max: { x: x + 0.5, y: 0.5, z: z + 0.5 },
    };
  }
  const placed = AutoMovieRenderInspection.placeLabels({
    boxes: [
      box("hero/arm", 0),
      box("hero/hand", 0),
      box("", 0, 20),
      box("lamp", 3),
      box("far", 0, -200),
      box("aside", 50),
    ],
    camera,
    width: 200,
    height: 100,
    scale: 1,
  });
  assert.deepEqual(placed.labels.map((label): [string, string, number, number] => [
      label.path,
      label.text,
      label.x,
      label.y,
    ]),
    [
      ["hero/arm", "arm", 100, 50],
      // 3 m aside at 5 m: 3 / (5 tan 30° · 2) = 0.5196 of the half width of 100 pixels.
      ["lamp", "lamp", 152, 50],
    ],
  );
  assert.deepEqual(placed.dropped.map((label): [string, string] => [label.path, label.reason]),
    [
      ["hero/hand", "overlap"],
      ["", "behind-camera"],
      ["far", "depth-clipped"],
      ["aside", "offscreen"],
    ],
  );
  assert.deepEqual(placed.dropped[1]!.text, "(root)");
  for (const patch of [{ width: 0 }, { height: 0 }, { scale: 0 }])
    assert.throws((): void => {
      AutoMovieRenderInspection.placeLabels({
        boxes: [],
        camera,
        width: 200,
        height: 100,
        scale: 1,
        ...patch,
      });
    }, Error, JSON.stringify(patch));

  const orthographic = new THREE.OrthographicCamera(
    -100,
    100,
    50,
    -50,
    0.1,
    100,
  );
  orthographic.position.z = 5;
  orthographic.updateMatrixWorld(true);
  const raster = { camera: orthographic, width: 200, height: 100, scale: 1 };
  const edge = AutoMovieRenderInspection.placeLabels({
    ...raster,
    boxes: [box("prime", 44), box("near-frame-edge", 99)],
  });
  assert.deepEqual([
      edge.labels.map(({ path }) => path),
      edge.dropped.map(({ path, reason }) => [path, reason]),
    ],
    [["prime"], [["near-frame-edge", "overlap"]]],
  );
  const borders = AutoMovieRenderInspection.placeLabels({
    ...raster,
    boxes: [box("slightly-left", -100.25), box("slightly-inside", 99.75)],
  });
  assert.deepEqual([
      borders.labels.map(({ path, x }) => [path, x]),
      borders.dropped.map(({ path, reason }) => [path, reason]),
    ],
    [[["slightly-inside", 199]], [["slightly-left", "offscreen"]]],
  );
});
