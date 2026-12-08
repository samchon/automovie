import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

/** Include the palm and digit bones that can grip the sphere. */
export function catchSphereHandPart(
  name: AutoMovieHumanoidBone,
  side: AutoMovieHumanSide,
): boolean {
  return (
    name.startsWith(side) &&
    (name === `${side}Hand` || /Thumb|Index|Middle|Ring|Little/.test(name))
  );
}
