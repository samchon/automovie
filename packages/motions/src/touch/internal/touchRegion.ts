import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanTouchSite,
  IAutoMovieMotionHumanTouchSiteSite,
  IAutoMovieMotionTarget,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TARGET_TRUNK } from "../../compose/internal/HUMAN_TARGET_TRUNK";
import { prepareTouchRegionFrame } from "../../compose/internal/touchRegionFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { touchSite } from "./touchSite";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";

/*
 * Where the touch law reads a region at a second: on which bones, and moved to
 * which site; and how far about that site a hand may land.
 */
export namespace touchRegion {
  /*
   * The reader of a touch's regions.
   *
   * A leg's region of the performer moves with the hips once the trunk leans,
   * so with `legs` it is read on the legs the posture so far places; every
   * other region is read on the given bones. The first hand's region is moved
   * to its site; a site along a prop's contact is read on the prop's frame at
   * the second, so it follows a prop that moves.
   * Parameter context: The action's context.
   * Parameter bones: The body's bones at the entry, or with the other arm
   * presented.
   * Parameter side: The first hand.
   * Parameter target: The first hand's target, the one a site applies to.
   * Parameter site: The first hand's site; the region's own point when absent.
   * Returns: For a target and whether a leg's region follows the legs, the
   * region's frame at a posture and a second since the action's start.
   * When the site's radius is negative, or a site along
   * a contact is given without a prop target, with a share outside [-0.5,
   * 0.5], or on a contact without a length.
   */
  export function prepareReader(
    context: Pick<IAutoMovieMotionHumanActionContext, ReaderContext>,
    bones: IAutoMovieResolvedBones,
    side: AutoMovieHumanSide,
    target: IAutoMovieMotionTarget,
    site: IAutoMovieMotionHumanTouchSiteSite | undefined,
  ): (
    target: IAutoMovieMotionTarget,
    legs: boolean,
  ) => IAutoMovieMotionHumanTouch.ITouch["region"] {
    const body: IAutoMovieMotionHumanBody = context.body;
    const sited: ReturnType<typeof touchSite.prepareFix> | undefined =
      site === undefined ? undefined : touchSite.prepareFix(context, site);
    const shoulder: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!.worldPosition;

    // A site along a prop's contact moves with the prop.
    const along: ((t: number) => IAutoMovieVector3) | undefined =
      site?.type === "along"
        ? prepareAlong(context, target, site.along)
        : undefined;
    return (
      aimed: IAutoMovieMotionTarget,
      legs: boolean,
    ): IAutoMovieMotionHumanTouch.ITouch["region"] => {
      const surface =
        aimed.kind === "self" ? body.surfaces.regions[aimed.region] : undefined;
      const requested: readonly AutoMovieHumanoidBone[] | undefined =
        legs && surface !== undefined && onLeg(surface.bone)
          ? [surface.bone]
          : undefined;
      const frames: IHumanPoseBones | undefined =
        requested === undefined
          ? undefined
          : preparePoseBones(body, requested);
      const resolved: ReturnType<typeof prepareResolveHumanPosture> | undefined =
        requested === undefined
          ? undefined
          : prepareResolveHumanPosture(body, requested);

      // Self-contact on a limb that is neither leaning nor part of the trunk
      // already uses the entry or presented-arm bone for the entire phrase.
      if (
        requested === undefined &&
        surface !== undefined &&
        HUMAN_TARGET_TRUNK[surface.bone] === undefined
      ) {
        const at: IAutoMovieMotionHumanTouchSite.IFrame =
          AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
            surface,
          )(bones[AutoMovieEngineBoneIndex[surface.bone]]!);
        const fixed: IAutoMovieMotionHumanTouchSite.IFrame =
          aimed === target && sited !== undefined ? sited(at, shoulder) : at;
        return (): IAutoMovieMotionHumanTouchSite.IFrame => ({
          point: { ...fixed.point },
          normal: { ...fixed.normal },
        });
      }

      const frameOf: ReturnType<typeof prepareTouchRegionFrame> =
        prepareTouchRegionFrame(context, aimed);
      return (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
        _source?: Parameters<IAutoMovieMotionHumanTouch.ITouch["region"]>[2],
      ): IAutoMovieMotionHumanTouchSite.IFrame => {
        const frame: IAutoMovieMotionHumanTouchSite.IFrame = frameOf(
          context.offset + t,
          posture,
          requested !== undefined
            ? frames!(
                resolved!(
                  {
                    ...posture,
                    limbs: {
                      ...(posture.limbs.leftLeg === undefined
                        ? {}
                        : { leftLeg: posture.limbs.leftLeg }),
                      ...(posture.limbs.rightLeg === undefined
                        ? {}
                        : { rightLeg: posture.limbs.rightLeg }),
                    },
                  },
                ).pose,
              )
            : bones,
        );
        if (sited === undefined || aimed !== target) return frame;
        return along === undefined
          ? sited(frame, shoulder)
          : {
              point: AutoMovieEngineVector3.add(
                frame.point,
                along(context.offset + t),
              ),
              normal: frame.normal,
            };
      };
    };
  }

  /*
   * The radius about its site a hand may land within on its region: the first
   * hand's site's own radius (drawn or chosen within), else the region's extent
   * on the body it belongs to (a region is an area,
   * `AutoMovieEngineHumanoidSurfaceRegions`); none for a prop or a point.
   * Parameter context: The action's context.
   * Parameter target: The hand's target.
   * Parameter site: The hand's site, the first hand's only.
   * Returns: Metres, or `undefined`.
   */
  export function disc(
    context: Pick<IAutoMovieMotionHumanActionContext, DiscContext>,
    target: IAutoMovieMotionTarget,
    site: IAutoMovieMotionHumanTouchSiteSite | undefined,
  ): number | undefined {
    if (site?.type === "draw") return site.draw;
    if (site?.type === "reach") return site.within;
    if (target.kind === "self")
      return context.body.surfaces.regions[target.region].radius;
    if (target.kind === "person")
      return context.performer(target.subject).body.surfaces.regions[
        target.region
      ].radius;
    return undefined;
  }
}

/*
 * The alternatives of `DiscContext`'s site.
 */
type DiscContext = "body" | "performer";

/*
 * The alternatives of `ReaderContext`'s site.
 */
type ReaderContext = "prepareAim" | "body" | "prop" | "series" | "start";

/*
 * The displacement of a site along a prop's contact, as the prop moves.
 * Parameter context: The action's context.
 * Parameter target: The first hand's target, a prop's contact.
 * Parameter along: The share along the contact's length.
 * Returns: The displacement at a time since the film's start.
 * When the target is not a prop.
 */
function prepareAlong(
  context: Pick<IAutoMovieMotionHumanActionContext, "prop">,
  target: IAutoMovieMotionTarget,
  along: number,
): (t: number) => IAutoMovieVector3 {
  if (target.kind !== "prop")
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "site",
      value: target.kind,
      feasible: { kind: "alternatives", values: ["prop"] },
      reason: "a site along a contact is stated on a prop's contact",
      fix: "aim the touch at a prop's contact, or state the site as an offset",
    });
  return touchSite.prepareSpan(context, target.subject, target.point, along);
}

/*
 * Whether a self region rides a leg, which a lean moves with the hips.
 */
function onLeg(bone: AutoMovieHumanoidBone): boolean {
  return /(UpperLeg|LowerLeg|Foot|Toes)$/.test(bone);
}
