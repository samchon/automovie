import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** List the coordinates of the joint of a link in the order of its motion: its axes, or both swings and the twist of a ball. */
export function listJointCoordinates(
  { rig, links, coordinates }: IAutoMovieResolvedRig,
  link: number,
): readonly number[] {
  const { joint, first, count } = links[link];
  const own: readonly number[] = Array.from(
    { length: count },
    (_, k) => first + k,
  );
  if (joint < 0 || rig.joints![joint].motion.type !== "ball") return own;
  return (["swing-x", "swing-y", "twist"] as const).map(
    (motion) => own.find((one) => coordinates[one].motion === motion)!,
  );
}
