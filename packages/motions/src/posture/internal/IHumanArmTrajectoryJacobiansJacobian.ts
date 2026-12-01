import type { IAutoMovieVector3 } from "@automovie/interface";
import type { SegmentsEntryItem } from "./HumanArmTrajectoryJacobians";
import type { IHumanArmTrajectoryJacobiansMotion } from "./IHumanArmTrajectoryJacobiansMotion";

/*
 * Every Jacobian of one arm at one waypoint, a column per free coordinate.
 */
export interface IHumanArmTrajectoryJacobiansJacobian {
  /*
   * A probe's motion, millimetres per coordinate unit, a vector per free
   * coordinate, read from the prepared numeric columns. An outer waypoint has
   * no columns.
   * Parameter probe: The probe.
   * Returns: Its columns.
   */
  probe(probe: number): IAutoMovieVector3[];

  /*
   * The contact's motion, millimetres per coordinate unit.
   */
  pad: IAutoMovieVector3[];

  /*
   * The hand's rotation vector off its site, degrees per coordinate unit.
   */
  hand: IAutoMovieVector3[];

  /*
   * The farthest any probe moves per unit of every coordinate together,
   * millimetres: what a trust region lets a probe travel.
   */
  move: number;

  /*
   * Each segment's motion.
   */
  segments: Record<SegmentsEntryItem, IHumanArmTrajectoryJacobiansMotion>[];
}
