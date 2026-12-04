import type { AutoMovieEnginePhysicsGjkTypes } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { HumanArmTrajectoryLinksOwner } from "../../internal/arm-trajectory/kinematics/HumanArmTrajectoryLinksOwner";

/*
 * One audit part of an arm, placed.
 */
export interface IHumanArmTrajectoryLinksLink {
  /*
   * The part, by its index in the body's tangle model.
   */
  part: number;

  /*
   * The arm segment it rides on.
   */
  owner: HumanArmTrajectoryLinksOwner;

  /*
   * Its collider probes, by index among the placed arm's probes.
   */
  probes: number[];

  /*
   * The centre of the sphere about its probes, world metres.
   */
  centre: IAutoMovieVector3;

  /*
   * That sphere's radius, metres.
   */
  radius: number;

  /*
   * How far its probes lie outside its own shapes, at most, metres
   * (`IAutoMovieMotionHumanAuditTangleModel.IPart.offset`).
   */
  offset: number;

  /*
   * Its own collider shapes placed, as convex solids.
   */
  solids: AutoMovieEnginePhysicsGjkTypes.ISolid[];
}
