import type { IAutoMovieRigFlow } from "@automovie/interface";

/**
 * Find the coefficient of the faces of a link in a stream that comes from some direction.
 *
 * A side that states its own number counts by the square of the cosine between its direction and that
 * from which the stream comes, and `face` for what is left. So the number of a side holds straight
 * against it and nothing jumps in between. The square is a choice, because sources measure only the
 * stream straight against a side. Shares that add up to more than 1 are divided by their sum.
 *
 * @param form The number of the face by the form of its solid, which counts where `face` is not stated.
 * @param x Speed of the place against the stream, in the axes of the link, metres per second. It points
 *   to where the stream comes from.
 * @param speed Its length.
 */
export function faceToStream(
  form: number,
  { face = form, sides }: Pick<IAutoMovieRigFlow, "face" | "sides">,
  x: number,
  y: number,
  z: number,
  speed: number,
): number {
  if (sides === undefined || speed === 0) return face;
  let [shares, sum]: [number, number] = [0, 0];
  for (const { out, face: own } of sides) {
    const cosine: number = Math.max(
      0,
      (out.x * x + out.y * y + out.z * z) / speed,
    );
    shares += cosine * cosine;
    sum += cosine * cosine * own;
  }
  return shares > 1 ? sum / shares : sum + (1 - shares) * face;
}
