import type { IAutoMovieCompilerMotion } from "@automovie/compiler";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * List every number a skin's displacement depends on at each pose of a motion,
 * in one order for all poses: the bones' and helpers' turns, the helpers'
 * frames and the face's weights.
 *
 * A turn is written with its real part positive, so that equal turns are equal
 * numbers. A weight that a pose does not name is zero.
 */
export function listMotionPoses(
  samples: readonly IAutoMovieCompilerMotion.IRigSample[],
): Float64Array[] {
  const channels: Set<string> = new Set();
  for (const { weights } of samples)
    for (const name of weights.keys()) channels.add(name);
  return samples.map(
    (
      { bones, helpers, weights }: IAutoMovieCompilerMotion.IRigSample,
    ): Float64Array => {
      const values: number[] = [];
      for (const { localRotation } of bones) turn(localRotation);
      for (const { translation, rotation, scale } of helpers) {
        values.push(translation.x, translation.y, translation.z);
        turn(rotation);
        values.push(scale.x, scale.y, scale.z);
      }
      for (const name of channels) values.push(weights.get(name) ?? 0);
      return Float64Array.from(values);

      function turn({ x, y, z, w }: IAutoMovieQuaternion): void {
        const sign: number = w < 0 ? -1 : 1;
        values.push(sign * x, sign * y, sign * z, sign * w);
      }
    },
  );
}
