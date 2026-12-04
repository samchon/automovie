import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPickUp,
} from "@automovie/interface";

import { HumanGraspTarget } from "../../compose/internal/HumanGraspTarget";
import { placePickUpTargetAlongGrip } from "./placePickUpTargetAlongGrip";
import type { IPickUpLift } from "./IPickUpLift";
import { planPickUpGrasp } from "./planPickUpGrasp";

/**
 * Fit a standing capsule grasp with the wrist and fingers coupled.
 *
 * Only prepare this trajectory when the displayed fingers cannot seat on the
 * capsule at the first wrist.
 */
export function planCalibratedPickUpGrasp(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  side: AutoMovieHumanSide,
  lift: IPickUpLift,
): IAutoMovieMotionHumanActionPlan | undefined {
  const { params, entry } = context;
  if (
    context.carrier !== undefined ||
    entry.base.kind !== "standing" ||
    params.use !== undefined ||
    entry.holds.left === params.prop ||
    entry.holds.right === params.prop
  )
    return undefined;
  const reader = context.prop(params.prop);
  const { prop } = reader;
  if (
    prop.shapes?.length !== 1 ||
    prop.shapes[0]?.kind !== "capsule" ||
    prop.fixed === true ||
    prop.soft !== undefined ||
    prop.motion !== undefined ||
    prop.hasArticulations === true ||
    prop.mounted !== undefined ||
    prop.worn !== undefined ||
    prop.held !== undefined ||
    reader.holderAt?.(context.offset) !== undefined ||
    reader.mountAt?.(context.offset) !== undefined ||
    reader.launchAt?.(context.offset) !== undefined
  )
    return undefined;
  const aperture = prop.affordances?.find(
    (site) => site.id === params.handle,
  );
  if (aperture === undefined || (aperture.grip ?? "power") !== "power")
    return undefined;
  const target = placePickUpTargetAlongGrip(
    context,
    HumanGraspTarget(prop, params.handle).at(reader.frame(context.offset)),
  );
  if (Math.abs(target.width - 2 * prop.shapes[0].radius) >= 1e-8)
    return undefined;
  return planPickUpGrasp(context, side, lift, { type: "stationary", target });
}
