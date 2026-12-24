import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieRigFreedom } from "@automovie/interface";

import type { IFindingReport } from "../findings/IFindingReport";
import type { ILooseJoint } from "./ILooseJoint";
import { listJointCoordinates } from "./listJointCoordinates";

/**
 * Read what the coordinates of a loose joint do by themselves, in radians and metres.
 *
 * What binds one of them to another coordinate is told, and each of them moves within its own
 * range. A stiffness, a damping or a friction that nobody stated is none.
 *
 * @param body Number of the body, for the findings.
 */
export function readFreedoms(report: IFindingReport, resolved: IAutoMovieResolvedRig, link: number, body: number): readonly ILooseJoint.IFreedom[] {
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
    report.tell("uncalculated", [body, link], "a loose joint whose coordinates owe nothing to others", `Joint "${id}" of body ${body} is loose, and a coupling or a share binds one of its coordinates. That is not kept here yet, so the joint moves by itself.`, "Take the joint out of the coupling, or out of the loose part.");
  if ((motion.type === "ball" && motion.twistBySwing) || numbers.some((number) => coordinates[number].by !== null))
    report.tell("uncalculated", [body, link], "bounds that depend on no other coordinate", `Joint "${id}" of body ${body} is loose, and its bounds depend on another coordinate. That is not kept here yet, so it moves within the greatest range of each.`, "State one range for it.");
  const declared: readonly IAutoMovieRigFreedom[] = motion.type === "ball" ? [motion.x, motion.y, motion.twist] : motion.axes;
  return declared.map((freedom, k): ILooseJoint.IFreedom => {
    const unknown: readonly string[] = (["stiffness", "damping", "friction"] as const).filter((field) => freedom[field] === undefined);
    if (unknown.length > 0)
      report.tell("missing", [body, numbers[k], 0], "stiffness, damping and friction of each loose coordinate", `Coordinate ${k} of joint "${id}" of body ${body} is loose, and its ${unknown.join(", its ")} is not known. 0 is assumed.`, "State it. 0 is a value.");
    const { least, most, rest, motion: kind } = coordinates[numbers[k]];
    const turns: boolean = kind !== "slide";
    const unit: number = turns ? Math3.radians(1) : 1;
    const { stiffness = 0, damping = 0, friction = 0 } = freedom;
    return { coordinate: numbers[k], turns, rest: rest * unit, stiffness, damping, friction, least: least * unit, most: most * unit };
  });
}
