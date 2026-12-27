import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieInspectionCamera } from "@automovie/interface";

import { formatInspectionView } from "../inspection-identity/formatInspectionView";
import { SAME } from "./SAME";
import { orthographicViewClips } from "./orthographicViewClips";

/**
 * Write the view text that draws a resolved camera again: a fixed view at its
 * eye looking at its target, with `@ortho=<metres per pixel>` for an
 * orthographic camera and `@up=` when world `+Y` would roll the picture
 * otherwise, written by `formatInspectionView`.
 *
 * A record keeps this text beside each cell's camera, so a later round copies
 * it as is and draws through the same camera even when what is drawn changes,
 * as when a surface is hidden and a fitted view would frame a smaller box. The
 * up is written only when needed: when the line of sight is vertical, so `+Y`
 * cannot orient the picture, or when the recorded up differs from the one `+Y`
 * gives. A perspective camera repeats with the subject's own lens; an
 * orthographic one repeats its scale exactly.
 *
 * Given the delivery camera's clips, the text also states the camera's own as
 * `@clip=<near>,<far>` where a fixed view would take others. Without them a
 * perspective camera repeats with the subject's clips, and an orthographic one
 * by the fixed view's rule for the eye's distance to the target, which gives a
 * fitted orthographic view's own clips.
 */
export function formatInspectionCameraView(
  camera: IAutoMovieInspectionCamera,
  delivery?: Pick<IAutoMovieInspectionCamera, "near" | "far">,
): string {
  const sight: [number, number, number] = [
    camera.target.x - camera.position.x,
    camera.target.y - camera.position.y,
    camera.target.z - camera.position.z,
  ];
  const length: number = AutoMovieGeometryMath.hypot(...sight);
  const forward: number[] = sight.map(
    (value: number): number => value / length,
  );

  // The up `+Y` gives: Y without its part along the line of sight.
  const along: number = forward[1]!;
  const implied: [number, number, number] = [
    -along * forward[0]!,
    1 - along * forward[1]!,
    -along * forward[2]!,
  ];
  const size: number = AutoMovieGeometryMath.hypot(...implied);
  const recorded: [number, number, number] = [
    camera.up.x,
    camera.up.y,
    camera.up.z,
  ];
  const norm: number = AutoMovieGeometryMath.hypot(...recorded);
  const same: boolean =
    size > SAME &&
    implied.every(
      (value: number, axis: number): boolean =>
        Math.abs(value / size - recorded[axis]! / norm) <= SAME,
    );
  // The clips a fixed view of this eye and target takes when it states none.
  const taken: Pick<IAutoMovieInspectionCamera, "near" | "far"> | undefined =
    camera.projection === "orthographic"
      ? orthographicViewClips(length)
      : delivery;
  function meets(value: number, own: number): boolean {
    // Two lenses without a far plane have the same one.
    return value === own || Math.abs(value - own) <= SAME * own;
  }
  return formatInspectionView({
    type: "fixed",
    position: { ...camera.position },
    target: { ...camera.target },
    metresPerPixel:
      camera.projection === "orthographic" ? camera.metresPerPixel : null,
    up: same ? null : { ...camera.up },
    ...(delivery === undefined ||
    taken === undefined ||
    (meets(taken.near, camera.near) && meets(taken.far, camera.far))
      ? {}
      : { clip: { near: camera.near, far: camera.far } }),
  });
}
