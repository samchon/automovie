import assert from "node:assert/strict";
import { test } from "vitest";

import type { IFaceSample } from "./IFaceSample";
import { HM08_FACE_SITES } from "./HM08_FACE_SITES";
import { sampleFace } from "./sampleFace";

/**
 * HM08's median lower lip, from the oral fissure's lower margin down to
 * sublabiale: vertex, height and forward position in metres, read from MPFB2
 * d9648f3257a0's CC0 `src/mpfb/data/3dobjs/base.obj`.
 */
const LOWER_LIP: readonly (readonly [number, number, number])[] = [
  [493, 0.66014, 0.15396],
  [513, 0.65736, 0.15593],
  [495, 0.65563, 0.15657],
  [496, 0.65271, 0.15616],
  [492, 0.64885, 0.15565],
  [5337, 0.64872, 0.15161],
  [491, 0.64583, 0.15032],
  [724, 0.64303, 0.14908],
];

/** The oral fissure's upper margin on the same median line. */
const UPPER_MARGIN: readonly [number, number, number] = [474, 0.66081, 0.1553];

/**
 * MediaPipe 17 is the median point of the lower lip's outer contour
 * (`FACEMESH_LIPS`, mediapipe c2dfc22b `face_mesh_connections.py`), which a
 * front view draws on the vermilion line, Farkas' labiale inferius. Below the
 * lip's most anterior point the vermilion faces forward. The line is its last
 * vertex before the profile runs farther back than down, into the labiomental
 * fold.
 */
function vermilionLine(
  profile: readonly (readonly [number, number, number])[],
): readonly [number, number, number] {
  let k: number = 0;
  for (let i: number = 1; i < profile.length; ++i)
    if (profile[i]![2] > profile[k]![2]) k = i;
  while (
    k + 1 < profile.length &&
    profile[k]![1] - profile[k + 1]![1] >= profile[k]![2] - profile[k + 1]![2]
  )
    ++k;
  return profile[k]!;
}

test("ends the lower vermilion on HM08's vermilion line, where MediaPipe 17 ends it", () => {
  const vertices: Float64Array = new Float64Array(3 * 7205);
  // MPFB mesh() axes: x, backward, up.
  function place(i: number, x: number, height: number, forward: number): void {
    vertices.set([x, -forward, height], 3 * i);
  }
  // The eye, mouth-corner and nose sites only keep the projection regular.
  place(23, -0.05, 0.7, 0.13);
  place(6807, 0.05, 0.7, 0.13);
  place(71, -0.015, 0.7, 0.14);
  place(6855, 0.015, 0.7, 0.14);
  place(444, -0.023, 0.661, 0.141);
  place(7204, 0.023, 0.661, 0.141);
  place(132, 0, 0.732, 0.151);
  place(5072, 0, 0.677, 0.156);
  for (const [i, height, forward] of [UPPER_MARGIN, ...LOWER_LIP])
    place(i, 0, height, forward);

  const [, height, forward]: readonly [number, number, number] = vermilionLine(LOWER_LIP);
  const stomionHeight: number = (UPPER_MARGIN[1] + LOWER_LIP[0]![1]) / 2;
  const stomionForward: number = (UPPER_MARGIN[2] + LOWER_LIP[0]![2]) / 2;
  const sample: IFaceSample = sampleFace(vertices, HM08_FACE_SITES);
  const front: number = stomionHeight - height;
  const spatial: number = Math.hypot(front, stomionForward - forward);
  assert.ok(
    Math.abs(sample.projection.spans["face.mouth.lowerVermilionHeight"]! - front) < 1e-12,
    `projected lower vermilion ${sample.projection.spans["face.mouth.lowerVermilionHeight"]} is not ${front}`,
  );
  assert.ok(
    Math.abs(sample.lengths["face.mouth.lowerVermilionHeight"]! - spatial) < 1e-12,
    `lower vermilion label ${sample.lengths["face.mouth.lowerVermilionHeight"]} is not ${spatial}`,
  );
});
