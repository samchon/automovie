import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigJointMotion,
} from "@automovie/interface";

import type { ILooseBound } from "./ILooseBound";
import type { ILoosePose } from "./ILoosePose";
import type { ILooseRelation } from "./ILooseRelation";

/**
 * List the bounds of loose coordinates that a pose has passed.
 *
 * A range may depend on other coordinates, and then its bound is pushed away while the coordinate is
 * pushed back. The swing of a ball has a border over both of its coordinates. Where that is measured,
 * the ranges of both count beside it. Else it is the ellipse inside of these ranges, so they say
 * nothing more.
 *
 * A tie that binds for a while or one way counts as a bound of its slack as long as it does.
 *
 * At a row of a measured border that stands out both of its lines push. At a dent the border allows
 * what one of its sides allows, so the line pushes that opposes the step less.
 *
 * @param values Value of each coordinate in its own unit.
 * @param step How far each of them went in this step.
 * @param engaged The rig with plain couplings alone, as its ties are now.
 */
export function listBounds(
  { rig, numbers, slack }: ILoosePose,
  values: Float64Array,
  step: Float64Array,
  engaged: IAutoMovieResolvedRig = rig,
): readonly ILooseBound[] {
  const bounds: ILooseBound[] = [];
  function add(
    coordinate: number,
    past: number,
    slopes: readonly ILooseRelation.ISlope[],
  ): void {
    if (past > 0) bounds.push({ coordinate, past, slopes });
  }
  for (const [coordinate, { motion, link }] of rig.coordinates.entries()) {
    if (numbers[coordinate] < 0) continue;
    const room: AutoMovieGeometryRigRoomOperations.IRigRoom = AutoMovieGeometryRigRoomOperations.roomOf(rig, coordinate, values);
    const kind: IAutoMovieRigJointMotion = rig.rig.joints![rig.links[link].joint].motion;
    const value: number = values[coordinate];
    const swings: boolean = motion === "swing-x" || motion === "swing-y";
    // A side without any room has no part in the ellipse.
    if (
      !swings ||
      kind.type !== "ball" ||
      kind.border !== undefined ||
      (value > 0 ? room.most : -room.least) <= 0
    )
      for (const [side, sign] of [["most", 1], ["least", -1]] as const)
        add(coordinate, sign * (value - room[side]), [{ coordinate, slope: sign }, ...room.slopes.map((
          one,
        ) => ({ coordinate: one.coordinate, slope: -sign * one[side] }))]);
    if (motion !== "swing-x" || kind.type !== "ball") continue;

    const other: number = rig.coordinates.findIndex(
      (one) => one.link === link && one.motion === "swing-y",
    );
    const { share, angle, slopes, dent }: AutoMovieGeometryRigRoomOperations.ISwingShare = AutoMovieGeometryRigRoomOperations.swingOf(
      kind,
      { x: room, y: AutoMovieGeometryRigRoomOperations.roomOf(rig, other, values) },
      value,
      values[other],
    );
    const beyond: boolean = share > 1;
    if (!beyond) continue;
    const lines: readonly (readonly ILooseRelation.ISlope[])[] = slopes.map(
      ({ x, y }) => [
        { coordinate, slope: (x * angle) / share },
        { coordinate: other, slope: (y * angle) / share },
      ],
    );
    function opposes(line: readonly ILooseRelation.ISlope[]): number {
      return line.reduce(
        (sum, one) => sum + one.slope * step[one.coordinate],
        0,
      );
    }
    const pushing = dent && lines.length > 1
      ? [opposes(lines[0]) <= opposes(lines[1]) ? lines[0] : lines[1]]
      : lines;
    for (const line of pushing) add(coordinate, (1 - 1 / share) * angle, line);
  }
  for (const number of slack) {
    const coupling: AutoMovieGeometryRigRoomOperations.RigCoupling = engaged.couplings[number];
    if (coupling.type === "loop" || coupling.type === "latch") continue;
    const { value, slopes: read }: AutoMovieGeometryRigRoomOperations.IRigFollow = AutoMovieGeometryRigRoomOperations.slackOf(
      engaged,
      coupling,
      values,
    );
    const own: number | undefined = read.find(
      ({ leader }) => numbers[leader] >= 0,
    )?.leader;
    if (own === undefined) continue;
    const [least, most]: readonly [number, number] = coupling.type === "sum"
      ? [coupling.least, coupling.most]
      : [0, 0];
    const slopes: readonly ILooseRelation.ISlope[] = read.map(
      ({ leader, falling, growing }) => ({
        coordinate: leader,
        slope: step[leader] < 0 ? falling : growing,
      }),
    );
    const bears: number | undefined = !("holds" in coupling) || coupling.holds === undefined
      ? undefined
      : coupling.type === "sum"
        ? coupling.holds
        : coupling.follower;
    const held: Pick<ILooseBound, "held"> = bears !== undefined && numbers[bears] >= 0
      ? { held: bears }
      : {};
    if (least === most) {
      bounds.push({
        coordinate: own,
        past: value - least,
        both: true,
        slopes,
        ...held,
      });
      continue;
    }
    if (value > most)
      bounds.push({ coordinate: own, past: value - most, slopes, ...held });
    if (value < least)
      bounds.push({ coordinate: own, past: least - value, slopes: slopes.map((
        { coordinate, slope },
      ) => ({ coordinate, slope: -slope })), ...held });
  }
  return bounds;
}
