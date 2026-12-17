import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { prepareHumanMountRiderClosed } from "../mount-transfers/prepareHumanMountRiderClosed";
import type { IHumanRideHandsMaterialGrip } from "./IHumanRideHandsMaterialGrip";

/**
 * Close each holding hand's fingers once on the support's own colliders where
 * the hold begins (`HumanMountRider.closed`), for the ride's hands
 * (`HumanRideHands`).
 *
 * A round articulated handle measured to the palm, and any rigid handle, is
 * closed on with its grip read from its own model frame under the support's
 * frame, so the hand meets the rest shapes it closes on even when the support
 * was posed away from rest when the hold began, as a surcingle on a cantering
 * horse is.
 * Parameter body: The body.
 * Parameter on: The support's subject id, for the refusal.
 * Parameter support: The support.
 * Parameter posture: The rider's posture holding, the lean included.
 * Parameter grips: Each holding hand's grip where the hold begins.
 * Parameter ids: Each holding hand's contact id.
 * Parameter affordances: Each holding hand's contact declaration, when published.
 * Parameter origin: The support's frame where the hold begins.
 * Returns: Each holding hand's closed finger joints.
 * When the support declares no colliders.
 */
export function closeRideHandGrips(
  body: IAutoMovieMotionHumanBody,
  on: string,
  support: IAutoMovieMotionHumanPropReader,
  posture: IAutoMovieMotionHumanPosture,
  grips: Partial<Record<AutoMovieHumanSide, IHumanRideHandsMaterialGrip>>,
  ids: Partial<Record<AutoMovieHumanSide, string>>,
  affordances: Partial<Record<AutoMovieHumanSide, IAutoMovieAffordance>>,
  origin: IAutoMovieRigidTransform,
  filmTime: number,
): IAutoMovieResult<Partial<Record<AutoMovieHumanSide, IAutoMovieMotionHumanPosture["joints"]>>, IAutoMovieMotionError, null> {
  const closures: Partial<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanPosture["joints"]>
  > = {};
  for (const side of ["left", "right"] as const) {
    const id: string | undefined = ids[side];
    const grip: IHumanRideHandsMaterialGrip | undefined = grips[side];
    if (id === undefined || grip === undefined) continue;
    if ((support.prop.shapes ?? []).length === 0)
      return refuseHumanMotion({
        kind: "affordance",
        axis: "hands",
        value: id,
        feasible: null,
        reason: `${on} declares no colliders; a hand that holds closes its fingers on them`,
        fix: "give the support the shapes the fingers close on, or leave the hands free",
      }, filmTime, grip.point);
    const handle: IAutoMovieAffordance | undefined = affordances[side];
    let closureGrip: IHumanRideHandsMaterialGrip = grip;
    if (
      handle !== undefined &&
      (grip.palmDepth !== undefined || handle.kind === "handle")
    ) {
      // Rest shapes and the moving hand describe one rigid grasp: bring the grip back to those shapes before selecting and closing on its material.
      const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
        origin.rotation,
        handle.frame.rotation,
      );
      closureGrip = {
        ...grip,
        point: AutoMovieCoreVector3.add(
          origin.position,
          AutoMovieCoreQuaternion.rotateVector(origin.rotation, handle.frame.translation),
        ),
        normal: AutoMovieCoreQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 }),
        axis: AutoMovieCoreQuaternion.rotateVector(rotation, { x: 1, y: 0, z: 0 }),
      };
    }
    // Rest clearance stays valid only for material moving with this handle.
    // The sleeve next to a grip can stop a finger. A second oar moves
    // independently and must be checked at the actual crossing instead.
    const parts: readonly string[] | undefined =
      handle?.kind === "handle" && handle.symmetry === "round" && handle.rides !== undefined
        ? support.prop.affordances?.find((site) => site.id === handle.rides)?.parts
        : undefined;
    const shapes: readonly IAutoMoviePhysicalShape[] = support.prop.shapes!;
    const carried: IAutoMoviePhysicalShape[] | undefined =
      parts === undefined
        ? undefined
        : shapes.filter((shape) => parts.includes(shape.id));
    const closed: IAutoMovieMotionHumanPosture["joints"] =
      prepareHumanMountRiderClosed(
        body,
        side,
        carried !== undefined && carried.length !== 0 ? carried : shapes,
        carried !== undefined && carried.length > 1,
      )(posture, closureGrip, origin);
    if (side === "left") closures.left = closed;
    else closures.right = closed;
  }
  return { success: true, value: closures };
}
