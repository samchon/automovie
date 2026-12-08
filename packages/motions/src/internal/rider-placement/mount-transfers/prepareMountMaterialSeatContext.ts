import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanSeated,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IBound } from "./IBound";
import type { IHumanMountOnFrameFrame } from "./IHumanMountOnFrameFrame";
import type { IPrepareMountMaterialSeatContext } from "./IPrepareMountMaterialSeatContext";
import type { IPrepareMountMaterialSeatSite } from "./IPrepareMountMaterialSeatSite";
import type { MountContext } from "./MountContext";
import { bind } from "./bind";

/**
 * Prepare one shared seated material observation for the coupled leg fit.
 * Parameter source: The body and its prop reader.
 * Parameter seat: The authored seat and its named treads.
 * Parameter final: The intended terminal pelvis frame.
 * Parameter state: Travels to pose the carrier's articulations at, over
 * those it holds at the mount's start, such as its irons swung out by the
 * rider's legs (`prepareMountHang`); the carrier as it stands when absent.
 * Returns: The bound geometry, or undefined for unqualified seats.
 */
export function prepareMountMaterialSeatContext(
  source: MountContext,
  seat: IAutoMovieMotionHumanSeated.ISeat,
  final: () => IHumanMountOnFrameFrame,
  state?: Readonly<Record<string, number>>,
): IPrepareMountMaterialSeatContext | undefined {
  const body: IBound | undefined = bind(source, seat, final, true, state);
  if (body === undefined) return undefined;
  const frame: IAutoMovieRigidTransform =
    body.frame ??
    AutoMovieEngineRigidTransform.prepareParent(body.named)(body.seat.frame);
  const compose = AutoMovieEngineRigidTransform.prepareCompose(frame);
  function site(affordance: IAutoMovieAffordance): IPrepareMountMaterialSeatSite {
    return {
      affordance,
      frame: compose({
        position: affordance.frame.translation,
        rotation: affordance.frame.rotation,
      }),
    };
  }
  return {
    subject: body.subject,
    frame,
    affordances: body.affordances,
    shapes: body.shapes,
    seat: body.seat,
    treads: { left: site(body.treads.left), right: site(body.treads.right) },
    domain: body.domain,
    goal: body.goal,
  };
}
