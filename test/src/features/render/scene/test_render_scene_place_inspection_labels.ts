import { AutoMovieRenderInspection } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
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
 * @evidence contracts/development/common.md#meaningful-documentation Names the projection, actual paint-box overlap, border and numeric admission cases.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public label placer with real Three.js perspective and orthographic cameras and checks its returned labels and refusals.
 * @evidence contracts/development/testing.md#independent-expectations The orthographic camera maps world x to raster x plus 100. The stamp's pixel font makes the five-letter label 23 pixels wide and the 15-letter edge label 63 pixels wide, so clamping the latter to x137 overlaps the former at x144.
 */
export function test_render_scene_place_inspection_labels(): void {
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
  TestValidator.equals(
    "kept",
    placed.labels.map((label): [string, string, number, number] => [
      label.path,
      label.text,
      label.x,
      label.y,
    ]),
    [
      ["hero/arm", "arm", 100, 50],
      ["lamp", "lamp", placed.labels[1]!.x, 50],
    ],
  );
  TestValidator.equals(
    "dropped with reasons",
    placed.dropped.map((label): [string, string] => [label.path, label.reason]),
    [
      ["hero/hand", "overlap"],
      ["", "behind-camera"],
      ["far", "depth-clipped"],
      ["aside", "offscreen"],
    ],
  );
  TestValidator.equals("root text", placed.dropped[1]!.text, "(root)");
  for (const patch of [{ width: 0 }, { height: 0 }, { scale: 0 }])
    TestValidator.error(JSON.stringify(patch), (): void => {
      AutoMovieRenderInspection.placeLabels({
        boxes: [],
        camera,
        width: 200,
        height: 100,
        scale: 1,
        ...patch,
      });
    });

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
  TestValidator.equals(
    "actual stamped boxes overlap after edge clamping",
    [
      edge.labels.map(({ path }) => path),
      edge.dropped.map(({ path, reason }) => [path, reason]),
    ],
    [["prime"], [["near-frame-edge", "overlap"]]],
  );
  const borders = AutoMovieRenderInspection.placeLabels({
    ...raster,
    boxes: [box("slightly-left", -100.25), box("slightly-inside", 99.75)],
  });
  TestValidator.equals(
    "projection decides border membership before rounding",
    [
      borders.labels.map(({ path, x }) => [path, x]),
      borders.dropped.map(({ path, reason }) => [path, reason]),
    ],
    [[["slightly-inside", 199]], [["slightly-left", "offscreen"]]],
  );
}
