import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieRigFreedom } from "@automovie/interface";

import type { IFindingReport } from "../findings/IFindingReport";
import type { ILooseJoint } from "./ILooseJoint";
import { listJointCoordinates } from "./listJointCoordinates";

/**
 * Read what the coordinates of a loose joint do by themselves, in radians and metres.
 *
 * A stiffness, a damping or a friction that nobody stated is none.
 *
 * @param body Number of the body, for the findings.
 */
export function readFreedoms(report: IFindingReport, resolved: IAutoMovieResolvedRig, link: number, body: number): readonly ILooseJoint.IFreedom[] {
  const { rig, links, coordinates, couplings } = resolved;
  const { id, motion } = rig.joints![links[link].joint];
  const numbers: readonly number[] = listJointCoordinates(resolved, link);
  // @todo Close a loop of the rig as a hold between two of its links.
  if (couplings.some((one) => one.type === "loop" && [one.a.link, one.b.link].some((end) => end >= link && end <= links[link].last)))
    report.tell("uncalculated", [body, link], "a loose joint outside of every loop", `Joint "${id}" of body ${body} is loose, and it lies on a loop of its rig. The loop is not closed here yet, so the joint moves by itself.`, "Take the joint out of the loop, or out of the loose part.");
  const declared: readonly IAutoMovieRigFreedom[] = motion.type === "ball" ? [motion.x, motion.y, motion.twist] : motion.axes;
  return declared.map((freedom, k): ILooseJoint.IFreedom => {
    const unknown: readonly string[] = (["stiffness", "damping", "friction"] as const).filter((field) => freedom[field] === undefined);
    if (unknown.length > 0)
      report.tell("missing", [body, numbers[k], 0], "stiffness, damping and friction of each loose coordinate", `Coordinate ${k} of joint "${id}" of body ${body} is loose, and its ${unknown.join(", its ")} is not known. 0 is assumed.`, "State it. 0 is a value.");
    const { rest, motion: kind } = coordinates[numbers[k]];
    const turns: boolean = kind !== "slide";
    const unit: number = turns ? Math3.radians(1) : 1;
    const { stiffness = 0, damping = 0, friction = 0 } = freedom;
    return { coordinate: numbers[k], turns, rest: rest * unit, stiffness, damping, friction };
  });
}
