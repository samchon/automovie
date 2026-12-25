import type { AutoMovieRecoveryPhoto as Photo } from "@automovie/recovery";

/**
 * Frontal landmark observation at 2 mm per pixel and 12 degrees of roll.
 *
 * The paired camera landmarks are the frontal coordinates in centimetres of an
 * average face. The synthetic cheek chord is 140 mm and the jaw is occluded on
 * the right.
 *
 * @reference [MediaPipe](https://github.com/google-ai-edge/mediapipe) at
 *   c2dfc22bda174386a193cb22a4db8145df602454: the vertices of its canonical face,
 *   `geometry_pipeline_metadata_landmarks.pbtxt`
 */
export function createRecoveryPortrait(): Photo.IPhotoFace {
  const points: Photo.IPhotoFacePoint[] = Array.from(
    { length: 468 },
    (): Photo.IPhotoFacePoint => ({ x: NaN, y: NaN }),
  );
  const roll: number = Math.PI / 15;
  const cosine: number = 5 * Math.cos(roll);
  const sine: number = 5 * Math.sin(roll);
  function mark(id: number, x: number, y: number): void {
    points[id] =
      { x: 500 + cosine * x - sine * y, y: 160 - sine * x - cosine * y };
  }
  mark(4, 0, -0.46317);
  mark(6, 0, 2.473255);
  mark(10, 0, 8.261778);
  for (const [right, left, x, y] of [
    [33, 263, 4.445859, 2.663991],
    [54, 284, 6.279331, 6.615427],
    [67, 297, 3.523964, 8.005976],
    [117, 346, 5.258659, 0.945811],
    [119, 348, 3.300681, 0.861641],
    [121, 350, 1.820731, 1.467954],
    [127, 356, 7.743095, 2.364999],
    [129, 358, 1.785794, -0.978284],
    [132, 361, 7.270895, -2.890917],
    [133, 362, 1.856432, 2.585245],
    [136, 365, 5.085276, -7.17859],
    [143, 372, 6.407571, 2.236021],
    [147, 376, 6.234883, -1.94443],
    [198, 420, 1.246815, 0.230297],
    [205, 425, 3.832928, -1.537326],
    [234, 454, 7, 0.7],
    [61, 291, 2.5, -4.3],
    [98, 327, 1.4, -1.7],
    [64, 294, 1.8, -1.3],
    [48, 278, 1.6, -0.9],
    [115, 344, 1.3, -0.6],
    [220, 440, 0.9, -0.3],
    [45, 275, 0.5, -0.2],
  ] as const) {
    mark(right, -x, y);
    mark(left, x, y);
  }
  mark(397, 5.5, -6.2);
  mark(159, -3.18, 2.96);
  mark(145, -3.18, 2.36);
  mark(386, 3.18, 3);
  mark(374, 3.18, 2.25);
  mark(17, 0, -4.9);
  for (const [i, pair] of [
    [191, 95], [80, 88], [81, 178], [82, 87], [13, 14],
    [312, 317], [311, 402], [310, 318], [415, 324],
  ].entries())
    for (const id of pair) mark(id, (i - 4) / 2, -4);
  return {
    points,
    scaleX: 1,
    scaleY: 1,
    region: { left: 450, top: 100, width: 100, height: 120 },
  };
}
