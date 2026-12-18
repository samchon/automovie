import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanCollidersLowest } from "../collider-placement/bounds/prepareHumanCollidersLowest";
import { ROPE_TRAVERSE_MONKEY } from "../jump-rope/ROPE_TRAVERSE_MONKEY";
import type { IForm } from "./IForm";
import type { IPlacedForm } from "./IPlacedForm";
import type { ISupportContactPlaced } from "./ISupportContactPlaced";
import type { ISupportContactStance } from "./ISupportContactStance";
import type { SupportContactForm } from "./SupportContactForm";
import type { SupportContactPlace } from "./SupportContactPlace";
import { prepareSupportContactForm } from "./prepareSupportContactForm";
import { supportContactOnFloor } from "./supportContactOnFloor";

/**
 * The posture a support stance prefers over a key: its stated shape placed
 * above the key's current contact targets and root, or the entry's joints when
 * the stance states none.
 * Parameter body: The stance's fixed performer.
 * Parameter base: The action's joint-space entry.
 * Returns: By the stance whose preference is placed, the placed preference over a
 * key by the key's actual contact targets, world metres.
 */
export function prepareSupportPreferredPosture(
  body: IAutoMovieMotionHumanBody,
  base: IAutoMovieMotionHumanPosture,
  poses: ReadonlyMap<NonNullable<ISupportContactStance["prefer"]>, IAutoMovieMotionHumanLieDown.IPose>,
): (
  stance: ISupportContactStance,
) => (
  from: IAutoMovieMotionHumanPosture,
  place: SupportContactPlace,
) => IAutoMovieMotionHumanPosture {
  const form: SupportContactForm = prepareSupportContactForm(body, false);
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const lowestOf: ReturnType<typeof prepareHumanCollidersLowest> =
    prepareHumanCollidersLowest(body);
  return (stance: ISupportContactStance) => {
    const preferred = stance.prefer === undefined ? undefined : poses.get(stance.prefer);
    if (preferred === undefined) {
      // A body suspended by four points on a level line lies underneath
      // them. The vector from the hands to the feet is its local forward
      // after pitching back. An ordinary stance retains the entry shape.
      const hands: ISupportContactPlaced[] = stance.contacts.filter(
        (c: ISupportContactPlaced): boolean => c.kind === "grip" && c.part.endsWith("Hand"),
      );
      const feet: ISupportContactPlaced[] = stance.contacts.filter(
        (c: ISupportContactPlaced): boolean => c.part.endsWith("Foot"),
      );
      if (
        hands.length !== 2 ||
        feet.length !== 2 ||
        stance.contacts.length !== 4
      )
        return (): IAutoMovieMotionHumanPosture => base;
      return (
        from: IAutoMovieMotionHumanPosture,
        place: SupportContactPlace,
      ): IAutoMovieMotionHumanPosture => {
        const points: IAutoMovieVector3[] = [];
        for (const contact of [...hands, ...feet]) {
          const point: IAutoMovieVector3 | null = place(contact);
          if (point === null || point.y <= base.root.y ||
            (points.length !== 0 &&
              Math.abs(point.y - points[0]!.y) > AutoMovieCoreFilmTolerance.SITE))
            return base;
          points.push(point);
        }
        const along: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
          AutoMovieCoreVector3.mean(points.slice(2)),
          AutoMovieCoreVector3.mean(points.slice(0, 2)),
        );
        if (Math.hypot(along.x, along.z) <= AutoMovieCoreFilmTolerance.SITE)
          return base;
        const yaw: number = Math.atan2(along.x, along.z) * 180 / Math.PI;
        const support: readonly ISupportContactPlaced[] = [...hands, ...feet];
        return register(stance, ROPE_TRAVERSE_MONKEY, stance.turn ?? yaw - base.yaw)(
          from,
          (contact: ISupportContactPlaced): IAutoMovieVector3 => points[support.indexOf(contact)]!,
        );
      };
    }
    return register(stance, preferred, stance.turn ?? 0);
  };
  function register(
    stance: ISupportContactStance,
    preferred: IAutoMovieMotionHumanLieDown.IPose,
    turn: number,
  ): (
    from: IAutoMovieMotionHumanPosture,
    place: SupportContactPlace,
  ) => IAutoMovieMotionHumanPosture {
    const shape: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: 0, z: 0 },
      yaw: base.yaw + turn,
      pitch: preferred.pitch,
      roll: preferred.roll,
      joints: { ...base.joints, ...body.relaxed, ...preferred.joints },
      limbs: {},
    };
    const frames: IAutoMovieResolvedBones = bonesOf(assemble(shape).pose);
    const lowest: number = lowestOf(frames);
    const forms: readonly IForm[] = stance.contacts.map(
      (contact: ISupportContactPlaced): IForm => ({
        contact,
        form: form(contact),
      }),
    );
    return (from, place) => {
      const placed: readonly IPlacedForm[] = forms.map(
        ({ contact, form }: IForm): IPlacedForm => ({ at: place(contact), form }),
      );
      const points: readonly (IAutoMovieVector3 | null)[] = placed.map(
        ({ at }: IPlacedForm): IAutoMovieVector3 | null => at,
      );
      const anchors: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[] =
        placed.flatMap(
          ({
            at,
            form,
          }: IPlacedForm): IAutoMovieMotionHumanBodyFitTypes.ITarget[] =>
            at === null ? [] : [form(at).target],
        );
      const shift: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const target of anchors) {
        const bone: IAutoMovieResolvedBone =
          frames[AutoMovieCoreBoneIndex[target.bone]]!;
        const relative: IAutoMovieVector3 =
          target.point === undefined
            ? bone.worldPosition
            : AutoMovieCoreVector3.add(
                bone.worldPosition,
                AutoMovieCoreQuaternion.rotateVector(
                  bone.worldRotation,
                  target.point,
                ),
              );
        shift.x +=
          (target.goal.x - (relative.x + from.root.x)) / anchors.length;
        if (target.goal.y > 0)
          shift.y +=
            (target.goal.y - (relative.y + from.root.y)) / anchors.length;
        shift.z +=
          (target.goal.z - (relative.z + from.root.z)) / anchors.length;
      }
      const root: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        from.root,
        shift,
      );
      const grounded: boolean = points.some(supportContactOnFloor);
      const low: number = lowest + root.y;
      return {
        ...shape,
        root: { ...root, y: root.y - (grounded ? low : Math.min(0, low)) },
      };
    };
  }
}
