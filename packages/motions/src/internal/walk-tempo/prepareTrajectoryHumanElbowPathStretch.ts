import type { ITrajectoryHumanElbowPathStretch } from "./ITrajectoryHumanElbowPathStretch";

/**
 * The stretch about a vanishing knot.
 *
 * It runs from the plan's instant (or the trajectory's first knot) at or
 * before the knot before it, to the plan's instant (or the trajectory's last
 * knot) at or after it, within the knots that hold the arm's goal.
 *
 * @param stops Whether each of the trajectory's knots is an instant of the
 *   plan's.
 * @param held Whether the plan writes the arm's goal at a knot.
 * @returns The stretch about the vanishing knot's index, at least 1.
 */
export function prepareTrajectoryHumanElbowPathStretch(
  stops: readonly boolean[],
  held: (index: number) => boolean,
): (at: number) => ITrajectoryHumanElbowPathStretch {
  const last: number = stops.length - 1;
  return (at: number): ITrajectoryHumanElbowPathStretch => {
    let from: number = at - 1;
    while (from > 0 && !stops[from]! && held(from - 1)) --from;
    let to: number = at;
    while (to < last && !stops[to]! && held(to + 1)) ++to;
    return { from, to };
  };
}
