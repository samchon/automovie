import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareHumanGripOnAt } from "../../grasp/prepareHumanGripOnAt";
import { prepareGripAt } from "../../grip/prepareGripAt";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareHumanGripFingers } from "../../partner-exchange/prepareHumanGripFingers";
import { ORIGIN as IDENTITY } from "../../reference-frames/ORIGIN";
import { ZERO } from "../../reference-frames/ZERO";
import type { IShareBinding } from "./IShareBinding";
import type { IShareHands } from "./IShareHands";
import type { IShareHolder } from "./IShareHolder";

/**
 * Fix the hand's prop-local offset once, as the rigid Child Of transform.
 *
 * Unreal Control Rig FBIK's effectors each take the same prop's pose times
 * their own offsets. The limb tracks place those effectors in closed form.
 * Blender Child Of's parent times fixed local offset is the same relation
 * used by the engine attachment. The prop's course never reads the wrists.
 */
export function bindHand(
  context: IAutoMovieMotionHumanActionContext,
  setup: IShareHands,
  holder: IShareHolder,
  held: string | undefined,
): IAutoMovieResult<IShareBinding, IAutoMovieMotionError, null> {
  const { model, course }: IShareHands = setup;
  const prop: string = course.prop;
  const { side, site, index, startsHeld }: IShareHolder = holder;
  const film: number = context.offset + holder.start;
  if (startsHeld ? held !== prop : held !== undefined)
    return refuseHumanMotion({
      kind: "affordance",
      axis: `holders[${index}].site`,
      value: site.id,
      reason: startsHeld
        ? `${context.subject}'s ${side} hand does not enter holding "${prop}"`
        : `${context.subject}'s ${side} hand enters already holding "${held}"`,
      fix: startsHeld ? "enter holding the prop or name a start instant" : "free the hand before this act",
    }, film);
  const local: IAutoMovieMotionHumanPropReader = {
    prop: model.prop,
    frame: (): IAutoMovieRigidTransform => IDENTITY,
  };
  if (!startsHeld) {
    if (setup.approach !== undefined)
      context.work?.({
        kind: "fit",
        operation: "closeHumanGrip",
        command: "AutoMovieMotionHumanCustody.share",
      });
    const grip: ReturnType<typeof prepareGripAt> = prepareGripAt(
      { ...context, prop: (): IAutoMovieMotionHumanPropReader => local },
      { side, target: { type: "site", entity: prop, site: site.id } },
    );
    if (!grip.success) return grip;
    const closed: ReturnType<NonNullable<typeof grip.value>> = grip.value(
      holder.start,
    );
    if (!closed.success) return closed;
    const value: IShareBinding = {
      wrist: {
        position: closed.value.goal.point,
        rotation: closed.value.goal.rotation!,
      },
      contact: closed.value.goal.contact!,
      fingers: closed.value.closure.joints,
    };
    return { ...closed, value };
  }

  const entryFrame: IAutoMovieRigidTransform = model.frame(context.entry.time);
  const opening: IAutoMovieRigidTransform = setup.at(holder.start).frame;
  const hand: "leftHand" | "rightHand" = `${side}Hand`;
  const displayed: IAutoMovieResolvedBone =
    preparePoseBones(context.body, [hand])(
      context.entry.pose,
    )[AutoMovieCoreBoneIndex[hand]]!;
  const entry: IAutoMovieRigidTransform = {
    position: displayed.worldPosition,
    rotation: displayed.worldRotation,
  };
  const grip: ReturnType<typeof prepareHumanGripOnAt> = prepareHumanGripOnAt(
    { prop: (): IAutoMovieMotionHumanPropReader => local },
    context.body,
    { subject: prop, affordance: site.id, side, bend: ZERO },
    film,
  );
  if (!grip.success) return grip;
  const sampled: ReturnType<typeof grip.value> = grip.value(film);
  if (!sampled.success) return withContactWarnings(sampled, grip);
  const nominalContact: IAutoMovieVector3 = sampled.value.goal.contact!;
  const wrist: IAutoMovieRigidTransform =
    AutoMovieCoreRigidTransform.prepareRelative(entryFrame)(entry);
  const point: IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint(
    wrist,
  )(nominalContact);
  const gap: number = AutoMovieCoreVector3.length(
    AutoMovieCoreVector3.subtract(point, site.frame.translation),
  );
  let contact: IAutoMovieVector3 = nominalContact;
  if (gap > AutoMovieCoreFilmTolerance.SITE) {
    // A preceding pickup may have gripped the affordance with a calibrated
    // capsule standoff, oblique tilt, box pinch, or `along` offset along the
    // handle axis. Admit when the entry contact lies within this affordance's
    // span and no other affordance of the prop is strictly closer.
    const delta: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      point,
      site.frame.translation,
    );
    const axis: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      site.frame.rotation,
      { x: 1, y: 0, z: 0 },
    );
    const along: number = AutoMovieCoreVector3.dot(delta, axis);
    const perp: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
      delta,
      axis,
      -along,
    );
    const halfLength: number = (site.length ?? 0) / 2;
    const radialBound: number =
      Math.max(site.aperture ?? 0, 0.04) / 2 + 0.05;
    const withinSite: boolean =
      Math.abs(along) <= halfLength + 0.05 &&
      AutoMovieCoreVector3.length(perp) <= radialBound;
    const otherCloser: boolean = (model.prop.affordances ?? []).some(
      (other): boolean =>
        other.id !== site.id &&
        other.grip !== undefined &&
        AutoMovieCoreVector3.distance(point, other.frame.translation) +
          AutoMovieCoreFilmTolerance.SITE <
          gap,
    );
    if (!withinSite || otherCloser)
      return refuseHumanMotion({
        kind: "affordance",
        axis: `holders[${index}].site`,
        value: site.id,
        reason: `${context.subject}'s ${side} entry grip is on a different point of "${prop}"`,
        fix: "name the site already in that hand",
      }, film, AutoMovieCoreRigidTransform.preparePoint(entryFrame)(point));
    // Keep the exact entered rigid Child Of local contact for `site` so
    // downstream driven-grip verification tracks the actual entered grip.
    contact = AutoMovieCoreRigidTransform.prepareLocalPoint(wrist)(
      site.frame.translation,
    );
  }
  if (
    AutoMovieCoreVector3.length(
      AutoMovieCoreVector3.subtract(opening.position, entryFrame.position),
    ) > AutoMovieCoreFilmTolerance.SITE ||
    AutoMovieCoreQuaternion.angle(opening.rotation, entryFrame.rotation) >
      (AutoMovieCoreFilmTolerance.SITE_ATTITUDE * Math.PI) / 180
  )
    return refuseHumanMotion({
      kind: "parameter",
      axis: "path[0].pose",
      value: opening,
      reason: "the shared path would jump from the held prop's entry pose",
      fix: "start the path at the prop's displayed entry pose",
    }, film, opening.position);
  const value: IShareBinding = {
    wrist,
    contact,
    fingers: prepareHumanGripFingers(side)(context.entry.pose),
  };
  return withContactWarnings({ ...sampled, value }, grip);
}
