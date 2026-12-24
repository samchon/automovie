import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieRigFreedom, IAutoMovieStagingResult } from "@automovie/interface";

import { refuseInfluence } from "../influence/refuseInfluence";
import type { ILooseJoint } from "./ILooseJoint";
import { LOOSE } from "./LOOSE";
import { listJointCoordinates } from "./listJointCoordinates";

/**
 * Read what the coordinates of a loose joint do by themselves, in radians and metres.
 *
 * @param body Number of the body, for what is refused.
 */
export function readFreedoms(resolved: IAutoMovieResolvedRig, link: number, body: number): IAutoMovieStagingResult<readonly ILooseJoint.IFreedom[]> {
  const { rig, links, coordinates, couplings, shares } = resolved;
  const { id, motion } = rig.joints![links[link].joint];
  const numbers: readonly number[] = listJointCoordinates(resolved, link);
  const bound: boolean = couplings.some((one) => {
    if (one.type === "sum") return numbers.some((number) => one.coordinates.includes(number));
    if (one.type === "table") return numbers.includes(one.leader) || numbers.includes(one.follower);
    if (one.type === "latch") return numbers.includes(one.locked) || numbers.includes(one.by);
    return [one.a.link, one.b.link].some((end) => end >= link && end <= links[link].last);
  }) || shares.some((share) => share.shares !== null && numbers.some((number) => share.coordinates.includes(number)));
  // @todo Hold a coupling of loose coordinates as one more condition of the system.
  if (bound)
    return refuseInfluence(LOOSE, "unsupported", [body, link], "a loose joint whose coordinates owe nothing to others", `Joint "${id}" of body ${body} is loose, and a coupling or a share binds one of its coordinates.`, "Take the joint out of the coupling, or out of the loose part.");
  if ((motion.type === "ball" && motion.twistBySwing) || numbers.some((number) => coordinates[number].by !== null))
    return refuseInfluence(LOOSE, "unsupported", [body, link], "bounds that depend on no other coordinate", `Joint "${id}" of body ${body} is loose, and its bounds depend on another coordinate.`, "State one range for it.");
  const declared: readonly IAutoMovieRigFreedom[] = motion.type === "ball" ? [motion.x, motion.y, motion.twist] : motion.axes;
  const freedoms: ILooseJoint.IFreedom[] = [];
  for (const [k, { stiffness, damping, friction }] of declared.entries()) {
    if (stiffness === undefined || damping === undefined || friction === undefined) {
      const what: string = stiffness === undefined ? "stiffness" : damping === undefined ? "damping" : "friction";
      return refuseInfluence(LOOSE, "missing", [body, numbers[k]], `the ${what} of each loose coordinate`, `Coordinate ${k} of joint "${id}" of body ${body} is loose, and its ${what} is not known.`, "State it. 0 is a value.");
    }
    const { least, most, rest, motion: kind } = coordinates[numbers[k]];
    const turns: boolean = kind !== "slide";
    const unit: number = turns ? Math3.radians(1) : 1;
    freedoms.push({ coordinate: numbers[k], turns, rest: rest * unit, stiffness, damping, friction, least: least * unit, most: most * unit });
  }
  return { success: true, value: freedoms };
}
